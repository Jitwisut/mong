import "server-only";

import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import {
  ADMIN_PIN_RESET_DEFAULT_TTL_MINUTES,
  ADMIN_PIN_RESET_TOKEN_PATTERN,
  normalizeResetTtlMinutes,
  validateNewAdminPin,
} from "./admin-pin-policy";
import { postgresPool } from "./postgres";

export const ADMIN_SESSION_COOKIE = "korn_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 12;

const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;
const SCRYPT_SALT_BYTES = 16;
const SCRYPT_MAXMEM = 64 * 1024 * 1024;
const SCRYPT_VERIFY_MAXMEM = 128 * 1024 * 1024;

interface ParsedSession {
  tokenId: string;
  expiresAt: number;
}

export type AdminPinSource = "database" | "env" | "none";

export interface AdminAuthStatus {
  configured: boolean;
  pinSource: AdminPinSource;
  pinUpdatedAt: string | null;
  databaseConfigured: boolean;
  sessionSecretConfigured: boolean;
  storageUnavailable: boolean;
}

export type AdminPinVerificationResult = "valid" | "invalid" | "unconfigured" | "unavailable";

export type AdminPinResetTokenInspection =
  | { status: "valid"; expiresAt: string }
  | { status: "invalid" | "expired" | "used" | "unconfigured" | "unavailable" };

export type ConsumeAdminPinResetResult =
  | { ok: true; updatedAt: string }
  | {
      ok: false;
      reason: "invalid" | "expired" | "used" | "invalid_pin" | "unconfigured" | "unavailable";
      message: string;
    };

function getSessionSecret() {
  return process.env.ADMIN_SESSION_SECRET ?? "";
}

export function isSessionSecretConfigured() {
  return Boolean(getSessionSecret());
}

function isUndefinedTableError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "42P01";
}

function deriveScryptKey(pin: string, salt: Buffer, keylen: number, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(pin, salt, keylen, options, (error, derivedKey) => {
      if (error) {
        reject(error);
      } else {
        resolve(derivedKey);
      }
    });
  });
}

function hashResetToken(rawToken: string) {
  return createHash("sha256").update(rawToken, "utf8").digest("hex");
}

