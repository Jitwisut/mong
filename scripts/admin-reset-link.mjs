import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";
import { databaseOptions } from "../lib/database-options.mjs";

const PRODUCTION_ORIGIN = "https://www.xn--42cfr4bzcf9cu1cxa2j7g.com";
const DEFAULT_LOCAL_ORIGIN = "http://localhost:3000";
const DEFAULT_TTL_MINUTES = 60;
const MIN_TTL_MINUTES = 5;
const MAX_TTL_MINUTES = 24 * 60;

function printHelp() {
  console.log(`
สร้างลิงก์รีเซ็ต PIN แบบใช้ครั้งเดียวสำหรับเจ้าของร้าน (KORN & COINS)

การใช้งาน:
  npm run admin:reset-link
  npm run admin:reset-link -- --prod
  npm run admin:reset-link -- --prod --ttl 1440
  npm run admin:reset-link -- --origin https://your-domain.com --ttl 60

ตัวเลือก:
  --prod             ใช้โดเมนเว็บไซต์จริง (${PRODUCTION_ORIGIN})
  --origin <url>     ระบุโดเมนปลายทางเอง เช่น https://example.com
  --ttl <minutes>    อายุของลิงก์เป็นนาที (${MIN_TTL_MINUTES}–${MAX_TTL_MINUTES}, ค่าเริ่มต้น ${DEFAULT_TTL_MINUTES})
  --help, -h         แสดงวิธีใช้งานนี้

หมายเหตุ:
  - หากไม่ได้ส่ง DATABASE_URL / DIRECT_URL ในคำสั่ง สคริปต์จะอ่านจาก .env.local อัตโนมัติ
  - หากต้องการสร้างลิงก์สำหรับเว็บจริง ให้ส่ง DATABASE_URL ของฐานข้อมูลจริงพร้อม --prod
`.trim());
}

function parseArgs(argv) {
  let originArg = "";
  let useProd = false;
  let ttlMinutes = DEFAULT_TTL_MINUTES;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    }

    if (arg === "--prod") {
      useProd = true;
      continue;
    }

    if (arg === "--origin") {
      const next = argv[index + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("กรุณาระบุ URL หลัง --origin เช่น --origin https://example.com");
      }
      originArg = next;
      index += 1;
      continue;
    }

    if (arg.startsWith("--origin=")) {
      originArg = arg.slice("--origin=".length);
      continue;
    }

    if (arg === "--ttl") {
      const next = argv[index + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("กรุณาระบุจำนวนนาทีหลัง --ttl เช่น --ttl 60");
      }
      ttlMinutes = Number.parseInt(next, 10);
      index += 1;
      continue;
    }

    if (arg.startsWith("--ttl=")) {
      ttlMinutes = Number.parseInt(arg.slice("--ttl=".length), 10);
      continue;
    }

    throw new Error(`ไม่รู้จักตัวเลือก: ${arg} (ใช้ --help เพื่อดูวิธีใช้งาน)`);
  }

  if (!Number.isInteger(ttlMinutes) || ttlMinutes < MIN_TTL_MINUTES || ttlMinutes > MAX_TTL_MINUTES) {
    throw new Error(`ค่า --ttl ต้องเป็นตัวเลขระหว่าง ${MIN_TTL_MINUTES} ถึง ${MAX_TTL_MINUTES} นาที`);
  }

  return { originArg, useProd, ttlMinutes };
}

function resolveOrigin(originArg, useProd) {
  const candidate =
    originArg.trim() ||
    (useProd ? PRODUCTION_ORIGIN : "") ||
    process.env.SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    DEFAULT_LOCAL_ORIGIN;

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(`URL ปลายทางไม่ถูกต้อง: ${candidate}`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`URL ปลายทางต้องขึ้นต้นด้วย http:// หรือ https:// เท่านั้น: ${candidate}`);
  }

  return {
    origin: parsed.origin,
    isFallbackLocal: !originArg.trim() && !useProd && !process.env.SITE_URL?.trim() && !process.env.NEXT_PUBLIC_SITE_URL?.trim(),
  };
}

