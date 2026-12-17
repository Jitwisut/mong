import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { categoryLabels, isProductCategory, type ProductCategory } from "../../../../components/catalog-data";
import type { ProductImage } from "../../../../components/site-data";
import { verifyAdminSession, ADMIN_SESSION_COOKIE } from "../../../../lib/admin-auth";
import { createCatalogProduct } from "../../../../lib/catalog-repository";

export const runtime = "nodejs";

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(body: JsonRecord, ...keys: string[]) {
  for (const key of keys) {
    const value = body[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return "";
}

function isAllowedImageUrl(url: string) {
  if (!url || url.includes("..") || url.includes("?") || url.includes("#") || /[\s\\]/.test(url)) {
    return false;
  }

  return url.startsWith("/images/") || /^\/api\/images\/[a-zA-Z0-9_-]{1,100}$/.test(url);
}

function isAllowedVideoUrl(url: string) {
  if (!url || url.includes("..") || url.includes("?") || url.includes("#") || /[\s\\]/.test(url)) {
    return false;
  }

  return url.startsWith("/videos/");
}

function createSlug(value: string) {
  // แยกทำ NFKD เฉพาะส่วนที่ไม่ใช่ภาษาไทย เพื่อไม่ให้สระอำ (ำ = U+0E33) ถูกแตกเป็นนิคหิต+สระอา
  const normalized = value
    .normalize("NFC")
    .replace(/[^\u0E00-\u0E7F]+/g, (segment) =>
      segment
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, ""),
    )
    .normalize("NFC");

  const slug = normalized
    .replace(/[^a-z0-9ก-๙]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);

  return slug || `product-${randomUUID().slice(0, 8)}`;
}

function readCategory(value: string): ProductCategory | null {
  const categoryMap: Record<string, ProductCategory> = {
    gold: "gold",
    coins: "coins",
    amulets: "amulets",
    jewelry: "jewelry",
    watches: "watches",
    ทองคำ: "gold",
    เหรียญ: "coins",
    ธนบัตร: "coins",
    พระเครื่อง: "amulets",
    วัตถุมงคล: "amulets",
    เครื่องประดับ: "jewelry",
    นาฬิกา: "watches",
  };

  return Object.hasOwn(categoryMap, value) ? categoryMap[value] : (isProductCategory(value) ? value : null);
}

function readGallery(body: JsonRecord, image: string, name: string): ProductImage[] {
  const value = body.gallery;

  if (!Array.isArray(value)) {
    return [{ id: 0, src: image, alt: name }];
  }

  const gallery = value.flatMap<ProductImage>((entry, index) => {
    if (!isRecord(entry) || typeof entry.src !== "string" || typeof entry.alt !== "string") {
      return [];
    }

    const src = entry.src.trim();
    const alt = entry.alt.trim() || name;
    const id = typeof entry.id === "number" && Number.isFinite(entry.id) ? entry.id : index;

    if (entry.kind === "video") {
      if (!isAllowedVideoUrl(src)) {
        return [];
      }

      const poster = typeof entry.poster === "string" && isAllowedImageUrl(entry.poster.trim())
        ? entry.poster.trim()
        : undefined;

      return [{ id, src, alt, kind: "video", ...(poster ? { poster } : {}) }];
    }

    if (!isAllowedImageUrl(src)) {
      return [];
    }

    return [{ id, src, alt }];
  });

  return gallery.length > 0 ? gallery : [{ id: 0, src: image, alt: name }];
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  if (!(await verifyAdminSession(sessionToken))) {
    return NextResponse.json({ error: "ไม่ได้รับอนุญาต" }, { status: 401 });
  }

  const rawBody: unknown = await request.json().catch(() => null);

  if (!isRecord(rawBody)) {
    return NextResponse.json({ error: "รูปแบบข้อมูลสินค้าไม่ถูกต้อง" }, { status: 400 });
  }

  const name = readString(rawBody, "name", "title");
  const category = readCategory(readString(rawBody, "category"));

  if (name.length > 200 || readString(rawBody, "id").length > 120) {
    return NextResponse.json({ error: "ชื่อสินค้ายาวได้ไม่เกิน 200 ตัวอักษร และรหัสไม่เกิน 120 ตัวอักษร" }, { status: 400 });
  }

  if (!name || !category) {
    return NextResponse.json({ error: "กรุณาระบุชื่อสินค้าและหมวดหมู่" }, { status: 400 });
  }

  const image = readString(rawBody, "image");

  if (!image) {
    return NextResponse.json({ error: "กรุณาอัปโหลดภาพหลักของสินค้า" }, { status: 400 });
  }

  if (!isAllowedImageUrl(image)) {
    return NextResponse.json({ error: "ที่อยู่รูปภาพหลักไม่ถูกต้อง กรุณาอัปโหลดผ่านระบบ" }, { status: 400 });
  }

  try {
    const description = readString(rawBody, "description") || `รายละเอียดของ ${name}`;
    const product = await createCatalogProduct({
      id: readString(rawBody, "id") || randomUUID(),
      slug: createSlug(readString(rawBody, "slug") || name),
      category,
      name,
      eyebrow: readString(rawBody, "eyebrow") || `${categoryLabels[category]} · รายการใหม่`,
      shortDescription: readString(rawBody, "shortDescription", "short_description") || description,
      description,
      price: readString(rawBody, "price") || "สอบถามราคา",
      status: readString(rawBody, "status") || "รอตรวจสอบ",
      image,
      gallery: readGallery(rawBody, image, name),
      year: readString(rawBody, "year") || "รอตรวจสอบจากองค์จริง",
      material: readString(rawBody, "material") || "รอตรวจสอบ",
      condition: readString(rawBody, "condition") || "รอตรวจสอบองค์จริง",
      provenance: readString(rawBody, "provenance") || "สอบถามประวัติและรายละเอียดเพิ่มเติมได้",
    });

    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/watches/rolex-submariner");
    revalidatePath("/contact");
    revalidatePath("/products/[slug]", "page");
    revalidatePath(`/products/${encodeURIComponent(product.slug)}`);
    revalidatePath("/admin");

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "MISSING_IMAGE") {
      return NextResponse.json({ error: "ไม่พบรูปภาพที่เคยอัปโหลด กรุณาเลือกไฟล์ใหม่" }, { status: 400 });
    }
    if (error instanceof Error && error.message === "DATABASE_NOT_CONFIGURED") {
      return NextResponse.json({ error: "ยังไม่ได้ตั้งค่า DATABASE_URL ใน .env.local" }, { status: 503 });
    }

    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      const constraint = "constraint" in error && typeof error.constraint === "string" ? error.constraint : "";
      if (constraint === "products_pkey") {
        return NextResponse.json({ error: "รหัสสินค้า (ID) นี้มีอยู่แล้ว กรุณาลองใหม่" }, { status: 409 });
      }
      return NextResponse.json({ error: "Slug นี้มีอยู่แล้ว กรุณาใช้ slug อื่น" }, { status: 409 });
    }

    console.error("Admin product creation failed.", error);
    return NextResponse.json({ error: "บันทึกสินค้าไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อฐานข้อมูล" }, { status: 500 });
  }
}
