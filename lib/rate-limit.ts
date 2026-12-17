import "server-only";
import { createHash } from "node:crypto";
import { postgresPool } from "./postgres";

function digest(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

export async function checkRateLimit(key: string, limit: number, windowMs: number) {
  if (!postgresPool) return null;
  try {
    const { rows } = await postgresPool.query<{ attempts: number; seconds: number }>(
      `INSERT INTO rate_limits (key_hash, attempts, expires_at)
       VALUES ($1, 1, NOW() + $2 * INTERVAL '1 millisecond')
       ON CONFLICT (key_hash) DO UPDATE SET
         attempts = CASE WHEN rate_limits.expires_at <= NOW() THEN 1 ELSE rate_limits.attempts + 1 END,
         expires_at = CASE WHEN rate_limits.expires_at <= NOW() THEN EXCLUDED.expires_at ELSE rate_limits.expires_at END
       RETURNING attempts, CEIL(EXTRACT(EPOCH FROM expires_at - NOW()))::int AS seconds`,
      [digest(key), windowMs],
    );
    if (Math.random() < 0.01) {
      void postgresPool.query("DELETE FROM rate_limits WHERE expires_at <= NOW()").catch(console.error);
    }
    return { allowed: rows[0].attempts <= limit, retryAfterSeconds: rows[0].seconds };
  } catch (error) {
    console.error("Rate limit storage unavailable", error);
    return null;
  }
}

export async function clearRateLimit(key: string) {
  await postgresPool?.query("DELETE FROM rate_limits WHERE key_hash = $1", [digest(key)]);
}

/**
 * อ่านตัวตน IP ของผู้เรียกอย่างปลอดภัย:
 * - ไม่เชื่อค่า X-Forwarded-For ตัวแรกที่ client ปลอมมาเองได้
 * - หากอยู่หลังแพลตฟอร์มที่กำหนด header เอง (Vercel / Cloudflare) ให้ใช้ค่านั้น
 * - หากตั้ง TRUST_PROXY=true ให้ใช้ x-real-ip หรือค่าท้ายสุดที่ reverse proxy เติม
 * - หากไม่ได้อยู่หลัง proxy ที่เชื่อถือได้ จะไม่รับ header ที่ปลอมได้จาก client
 */
export function readClientKey(request: Request) {
  const vercelIp = request.headers.get("x-vercel-forwarded-for")?.split(",").at(-1)?.trim();
  if (vercelIp && process.env.VERCEL) {
    return vercelIp;
  }

  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp && (process.env.CF_PAGES || process.env.TRUST_CLOUDFLARE === "true")) {
    return cfIp;
  }

  if (process.env.TRUST_PROXY === "true" || process.env.VERCEL) {
    const realIp = request.headers.get("x-real-ip")?.trim();
    if (realIp) {
      return realIp;
    }

    const forwarded = request.headers.get("x-forwarded-for");
    const lastIp = forwarded
      ?.split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .at(-1);

    if (lastIp) {
      return lastIp;
    }
  }

  return "direct";
}
