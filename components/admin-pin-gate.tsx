"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./icons";

interface AdminPinGateProps {
  configured: boolean;
  databaseConfigured?: boolean;
  sessionSecretConfigured?: boolean;
  storageUnavailable?: boolean;
}

export function AdminPinGate({
  configured,
  databaseConfigured = false,
  sessionSecretConfigured = true,
  storageUnavailable = false,
}: AdminPinGateProps) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, startTransition] = useTransition();

  const busy = isSubmitting || isRefreshing;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) {
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const result: unknown = await response.json().catch(() => null);
      const message = typeof result === "object" && result !== null && "message" in result && typeof result.message === "string"
        ? result.message
        : "ไม่สามารถเข้าสู่ระบบผู้ดูแลได้";

      if (!response.ok) {
        setError(message);
        setIsSubmitting(false);
        return;
      }

      startTransition(() => {
        router.refresh();
      });
    } catch {
      setError("เชื่อมต่อระบบผู้ดูแลไม่สำเร็จ กรุณาลองใหม่");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-background px-gutter py-16 text-on-background">
      <div className="mx-auto flex min-h-[70vh] w-full max-w-md items-center justify-center">
        <section className="w-full border border-outline-variant bg-surface-container-lowest p-8 md:p-10">
          <div className="mb-8 text-center">
            <div className="relative mx-auto mb-5 h-16 w-16 overflow-hidden rounded-full border border-outline-variant bg-surface-dim">
              <Image fill sizes="64px" className="object-cover" src="/images/brand-logo.jpg" alt="ตรา KORN & COINS" />
            </div>
            <p className="text-xs font-medium text-primary">กร เหรียญทองคำ · สำหรับทีมงาน</p>
            <h1 className="mt-2 font-headline-lg text-headline-lg text-on-surface">พื้นที่จัดการร้าน</h1>
            <p className="mt-2 text-sm text-on-surface-variant">กรอก PIN ของผู้ดูแลเพื่อเข้าสู่หน้าลงรายการและดูแลข้อความลูกค้า</p>
          </div>

          {configured ? (
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label className="mb-2 block text-xs font-medium text-on-surface-variant" htmlFor="admin-pin">รหัส PIN ผู้ดูแล</label>
                <input
                  autoComplete="one-time-code"
                  autoFocus
                  className="pin-box-input w-full text-center text-xl tracking-[0.4em] text-on-surface transition-colors"
                  id="admin-pin"
                  inputMode="numeric"
                  maxLength={32}
                  name="pin"
                  onChange={(event) => setPin(event.target.value)}
                  placeholder="••••••"
                  required
                  type="password"
                  value={pin}
                />
              </div>
              {error ? (
                <p className="border-l-2 border-error bg-error-container px-4 py-3 text-center text-sm text-on-error-container" role="alert">
                  {error}
                </p>
              ) : null}
              <button
                className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
                disabled={busy || pin.length === 0}
                type="submit"
              >
                {busy ? "กำลังตรวจสอบ..." : "เข้าสู่พื้นที่จัดการร้าน"}
                <Icon name="arrow-right" size={16} />
              </button>
              <p className="text-center text-xs leading-relaxed text-ink-faint">
                ลืมรหัส PIN หรือต้องการตั้งใหม่? ติดต่อทีมดูแลเว็บไซต์เพื่อขอรับลิงก์รีเซ็ต PIN แบบใช้ครั้งเดียว
              </p>
            </form>
          ) : storageUnavailable ? (
            <p className="border-l-2 border-error bg-error-container px-4 py-3 text-center text-sm leading-6 text-on-error-container" role="alert">
              ไม่สามารถเชื่อมต่อฐานข้อมูลยืนยันตัวตนได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง
            </p>
          ) : !sessionSecretConfigured ? (
            <p className="border-l-2 border-primary bg-surface-container-low px-4 py-3 text-center text-sm leading-6 text-on-surface" role="alert">
              ระบบผู้ดูแลยังไม่ได้ตั้งค่ารหัสลับเซสชัน กรุณาตั้งค่า <code>ADMIN_SESSION_SECRET</code> ก่อนใช้งาน
            </p>
          ) : databaseConfigured ? (
            <p className="border-l-2 border-primary bg-surface-container-low px-4 py-3 text-center text-sm leading-6 text-on-surface" role="alert">
              ยังไม่ได้ตั้งรหัส PIN ผู้ดูแล เจ้าของร้านสามารถตั้ง PIN ส่วนตัวผ่านลิงก์รีเซ็ตจากคำสั่ง <code>npm run admin:reset-link</code> หรือตั้งค่า <code>ADMIN_PIN</code>
            </p>
          ) : (
            <p className="border-l-2 border-primary bg-surface-container-low px-4 py-3 text-center text-sm leading-6 text-on-surface" role="alert">
              ระบบผู้ดูแลยังไม่ได้ตั้งค่า PIN กรุณาตั้งค่า <code>ADMIN_PIN</code> และ <code>ADMIN_SESSION_SECRET</code> ก่อนใช้งาน
            </p>
          )}

          <Link className="mt-6 inline-flex min-h-11 w-full items-center justify-center text-xs font-medium text-on-surface-variant transition-colors hover:text-primary" href="/">
            ← กลับหน้าร้าน
          </Link>
        </section>
      </div>
    </main>
  );
}