function signPayload(payload: string) {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

function stringsMatchTimingSafe(actual: string, expected: string) {
  const actualBuffer = Buffer.from(actual, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");

  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

function parseVerifiedSession(token: string | undefined): ParsedSession | null {
  if (!token || !isSessionSecretConfigured()) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") {
    return null;
  }

  const expiresAt = Number(parts[1]);
  const tokenId = parts[2];
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now() || !tokenId) {
    return null;
  }

  const payload = parts.slice(0, 3).join(".");
  if (!stringsMatchTimingSafe(parts[3], signPayload(payload))) {
    return null;
  }

  return { tokenId, expiresAt };
}

export async function hashAdminPin(pin: string): Promise<string> {
  const salt = randomBytes(SCRYPT_SALT_BYTES);
  const derived = await deriveScryptKey(pin, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAXMEM,
  });

  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

export async function verifyAdminPinHash(pin: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    return false;
  }

  const cost = Number.parseInt(parts[1], 10);
  const blockSize = Number.parseInt(parts[2], 10);
  const parallelization = Number.parseInt(parts[3], 10);
  const saltHex = parts[4];
  const expectedHex = parts[5];

  if (
    !Number.isInteger(cost) ||
    cost < 16384 ||
    cost > 131072 ||
    (cost & (cost - 1)) !== 0 ||
    !Number.isInteger(blockSize) ||
    blockSize < 8 ||
    blockSize > 16 ||
    !Number.isInteger(parallelization) ||
    parallelization < 1 ||
    parallelization > 4 ||
    !/^[0-9a-f]{32,128}$/.test(saltHex) ||
    !/^[0-9a-f]{64,256}$/.test(expectedHex)
  ) {
    return false;
  }

  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(expectedHex, "hex");
  const actual = await deriveScryptKey(pin, salt, expected.length, {
    N: cost,
    r: blockSize,
    p: parallelization,
    maxmem: SCRYPT_VERIFY_MAXMEM,
  });

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function getAdminAuthStatus(): Promise<AdminAuthStatus> {
  const sessionSecretConfigured = isSessionSecretConfigured();
  const databaseConfigured = Boolean(postgresPool);
  const hasEnvPin = Boolean(process.env.ADMIN_PIN);

  if (postgresPool) {
    try {
      const result = await postgresPool.query<{ updated_at: Date }>(
        "SELECT updated_at FROM admin_credentials WHERE id = 1 LIMIT 1",
      );

      if (result.rows.length > 0) {
        return {
          configured: sessionSecretConfigured,
          pinSource: "database",
          pinUpdatedAt: result.rows[0].updated_at.toISOString(),
          databaseConfigured,
          sessionSecretConfigured,
          storageUnavailable: false,
        };
      }
    } catch (error) {
      if (!isUndefinedTableError(error)) {
        console.error("Failed to read admin credentials status.", error);
        return {
          configured: false,
          pinSource: "none",
          pinUpdatedAt: null,
          databaseConfigured,
          sessionSecretConfigured,
          storageUnavailable: true,
        };
      }
    }
  }

  const pinSource: AdminPinSource = hasEnvPin ? "env" : "none";
  return {
    configured: sessionSecretConfigured && pinSource !== "none",
    pinSource,
    pinUpdatedAt: null,
    databaseConfigured,
    sessionSecretConfigured,
    storageUnavailable: false,
  };
}

export async function verifyAdminPin(pin: string): Promise<AdminPinVerificationResult> {
  if (!isSessionSecretConfigured()) {
    return "unconfigured";
  }

  // เมื่อเจ้าของร้านตั้งรหัส PIN ส่วนตัวในฐานข้อมูลแล้ว จะใช้รหัสในฐานข้อมูลเท่านั้น
  // และจะไม่ย้อนกลับไปยอมรับ ADMIN_PIN จาก env var อีก
  if (postgresPool) {
    try {
      const result = await postgresPool.query<{ pin_hash: string }>(
        "SELECT pin_hash FROM admin_credentials WHERE id = 1 LIMIT 1",
      );

      if (result.rows.length > 0) {
        const matched = await verifyAdminPinHash(pin, result.rows[0].pin_hash);
        return matched ? "valid" : "invalid";
      }
    } catch (error) {
      if (!isUndefinedTableError(error)) {
        console.error("Admin PIN verification failed against PostgreSQL.", error);
        return "unavailable";
      }
    }
  }

  const expectedPin = process.env.ADMIN_PIN ?? "";
  if (!expectedPin) {
    return "unconfigured";
  }

  return stringsMatchTimingSafe(pin, expectedPin) ? "valid" : "invalid";
}

export async function createAdminPinResetToken(
  ttlMinutes = ADMIN_PIN_RESET_DEFAULT_TTL_MINUTES,
): Promise<{ token: string; path: string; expiresAt: string; ttlMinutes: number }> {
  if (!postgresPool) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }

  const safeTtlMinutes = normalizeResetTtlMinutes(ttlMinutes);
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + safeTtlMinutes * 60 * 1000);

  const client = await postgresPool.connect();
  try {
    await client.query("BEGIN");
    // ยกเลิกลิงก์เก่าที่หมดอายุหรือยังไม่ได้ใช้งาน เพื่อให้ลิงก์ล่าสุดเพียงลิงก์เดียวที่ใช้งานได้
    await client.query("DELETE FROM admin_pin_reset_tokens WHERE expires_at <= NOW() OR used_at IS NULL");
    await client.query(
      "INSERT INTO admin_pin_reset_tokens (token_hash, expires_at) VALUES ($1, $2)",
      [tokenHash, expiresAt],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    if (isUndefinedTableError(error)) {
      throw new Error("PIN_RESET_MIGRATION_REQUIRED");
    }
    throw error;
  } finally {
    client.release();
  }

  return {
    token: rawToken,
    path: `/admin/reset-pin?token=${encodeURIComponent(rawToken)}`,
    expiresAt: expiresAt.toISOString(),
    ttlMinutes: safeTtlMinutes,
  };
}

