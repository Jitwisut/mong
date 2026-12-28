import type { Metadata } from "next";
import { AdminPinResetForm } from "../../../components/admin-pin-reset-form";
import { inspectAdminPinResetToken } from "../../../lib/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ตั้งรหัส PIN ผู้ดูแลใหม่ | KORN & COINS",
  description: "ลิงก์สำหรับเจ้าของร้านตั้งรหัส PIN เข้าสู่ระบบจัดการร้าน KORN & COINS แบบส่วนตัว",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

interface AdminResetPinPageProps {
  searchParams: Promise<{ token?: string | string[] }>;
}

export default async function AdminResetPinPage({ searchParams }: AdminResetPinPageProps) {
  const resolved = await searchParams;
  const rawToken = Array.isArray(resolved.token) ? resolved.token[0] : resolved.token;
  const trimmedToken = typeof rawToken === "string" ? rawToken.trim() : "";

  const inspection = await inspectAdminPinResetToken(trimmedToken);

  if (inspection.status === "valid") {
    return (
      <AdminPinResetForm
        expiresAt={inspection.expiresAt}
        initialStatus="valid"
        token={trimmedToken}
      />
    );
  }

  return <AdminPinResetForm initialStatus={inspection.status} />;
}
