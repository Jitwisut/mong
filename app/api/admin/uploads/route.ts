import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifyAdminSession, ADMIN_SESSION_COOKIE } from "../../../../lib/admin-auth";
import { saveProductImage } from "../../../../lib/product-image-repository";

export const runtime = "nodejs";

// Vercel ตัด request body ที่ใหญ่เกิน ~4.5MB ฝั่งฟอร์มจึงย่อภาพก่อนส่งเสมอ
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function detectImageMimeType(bytes: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(PNG_MAGIC)) {
    return "image/png";
  }

  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
    bytes.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

export async function POST(request: Request) {
  const cookieStore = await cookies();

  if (!(await verifyAdminSession(cookieStore.get(ADMIN_SESSION_COOKIE)?.value))) {
    return NextResponse.json({ error: "ไม่ได้รับอนุญาต" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "รูปแบบคำขออัปโหลดไม่ถูกต้อง ต้องส่งแบบ multipart/form-data" }, { status: 400 });
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "ไม่พบไฟล์รูปภาพ" }, { status: 400 });
  }

  if (file.size === 0) {
    return NextResponse.json({ error: "ไฟล์รูปภาพว่างเปล่า" }, { status: 400 });
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "ไฟล์ใหญ่เกิน 4MB กรุณาย่อขนาดก่อนอัปโหลด" }, { status: 413 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const detectedMimeType = detectImageMimeType(bytes);

  if (!detectedMimeType) {
    return NextResponse.json({ error: "รองรับเฉพาะไฟล์รูปภาพ JPEG, PNG และ WebP ที่สมบูรณ์เท่านั้น" }, { status: 415 });
  }

  try {
    const id = randomUUID();
    await saveProductImage(id, {
      mimeType: detectedMimeType,
      bytes,
    });

    return NextResponse.json({ url: `/api/images/${id}` }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "DATABASE_NOT_CONFIGURED") {
      return NextResponse.json({ error: "ยังไม่ได้ตั้งค่า DATABASE_URL" }, { status: 503 });
    }

    console.error("Admin image upload failed.", error);
    return NextResponse.json({ error: "อัปโหลดรูปภาพไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
  }
}