/**
 * ตรวจสอบสถานะลิงก์รีเซ็ตแบบอ่านอย่างเดียว (ห้ามบริโภคโทเค็นใน GET เพื่อป้องกันพรีวิวลิงก์ของ LINE/Messenger ทำลิงก์พัง)
 */
export async function inspectAdminPinResetToken(rawToken: string | undefined): Promise<AdminPinResetTokenInspection> {
  if (!isSessionSecretConfigured()) {
    return { status: "unconfigured" };
  }

  if (!postgresPool) {
    return { status: "unavailable" };
  }

  if (!rawToken || !ADMIN_PIN_RESET_TOKEN_PATTERN.test(rawToken)) {
    return { status: "invalid" };
  }

  const tokenHash = hashResetToken(rawToken);

  try {
    const result = await postgresPool.query<{ expires_at: Date; used_at: Date | null }>(
      "SELECT expires_at, used_at FROM admin_pin_reset_tokens WHERE token_hash = $1 LIMIT 1",
      [tokenHash],
    );

    if (result.rows.length === 0) {
      return { status: "invalid" };
    }

    const row = result.rows[0];
    if (row.used_at !== null) {
      return { status: "used" };
    }

    if (row.expires_at.getTime() <= Date.now()) {
      return { status: "expired" };
    }

    return { status: "valid", expiresAt: row.expires_at.toISOString() };
  } catch (error) {
    console.error("Failed to inspect admin PIN reset token.", error);
    return { status: "unavailable" };
  }
}

