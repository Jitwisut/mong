import { FIELD_LIMITS } from "../../../lib/inquiry-limits";
import { NextResponse } from "next/server";
import { createInquiry, inquiryTopicLabels, isInquiryKind } from "../../../lib/inquiry-repository";
import { isDatabaseConfigured } from "../../../lib/postgres";
import { checkRateLimit, readClientKey } from "../../../lib/rate-limit";

export const runtime = "nodejs";

const MAX_INQUIRIES_PER_WINDOW = 10;
const INQUIRY_WINDOW_MS = 10 * 60 * 1000;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_CHARS = /^[0-9+\-()\s]+$/;

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readField(body: JsonRecord, key: keyof typeof FIELD_LIMITS) {
  const value = body[key];
  return typeof value === "string" ? value.trim() : "";
}

function isValidPhone(phone: string) {
  if (!PHONE_ALLOWED_CHARS.test(phone)) {
    return false;
  }

  const digits = phone.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}

export async function POST(request: Request) {
  // ห้ามตอบสำเร็จถ้าไม่มีที่เก็บข้อมูล ไม่เช่นนั้นข้อความลูกค้าจะหายเงียบๆ
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "ระบบรับข้อความยังไม่พร้อมใช้งาน กรุณาติดต่อร้านโดยตรง" },
      { status: 503 },
    );
  }

  const clientKey = readClientKey(request);
  const rateLimit = await checkRateLimit(`inquiries:${clientKey}`, MAX_INQUIRIES_PER_WINDOW, INQUIRY_WINDOW_MS);

  if (!rateLimit) {
    return NextResponse.json({ error: "ระบบไม่พร้อมใช้งาน", message: "ระบบไม่พร้อมใช้งาน" }, { status: 503 });
  }

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: `ส่งข้อความถี่เกินไป กรุณารออีก ${Math.ceil(rateLimit.retryAfterSeconds / 60)} นาที` },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfterSeconds) } },
    );
  }

  const rawBody: unknown = await request.json().catch(() => null);

  if (!isRecord(rawBody)) {
    return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
  }

  for (const [key, max] of Object.entries(FIELD_LIMITS)) {
    const value = rawBody[key];
    if (typeof value === "string" && value.trim().length > max) {
      return NextResponse.json({ error: `กรุณากรอกข้อมูลไม่เกิน ${max} ตัวอักษร`, field: key }, { status: 400 });
    }
  }

  const kind = typeof rawBody.kind === "string" && isInquiryKind(rawBody.kind) ? rawBody.kind : null;
  const topic = readField(rawBody, "topic");
  const name = readField(rawBody, "name");
  const email = readField(rawBody, "email");
  const phone = readField(rawBody, "phone");
  const message = readField(rawBody, "message");

  if (!kind) {
    return NextResponse.json({ error: "ประเภทคำขอไม่ถูกต้อง" }, { status: 400 });
  }

  if (topic && !Object.hasOwn(inquiryTopicLabels, topic)) {
    return NextResponse.json({ error: "หัวข้อที่เลือกไม่ถูกต้อง" }, { status: 400 });
  }

  if (!name) {
    return NextResponse.json({ error: "กรุณาระบุชื่อผู้ติดต่อ" }, { status: 400 });
  }

  if (!email && !phone) {
    return NextResponse.json({ error: "กรุณาระบุอีเมลหรือเบอร์โทรศัพท์อย่างน้อยหนึ่งช่องทาง" }, { status: 400 });
  }

  if (email && !EMAIL_PATTERN.test(email)) {
    return NextResponse.json({ error: "รูปแบบอีเมลไม่ถูกต้อง" }, { status: 400 });
  }

  if (phone && !isValidPhone(phone)) {
    return NextResponse.json({ error: "รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง กรุณากรอกตัวเลข 8–15 หลัก" }, { status: 400 });
  }

  if (kind === "contact" && !message) {
    return NextResponse.json({ error: "กรุณาระบุข้อความที่ต้องการติดต่อ" }, { status: 400 });
  }

  try {
    const inquiry = await createInquiry({
      kind,
      topic,
      name,
      email,
      phone,
      message,
      productId: readField(rawBody, "productId"),
      productName: readField(rawBody, "productName"),
      productSlug: readField(rawBody, "productSlug"),
    });

    return NextResponse.json({ ok: true, id: inquiry.id }, { status: 201 });
  } catch (error) {
    console.error("Inquiry create failed.", error);
    return NextResponse.json(
      { error: "บันทึกข้อความไม่สำเร็จ กรุณาติดต่อร้านโดยตรง" },
      { status: 500 },
    );
  }
}
