import "server-only";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { CatalogProduct } from "../components/catalog-data";
import {
  askPrice, fieldKeys, formatPrice, hasAutoSummary, isProductType, mergeGallery, photoSlots,
  productTypeOf, productTypes, summarize, withField, type PhotoSlots,
} from "../components/product-fields";

type Result = { product: CatalogProduct; error?: undefined } | { error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function isAllowedImageUrl(url: string) {
  if (url.includes("..") || /[?#\s\\]/.test(url)) return false;
  return url.startsWith("/images/") || /^\/api\/images\/[a-zA-Z0-9_-]{1,100}$/.test(url);
}

// สถานะที่ระบบตั้งให้เอง ถ้าร้านแก้ราคาจะปรับตาม ส่วนข้อความอื่นที่เขียนไว้เฉพาะชิ้นจะไม่แตะ
const autoStatuses = ["", "ราคาคงที่", "พร้อมสอบถาม", "รอตรวจสอบ", "ติดต่อร้านเพื่อนัดประมูล"];

const blankProduct = (): CatalogProduct => ({
  id: randomUUID(), slug: "", category: "coins", name: "", eyebrow: "", shortDescription: "", description: "",
  price: askPrice, status: "พร้อมสอบถาม", image: "", gallery: [], year: "", material: "", condition: "",
  provenance: "สอบถามประวัติและรายละเอียดเพิ่มเติมได้", details: {},
});

/** รวมข้อมูลจากฟอร์มเข้ากับสินค้าเดิม ช่องที่ไม่ได้ส่งมาจะคงค่าเดิมไว้เสมอ */
export function applyProductInput(body: unknown, existing?: CatalogProduct): Result {
  if (!isRecord(body)) return { error: "รูปแบบข้อมูลสินค้าไม่ถูกต้อง" };
  const base = existing ?? blankProduct();
  let next: CatalogProduct = { ...base };

  const type = body.type ?? (existing ? productTypeOf(existing) : undefined);
  if (!isProductType(type)) return { error: "กรุณาเลือกประเภทสินค้า" };
  if (!existing || type !== productTypeOf(existing)) {
    next = { ...next, category: productTypes[type].category, eyebrow: type, details: { ...next.details, type } };
  }

  if (typeof body.name === "string") next.name = body.name.trim();
  if (!next.name) return { error: "กรุณาใส่ชื่อสินค้า" };
  if (next.name.length > 200) return { error: "ชื่อสินค้ายาวได้ไม่เกิน 200 ตัวอักษร" };

  if (typeof body.description === "string") next.description = body.description.trim();
  if (next.description.length > 5000) return { error: "รายละเอียดยาวได้ไม่เกิน 5,000 ตัวอักษร" };

  const fields = isRecord(body.fields) ? body.fields : {};
  const allowed = existing ? fieldKeys : productTypes[type].fields.map(field => field.key);
  for (const key of allowed) {
    const value = fields[key];
    if (typeof value !== "string") continue;
    if (value.trim().length > 200) return { error: "ข้อมูลแต่ละช่องยาวได้ไม่เกิน 200 ตัวอักษร" };
    next = withField(next, key, value.trim());
  }

  if (typeof body.price === "string") {
    const price = formatPrice(body.price);
    if (!price) return { error: "กรุณาใส่ราคาเป็นตัวเลข หรือเว้นว่างไว้" };
    next.price = price;
    if (autoStatuses.includes(base.status)) next.status = price === askPrice ? "พร้อมสอบถาม" : "ราคาคงที่";
  }

  if (Array.isArray(body.photos)) {
    const photos = [0, 1, 2].map(slot => {
      const src: unknown = (body.photos as unknown[])[slot];
      return typeof src === "string" ? src.trim() : "";
    }) as PhotoSlots;
    if (photos.some(src => src && !isAllowedImageUrl(src))) return { error: "ที่อยู่รูปภาพไม่ถูกต้อง กรุณาเลือกรูปใหม่" };
    next.gallery = mergeGallery(base.gallery, photoSlots(base), photos, next.name);
    next.image = photos[0];
  }
  if (!next.image) return { error: "กรุณาใส่รูปหลักของสินค้า" };
  if (next.name !== base.name) {
    next.gallery = next.gallery.map(item => item.alt === base.name ? { ...item, alt: next.name } : item);
  }

  const summary = summarize(next);
  if (typeof body.shortDescription === "string") {
    next.shortDescription = body.shortDescription.trim() || summary;
    if (body.shortDescription.trim().length > 500) return { error: "ข้อความสั้นยาวได้ไม่เกิน 500 ตัวอักษร" };
  } else if (hasAutoSummary(base) && summary !== summarize(base)) {
    next.shortDescription = summary;
  }

  return { product: next };
}

export function createSlug(value: string) {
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
    .slice(0, 90)
    .replace(/^-+|-+$/g, "");

  return slug || `product-${randomUUID().slice(0, 8)}`;
}

export function revalidateCatalog(slug: string) {
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/watches/rolex-submariner");
  revalidatePath("/contact");
  revalidatePath("/products/[slug]", "page");
  revalidatePath(`/products/${encodeURIComponent(slug)}`);
  revalidatePath("/admin");
}
