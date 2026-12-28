import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  consumeAdminPinResetToken,
  getAdminCookieOptions,
} from "../../../../lib/admin-auth";
import { checkRateLimit, clearRateLimit, readClientKey } from "../../../../lib/rate-limit";

export const runtime = "nodejs";

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
};

function readPayload(body: unknown): { token: string; pin: string; confirmPin: string } | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }

  const record = body as Record<string, unknown>;
  if (
    typeof record.token !== "string" ||
    typeof record.pin !== "string" ||
    typeof record.confirmPin !== "string"
  ) {
    return null;
  }

  return {
    token: record.token.trim(),
    pin: record.pin,
    confirmPin: record.confirmPin,
  };
}

export async function POST(request: Request) {
  const clientKey = readClientKey(request);
  const rateLimit = await checkRateLimit(`admin-pin-reset:${clientKey}`, MAX_ATTEMPTS, WINDOW_MS);

  if (!rateLimit) {
    return NextResponse.json(
      { message: "ระบบฐานข้อมูลไม่พร้อมใช้งาน กรุณาลองใหม่อีกครั้ง" },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { message: `ทำรายการบ่อยเกินไป กรุณารออีก ${Math.ceil(rateLimit.retryAfterSeconds / 60)} นาที` },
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
  const payload = readPayload(body);

  if (!payload || !payload.token) {
    return NextResponse.json(
      { message: "ข้อมูลไม่ครบถ้วนหรือรูปแบบไม่ถูกต้อง" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (payload.pin !== payload.confirmPin) {
    return NextResponse.json(
      { message: "รหัส PIN ทั้งสองช่องไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const result = await consumeAdminPinResetToken(payload.token, payload.pin);

  if (!result.ok) {
    const status =
      result.reason === "used" || result.reason === "expired"
        ? 410
        : result.reason === "unconfigured" || result.reason === "unavailable"
          ? 503
          : 400;

    return NextResponse.json(
      { message: result.message, reason: result.reason },
      { status, headers: NO_STORE_HEADERS },
    );
  }

  await clearRateLimit(`admin-login:${clientKey}`).catch(() => undefined);
  await clearRateLimit(`admin-pin-reset:${clientKey}`).catch(() => undefined);

  const response = NextResponse.json(
    { ok: true, updatedAt: result.updatedAt },
    { status: 200, headers: NO_STORE_HEADERS },
  );

  // ล้างคุกกี้เซสชันเดิมของเบราว์เซอร์นี้ด้วย เพื่อให้เจ้าของร้านทดสอบเข้าสู่ระบบด้วย PIN ใหม่
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    ...getAdminCookieOptions(),
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}