const { originArg, useProd, ttlMinutes } = parseArgs(process.argv.slice(2));

// โหลด .env.local เฉพาะกรณีที่ไม่ได้ส่ง DATABASE_URL/DIRECT_URL มาจากคำสั่งภายนอก
// เพื่อไม่ให้ค่าพัฒนาในเครื่องไปปะปนเวลาสร้างลิงก์บนฐานข้อมูลจริง
if (!process.env.DIRECT_URL && !process.env.DATABASE_URL) {
  const envLocalPath = resolve(process.cwd(), ".env.local");
  if (existsSync(envLocalPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envLocalPath);
  }
}

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("ตั้งค่า DATABASE_URL หรือ DIRECT_URL ก่อนรัน npm run admin:reset-link");
}

const { origin, isFallbackLocal } = resolveOrigin(originArg, useProd);
// ลิงก์ของเว็บจริงต้องบันทึกในฐานข้อมูลจริง ไม่งั้นจะได้ลิงก์ที่เปิดแล้วใช้ไม่ได้
const databaseUrl = new URL(connectionString);
const databaseHost = databaseUrl.searchParams.get("host") || databaseUrl.hostname;
const isLocal = (host) => ["localhost", "127.0.0.1", "[::1]", "::1"].includes(host) || host.startsWith("/");
if (isLocal(databaseHost) && !isLocal(new URL(origin).hostname)) {
  throw new Error(`DATABASE_URL ยังชี้ไปฐานข้อมูลในเครื่อง ลิงก์ของ ${origin} จะใช้ไม่ได้ กรุณาส่ง DATABASE_URL ของฐานข้อมูลจริง`);
}
const rawToken = randomBytes(32).toString("base64url");
const tokenHash = createHash("sha256").update(rawToken, "utf8").digest("hex");
const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

const client = new pg.Client(databaseOptions(connectionString));

try {
  await client.connect();
  await client.query("BEGIN");
  await client.query("DELETE FROM admin_pin_reset_tokens WHERE expires_at <= NOW() OR used_at IS NULL");
  await client.query(
    "INSERT INTO admin_pin_reset_tokens (token_hash, expires_at) VALUES ($1, $2)",
    [tokenHash, expiresAt],
  );
  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK").catch(() => undefined);
  if (typeof error === "object" && error !== null && "code" in error && error.code === "42P01") {
    throw new Error("ยังไม่พบตาราง admin_pin_reset_tokens กรุณารัน npm run db:migrate ก่อน");
  }
  throw error;
} finally {
  await client.end();
}

const resetUrl = `${origin}/admin/reset-pin?token=${encodeURIComponent(rawToken)}`;
const thaiExpiry = expiresAt.toLocaleString("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

console.log("");
console.log("สร้างลิงก์ตั้งรหัส PIN ใหม่สำหรับเจ้าของร้านเรียบร้อยแล้ว (ใช้ได้ครั้งเดียว):");
console.log("");
console.log(resetUrl);
console.log("");
console.log(`หมดอายุ: ${thaiExpiry} น. (${ttlMinutes} นาที)`);
console.log("- ลิงก์เก่าที่ยังไม่ถูกใช้ทั้งหมดถูกยกเลิกแล้ว");
console.log("- เมื่อเจ้าของร้านตั้ง PIN ใหม่เรียบร้อย ระบบจะเข้ารหัส PIN แบบทางเดียวและออกจากระบบทุกอุปกรณ์อัตโนมัติ");
if (isFallbackLocal) {
  console.log("- หมายเหตุ: กำลังใช้โดเมนในเครื่อง (http://localhost:3000) หากต้องการส่งให้เจ้าของร้านบนเว็บจริงให้เติม -- --prod หรือ -- --origin https://...");
}
console.log("");
