import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, verifyAdminSession } from "../../../../lib/admin-auth";
import { getInquiries, getInquiryCounts } from "../../../../lib/inquiry-repository";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const cookieStore = await cookies();

  if (!(await verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value))) {
    return NextResponse.json({ error: "ไม่ได้รับอนุญาต" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const parsedLimit = Number.parseInt(searchParams.get("limit") ?? "25", 10);
  const parsedOffset = Number.parseInt(searchParams.get("offset") ?? "0", 10);
  const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(1, parsedLimit), 100) : 25;
  const offset = Number.isFinite(parsedOffset) ? Math.max(0, parsedOffset) : 0;

  try {
    const [inquiries, counts] = await Promise.all([getInquiries(limit, offset), getInquiryCounts()]);
    return NextResponse.json({ inquiries, counts });
  } catch {
    return NextResponse.json({ error: "โหลดข้อความไม่ได้ กรุณาลองอีกครั้ง" }, { status: 503 });
  }
}
