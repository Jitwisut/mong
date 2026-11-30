import "server-only";

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { postgresPool } from "./postgres";

export const ADMIN_SESSION_COOKIE = "korn_admin_session";
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 12;

interface ParsedSession {
  tokenId: string;
  expiresAt: number;
}

function getSessionSecret() {
  return process.env.ADMIN_SESSION_SECRET ?? "";
}

function signPayload(payload: string) {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

function signaturesMatch(actual: string, expected: string) {
  const actualBuffer = Buffer.from(actual, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");

  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

function isMissingTableError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "42P01";
}

function parseVerifiedSession(token: string | undefined): ParsedSession | null {
  if (!token || !isAdminAuthConfigured()) {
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
  if (!signaturesMatch(parts[3], signPayload(payload))) {
    return null;
  }

  return { tokenId, expiresAt };
}

export function isAdminAuthConfigured() {
  return Boolean(process.env.ADMIN_PIN && getSessionSecret());
}

export function isAdminPinValid(pin: string) {
  const expectedPin = process.env.ADMIN_PIN ?? "";
  const actualBuffer = Buffer.from(pin, "utf8");
  const expectedBuffer = Buffer.from(expectedPin, "utf8");

  return expectedBuffer.length > 0 && actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

export async function createAdminSession(): Promise<string> {
  const expiresAt = Date.now() + ADMIN_SESSION_MAX_AGE * 1000;
  const tokenId = randomBytes(16).toString("hex");
  const payload = `v1.${expiresAt}.${tokenId}`;
  const token = `${payload}.${signPayload(payload)}`;

  if (postgresPool) {
    try {
      await postgresPool.query("DELETE FROM admin_sessions WHERE expires_at <= NOW()");
      await postgresPool.query(
        "INSERT INTO admin_sessions (token_id, expires_at) VALUES ($1, $2)",
        [tokenId, new Date(expiresAt)],
      );
    } catch (error) {
      if (isMissingTableError(error)) {
        console.warn("admin_sessions table missing; run npm run db:migrate for server-side session revocation.");
      } else {
        throw error;
      }
    }
  }

  return token;
}

export async function verifyAdminSession(token: string | undefined): Promise<boolean> {
  const parsed = parseVerifiedSession(token);
  if (!parsed) {
    return false;
  }

  if (!postgresPool) {
    return true;
  }

  try {
    const result = await postgresPool.query(
      "SELECT 1 FROM admin_sessions WHERE token_id = $1 AND expires_at > NOW() LIMIT 1",
      [parsed.tokenId],
    );
    return result.rowCount !== null && result.rowCount > 0;
  } catch (error) {
    if (isMissingTableError(error)) {
      console.warn("admin_sessions table missing; falling back to HMAC session verification.");
      return true;
    }

    console.error("Admin session verification failed.", error);
    return false;
  }
}

export async function revokeAdminSession(token: string | undefined): Promise<void> {
  const parsed = parseVerifiedSession(token);
  if (!parsed || !postgresPool) {
    return;
  }

  try {
    await postgresPool.query("DELETE FROM admin_sessions WHERE token_id = $1", [parsed.tokenId]);
  } catch (error) {
    if (!isMissingTableError(error)) {
      console.error("Admin session revocation failed.", error);
    }
  }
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
