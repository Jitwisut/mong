import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyAdminSession, ADMIN_SESSION_COOKIE } from "../../../../lib/admin-auth";
import { createCatalogProduct } from "../../../../lib/catalog-repository";
import { applyProductInput, createSlug, revalidateCatalog } from "../../../../lib/product-input";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const cookieStore = await cookies();

  if (!(await verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value))) {
    return NextResponse.json({ error: "ไม่ได้รับอนุญาต" }, { status: 401 });
  }

  const input = applyProductInput(await request.json().catch(() => null));
  if (input.error !== undefined) return NextResponse.json({ error: input.error }, { status: 400 });

  try {
    const product = await createCatalogProduct({ ...input.product, slug: createSlug(input.product.name) });
    revalidateCatalog(product.slug);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "MISSING_IMAGE") {
      return NextResponse.json({ error: "ไม่พบรูปภาพที่เคยอัปโหลด กรุณาเลือกรูปใหม่" }, { status: 400 });
    }
    if (error instanceof Error && error.message === "DATABASE_NOT_CONFIGURED") {
      return NextResponse.json({ error: "ยังไม่ได้ตั้งค่า DATABASE_URL" }, { status: 503 });
    }

    console.error("Admin product creation failed.", error);
    return NextResponse.json({ error: "บันทึกสินค้าไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" }, { status: 500 });
  }
}
