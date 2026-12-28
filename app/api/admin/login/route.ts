import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSession,
  getAdminAuthStatus,
  getAdminCookieOptions,
  verifyAdminPin,
} from "../../../../lib/admin-auth";
import { checkRateLimit, clearRateLimit, readClientKey } from "../../../../lib/rate-limit";

export const runtime = "nodejs";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function readPin(body: unknown) {
  if (typeof body !== "object" || body === null || !("pin" in body) || typeof body.pin !== "string") {
    return null;
  }

  return body.pin;
}

export async function POST(request: Request) {
  const authStatus = await getAdminAuthStatus();
  if (authStatus.storageUnavailable) {
    return NextResponse.json({ message: "ระบบยืนยันตัวตนไม่พร้อมใช้งาน กรุณาลองใหม่" }, { status: 503 });
  }
  if (!authStatus.configured) {
    return NextResponse.json({ message: "ระบบผู้ดูแลยังไม่ได้ตั้งค่า PIN" }, { status: 503 });
  }

  // PIN สั้นและเดาได้ง่าย จึงต้องจำกัดจำนวนครั้งไม่ให้ยิงสุ่มรัวๆ
  const clientKey = readClientKey(request);
  const rateLimit = await checkRateLimit(`admin-login:${clientKey}`, MAX_ATTEMPTS, WINDOW_MS);

  if (!rateLimit) {
    return NextResponse.json({ error: "ระบบไม่พร้อมใช้งาน", message: "ระบบไม่พร้อมใช้งาน" }, { status: 503 });
  }

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { message: `ลองผิดหลายครั้งเกินไป กรุณารออีก ${Math.ceil(rateLimit.retryAfterSeconds / 60)} นาที` },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const pin = readPin(body);

  if (pin === null) {
    return NextResponse.json({ message: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  const verdict = await verifyAdminPin(pin);
  if (verdict === "unconfigured") {
    return NextResponse.json({ message: "ระบบผู้ดูแลยังไม่ได้ตั้งค่า PIN" }, { status: 503 });
  }
  if (verdict === "unavailable") {
    return NextResponse.json({ message: "ระบบยืนยันตัวตนไม่พร้อมใช้งาน กรุณาลองใหม่" }, { status: 503 });
  }
  if (verdict !== "valid") {
    return NextResponse.json({ message: "PIN ไม่ถูกต้อง" }, { status: 401 });
  }

  try {
    await clearRateLimit(`admin-login:${clientKey}`);
    const token = await createAdminSession();
    const response = NextResponse.json({ ok: true });
    response.cookies.set(ADMIN_SESSION_COOKIE, token, getAdminCookieOptions());
    return response;
  } catch (error) {
    console.error("Admin session creation failed.", error);
    return NextResponse.json({ message: "สร้างเซสชันผู้ดูแลไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
  }
}
