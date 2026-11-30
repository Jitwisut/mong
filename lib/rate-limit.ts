import "server-only";

interface Attempt {
  count: number;
  expiresAt: number;
}

type GlobalWithRateLimit = typeof globalThis & {
  __kornCoinsRateLimit?: Map<string, Attempt>;
};

const globalForRateLimit = globalThis as GlobalWithRateLimit;

// เก็บในหน่วยความจำของ process เดียว เพียงพอสำหรับร้านที่รันอินสแตนซ์เดียว
// พร้อมล้างรายการที่หมดอายุและจำกัดขนาด Map เพื่อกัน memory leak
const MAX_TRACKED_KEYS = 10_000;
const attempts = globalForRateLimit.__kornCoinsRateLimit ?? new Map<string, Attempt>();
globalForRateLimit.__kornCoinsRateLimit = attempts;

function pruneExpired(now: number) {
  for (const [key, entry] of attempts) {
    if (entry.expiresAt <= now) {
      attempts.delete(key);
    }
  }

  // หากยังเกินขีดจำกัด (เช่น โดนยิงสุ่ม key จำนวนมาก) ให้ไล่ลบตัวเก่าสุดออก
  while (attempts.size >= MAX_TRACKED_KEYS) {
    const oldestKey = attempts.keys().next().value;
    if (oldestKey === undefined) {
      break;
    }
    attempts.delete(oldestKey);
  }
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const existing = attempts.get(key);

  if (!existing || existing.expiresAt <= now) {
    if (attempts.size >= MAX_TRACKED_KEYS) {
      pruneExpired(now);
    }
    attempts.set(key, { count: 1, expiresAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }

  existing.count += 1;

  if (existing.count > limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.expiresAt - now) / 1000)),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function clearRateLimit(key: string) {
  attempts.delete(key);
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
  if (cfIp && (process.env.CF_PAGES || process.env.TRUST_PROXY === "true")) {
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