export async function consumeAdminPinResetToken(
  rawToken: string,
  newPin: string,
): Promise<ConsumeAdminPinResetResult> {
  if (!isSessionSecretConfigured()) {
    return {
      ok: false,
      reason: "unconfigured",
      message: "ระบบยังไม่ได้ตั้งค่ารหัสลับเซสชัน (ADMIN_SESSION_SECRET)",
    };
  }

  if (!postgresPool) {
    return {
      ok: false,
      reason: "unavailable",
      message: "ระบบฐานข้อมูลยังไม่พร้อมใช้งาน กรุณาลองใหม่",
    };
  }

  const pinValidation = validateNewAdminPin(newPin);
  if (!pinValidation.ok) {
    return { ok: false, reason: "invalid_pin", message: pinValidation.message };
  }

  // ตรวจโทเค็นก่อนคำนวณ scrypt เพื่อไม่ให้สิ้นเปลือง CPU กับโทเค็นที่ผิดหรือหมดอายุ
  const inspection = await inspectAdminPinResetToken(rawToken);
  if (inspection.status === "invalid") {
    return {
      ok: false,
      reason: "invalid",
      message: "ลิงก์รีเซ็ต PIN ไม่ถูกต้อง กรุณาขอลิงก์ใหม่จากผู้ดูแลระบบ",
    };
  }
  if (inspection.status === "used") {
    return {
      ok: false,
      reason: "used",
      message: "ลิงก์นี้ถูกใช้งานไปแล้ว กรุณาขอลิงก์ใหม่หากต้องการเปลี่ยน PIN อีกครั้ง",
    };
  }
  if (inspection.status === "expired") {
    return {
      ok: false,
      reason: "expired",
      message: "ลิงก์รีเซ็ต PIN หมดอายุแล้ว กรุณาขอลิงก์ใหม่จากผู้ดูแลระบบ",
    };
  }
  if (inspection.status === "unconfigured") {
    return {
      ok: false,
      reason: "unconfigured",
      message: "ระบบยังไม่ได้ตั้งค่ารหัสลับเซสชัน (ADMIN_SESSION_SECRET)",
    };
  }
  if (inspection.status === "unavailable") {
    return {
      ok: false,
      reason: "unavailable",
      message: "ระบบฐานข้อมูลยังไม่พร้อมใช้งาน กรุณาลองใหม่",
    };
  }

  const tokenHash = hashResetToken(rawToken);
  const pinHash = await hashAdminPin(newPin);
  const client = await postgresPool.connect();

  try {
    await client.query("BEGIN");

    const consumed = await client.query<{ token_hash: string }>(
      `UPDATE admin_pin_reset_tokens
       SET used_at = NOW()
       WHERE token_hash = $1
         AND used_at IS NULL
         AND expires_at > NOW()
       RETURNING token_hash`,
      [tokenHash],
    );

    if (consumed.rowCount !== 1) {
      await client.query("ROLLBACK");
      return {
        ok: false,
        reason: "used",
        message: "ลิงก์รีเซ็ต PIN ถูกใช้งานไปแล้วหรือหมดอายุ กรุณาขอลิงก์ใหม่",
      };
    }

    const updated = await client.query<{ updated_at: Date }>(
      `INSERT INTO admin_credentials (id, pin_hash, updated_at)
       VALUES (1, $1, NOW())
       ON CONFLICT (id) DO UPDATE
       SET pin_hash = EXCLUDED.pin_hash,
           updated_at = NOW()
       RETURNING updated_at`,
      [pinHash],
    );

    // ลบลิงก์รีเซ็ตอื่นที่ยังไม่ถูกใช้ และยกเลิกเซสชันผู้ดูแลทุกอุปกรณ์ทันที
    await client.query("DELETE FROM admin_pin_reset_tokens WHERE token_hash <> $1 AND used_at IS NULL", [tokenHash]);
    await client.query("DELETE FROM admin_sessions");

    await client.query("COMMIT");

    return {
      ok: true,
      updatedAt: updated.rows[0].updated_at.toISOString(),
    };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("Failed to consume admin PIN reset token.", error);
    return {
      ok: false,
      reason: "unavailable",
      message: "บันทึกรหัส PIN ใหม่ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
    };
  } finally {
    client.release();
  }
}

export async function createAdminSession(): Promise<string> {
  const expiresAt = Date.now() + ADMIN_SESSION_MAX_AGE * 1000;
  const tokenId = randomBytes(16).toString("hex");
  const payload = `v1.${expiresAt}.${tokenId}`;
  const token = `${payload}.${signPayload(payload)}`;

  if (!postgresPool) throw new Error("DATABASE_NOT_CONFIGURED");
  await postgresPool.query("DELETE FROM admin_sessions WHERE expires_at <= NOW()");
  await postgresPool.query(
    "INSERT INTO admin_sessions (token_id, expires_at) VALUES ($1, $2)",
    [tokenId, new Date(expiresAt)],
  );

  return token;
}

export async function verifyAdminSession(token: string | undefined): Promise<boolean> {
  const parsed = parseVerifiedSession(token);
  if (!parsed) {
    return false;
  }

  if (!postgresPool) {
    return false;
  }

  try {
    const result = await postgresPool.query(
      "SELECT 1 FROM admin_sessions WHERE token_id = $1 AND expires_at > NOW() LIMIT 1",
      [parsed.tokenId],
    );
    return result.rowCount !== null && result.rowCount > 0;
  } catch (error) {
    console.error("Admin session verification failed.", error);
    return false;
  }
}

export async function revokeAdminSession(token: string | undefined): Promise<void> {
  const parsed = parseVerifiedSession(token);
  if (!parsed) return;
  if (!postgresPool) throw new Error("DATABASE_NOT_CONFIGURED");
  await postgresPool.query("DELETE FROM admin_sessions WHERE token_id = $1", [parsed.tokenId]);
}

export function getAdminCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE,
  };
}
