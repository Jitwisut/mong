import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyAdminSession, ADMIN_SESSION_COOKIE } from "../../../../../lib/admin-auth";
import { deleteCatalogProduct, getCatalogProductById, updateCatalogProduct } from "../../../../../lib/catalog-repository";
import { applyProductInput, revalidateCatalog } from "../../../../../lib/product-input";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();

  if (!(await verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value))) {
    return NextResponse.json({ error: "ไม่ได้รับอนุญาต" }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);

  try {
    const { id } = await params;
    const existing = await getCatalogProductById(id);
    if (!existing) return NextResponse.json({ error: "ไม่พบสินค้านี้แล้ว อาจถูกลบไปก่อนหน้า" }, { status: 404 });

    const input = applyProductInput(body, existing);
    if (input.error !== undefined) return NextResponse.json({ error: input.error }, { status: 400 });

    const product = await updateCatalogProduct(input.product, existing);
    revalidateCatalog(product.slug);
    return NextResponse.json({ product });
  } catch (error) {
    if (error instanceof Error && error.message === "MISSING_IMAGE") {
      return NextResponse.json({ error: "ไม่พบรูปภาพที่เคยอัปโหลด กรุณาเลือกรูปใหม่" }, { status: 400 });
    }
    if (error instanceof Error && error.message === "DATABASE_NOT_CONFIGURED") {
      return NextResponse.json({ error: "ยังไม่ได้ตั้งค่า DATABASE_URL" }, { status: 503 });
    }

    console.error("Admin product update failed.", error);
    return NextResponse.json({ error: "บันทึกการแก้ไขไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();

  if (!(await verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value))) {
    return NextResponse.json({ error: "ไม่ได้รับอนุญาต" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const product = await deleteCatalogProduct(id);

    if (!product) {
      return NextResponse.json({ error: "ไม่พบสินค้าที่ต้องการลบ" }, { status: 404 });
    }

    revalidateCatalog(product.slug);

    return NextResponse.json({ product });
  } catch (error) {
    if (error instanceof Error && error.message === "DATABASE_NOT_CONFIGURED") {
      return NextResponse.json({ error: "ยังไม่ได้ตั้งค่า DATABASE_URL" }, { status: 503 });
    }

    console.error("Admin product delete failed.", error);
    return NextResponse.json({ error: "ลบสินค้าไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
  }
}
