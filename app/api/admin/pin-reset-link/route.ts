import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  createAdminPinResetToken,
  verifyAdminSession,
} from "../../../../lib/admin-auth";
import { normalizeResetTtlMinutes } from "../../../../lib/admin-pin-policy";
import { checkRateLimit, readClientKey } from "../../../../lib/rate-limit";
import { origin } from "../../../../lib/seo";

export const runtime = "nodejs";

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
};

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  if (!(await verifyAdminSession(sessionToken))) {
    return NextResponse.json(
      { error: "ไม่ได้รับอนุญาต", message: "กรุณาเข้าสู่ระบบผู้ดูแลก่อนสร้างลิงก์รีเซ็ต PIN" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const clientKey = readClientKey(request);
  const rateLimit = await checkRateLimit(`admin-pin-reset-link:${clientKey}`, MAX_ATTEMPTS, WINDOW_MS);

  if (!rateLimit) {
    return NextResponse.json(
      { error: "ระบบฐานข้อมูลไม่พร้อมใช้งาน", message: "ระบบฐานข้อมูลไม่พร้อมใช้งาน" },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { message: `สร้างลิงก์บ่อยเกินไป กรุณารออีก ${Math.ceil(rateLimit.retryAfterSeconds / 60)} นาที` },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(rateLimit.retryAfterSeconds),
        },
      },
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const rawTtl =
    typeof body === "object" && body !== null && "ttlMinutes" in body
      ? (body as Record<string, unknown>).ttlMinutes
      : undefined;
  const ttlMinutes = normalizeResetTtlMinutes(rawTtl);

  try {
    const created = await createAdminPinResetToken(ttlMinutes);
    return NextResponse.json(
      {
        path: created.path,
        origin: origin ?? null,
        expiresAt: created.expiresAt,
        ttlMinutes: created.ttlMinutes,
      },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "DATABASE_NOT_CONFIGURED") {
      return NextResponse.json(
        { message: "ยังไม่ได้ตั้งค่าฐานข้อมูล PostgreSQL" },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }
    if (error instanceof Error && error.message === "PIN_RESET_MIGRATION_REQUIRED") {
      return NextResponse.json(
        { message: "ยังไม่ได้อัปเดตตารางฐานข้อมูลสำหรับรีเซ็ต PIN กรุณารัน npm run db:migrate" },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }

    console.error("Failed to create admin PIN reset link.", error);
    return NextResponse.json(
      { message: "สร้างลิงก์รีเซ็ต PIN ไม่สำเร็จ กรุณาลองใหม่" },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
