import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, getAdminCookieOptions, revokeAdminSession } from "../../../../lib/admin-auth";

export const runtime = "nodejs";

export async function POST() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  try {
    await revokeAdminSession(sessionToken);
  } catch {
    return NextResponse.json({ error: "ออกจากระบบไม่สำเร็จ กรุณาลองใหม่" }, { status: 503 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", { ...getAdminCookieOptions(), maxAge: 0, expires: new Date(0) });
  return response;
}
