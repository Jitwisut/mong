import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from "../../../../../lib/admin-auth";
import { getInquiryCounts, isInquiryStatus, updateInquiryStatus } from "../../../../../lib/inquiry-repository";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();

  if (!(await verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value))) {
    return NextResponse.json({ error: "ไม่ได้รับอนุญาต" }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const status = typeof body === "object" && body !== null && "status" in body && typeof body.status === "string"
    ? body.status
    : "";

  if (!isInquiryStatus(status)) {
    return NextResponse.json({ error: "สถานะไม่ถูกต้อง" }, { status: 400 });
  }

  try {
    const { id } = await params;
    const inquiry = await updateInquiryStatus(id, status);

    if (!inquiry) {
      return NextResponse.json({ error: "ไม่พบข้อความที่ต้องการอัปเดต" }, { status: 404 });
    }

    const counts = await getInquiryCounts();
    revalidatePath("/admin");

    return NextResponse.json({ inquiry, counts });
  } catch (error) {
    if (error instanceof Error && error.message === "DATABASE_NOT_CONFIGURED") {
      return NextResponse.json({ error: "ยังไม่ได้ตั้งค่า DATABASE_URL" }, { status: 503 });
    }

    console.error("Admin inquiry update failed.", error);
    return NextResponse.json({ error: "อัปเดตสถานะข้อความไม่สำเร็จ" }, { status: 500 });
  }
}
