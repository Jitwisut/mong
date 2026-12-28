"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useState } from "react";
import {
  ADMIN_PIN_MAX_LENGTH,
  ADMIN_PIN_MIN_LENGTH,
  validateNewAdminPin,
} from "../lib/admin-pin-policy";
import { Icon } from "./icons";

type ResetPageStatus =
  | "valid"
  | "invalid"
  | "expired"
  | "used"
  | "unconfigured"
  | "unavailable"
  | "success";

interface AdminPinResetFormProps {
  initialStatus: Exclude<ResetPageStatus, "success">;
  token?: string;
  expiresAt?: string;
}

function formatThaiExpiry(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  });
}

export function AdminPinResetForm({ initialStatus, token, expiresAt }: AdminPinResetFormProps) {
  const [status, setStatus] = useState<ResetPageStatus>(initialStatus);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formattedExpiry = expiresAt ? formatThaiExpiry(expiresAt) : "";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || !token) {
      return;
    }

    setError("");

    const validation = validateNewAdminPin(pin);
    if (!validation.ok) {
      setError(validation.message);
      return;
    }

    if (pin !== confirmPin) {
      setError("รหัส PIN ทั้งสองช่องไม่ตรงกัน กรุณาตรวจสอบอีกครั้ง");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/admin/pin-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, pin, confirmPin }),
      });

      const result: unknown = await response.json().catch(() => null);
      const record = typeof result === "object" && result !== null ? (result as Record<string, unknown>) : null;
      const message =
        record && typeof record.message === "string"
          ? record.message
          : "ไม่สามารถบันทึกรหัส PIN ใหม่ได้ กรุณาลองอีกครั้ง";
      const reason = record && typeof record.reason === "string" ? record.reason : "";

      if (!response.ok) {
        if (reason === "used" || reason === "expired" || reason === "invalid") {
          setStatus(reason);
          setPin("");
          setConfirmPin("");
          if (typeof window !== "undefined") {
            window.history.replaceState(null, "", "/admin/reset-pin");
          }
          return;
        }

        setError(message);
        setIsSubmitting(false);
        return;
      }

      // ล้างโทเค็นออกจากแถบที่อยู่ทันทีหลังตั้ง PIN สำเร็จ เพื่อไม่ให้ค้างในประวัติเบราว์เซอร์
      if (typeof window !== "undefined") {
        window.history.replaceState(null, "", "/admin/reset-pin");
      }
      setPin("");
      setConfirmPin("");
      setStatus("success");
    } catch {
      setError("เชื่อมต่อระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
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
            <p className="text-xs font-medium text-primary">กร เหรียญทองคำ · ความเป็นส่วนตัวของผู้ดูแล</p>
            <h1 className="mt-2 font-headline-lg text-headline-lg text-on-surface">
              {status === "success" ? "ตั้งรหัส PIN ใหม่แล้ว" : "ตั้งรหัส PIN ผู้ดูแลใหม่"}
            </h1>
            {status === "valid" ? (
              <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
                กรอกรหัส PIN ส่วนตัวของท่านด้วยตนเอง รหัสจะถูกเข้ารหัสแบบทางเดียว ไม่มีใครสามารถเปิดดูได้
              </p>
            ) : null}
          </div>

          {status === "valid" ? (
            <form className="space-y-5" onSubmit={handleSubmit}>
              {formattedExpiry ? (
                <p className="flex items-center justify-center gap-2 border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-center text-xs text-on-surface-variant">
                  <Icon name="key" size={14} className="shrink-0 text-primary" />
                  <span>ลิงก์ใช้ได้ครั้งเดียว · หมดอายุ {formattedExpiry} น.</span>
                </p>
              ) : null}

              <div>
                <label className="mb-2 block text-xs font-medium text-on-surface-variant" htmlFor="new-pin">
                  รหัส PIN ใหม่ (ตัวเลข {ADMIN_PIN_MIN_LENGTH}–{ADMIN_PIN_MAX_LENGTH} หลัก)
                </label>
                <input
                  autoComplete="new-password"
                  autoFocus
                  className="pin-box-input w-full text-center text-xl tracking-[0.4em] text-on-surface transition-colors"
                  id="new-pin"
                  inputMode="numeric"
                  maxLength={ADMIN_PIN_MAX_LENGTH}
                  name="newPin"
                  onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
                  pattern="[0-9]*"
                  placeholder="••••••"
                  required
                  type={showPin ? "text" : "password"}
                  value={pin}
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-medium text-on-surface-variant" htmlFor="confirm-pin">
                  ยืนยันรหัส PIN ใหม่
                </label>
                <input
                  autoComplete="new-password"
                  className="pin-box-input w-full text-center text-xl tracking-[0.4em] text-on-surface transition-colors"
                  id="confirm-pin"
                  inputMode="numeric"
                  maxLength={ADMIN_PIN_MAX_LENGTH}
                  name="confirmPin"
                  onChange={(event) => setConfirmPin(event.target.value.replace(/\D/g, ""))}
                  pattern="[0-9]*"
                  placeholder="••••••"
                  required
                  type={showPin ? "text" : "password"}
                  value={confirmPin}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  aria-pressed={showPin}
                  className="inline-flex min-h-10 items-center gap-2 text-xs font-medium text-on-surface-variant transition-colors hover:text-primary"
                  onClick={() => setShowPin((current) => !current)}
                  type="button"
                >
                  <Icon name={showPin ? "eye-off" : "eye"} size={15} />
                  {showPin ? "ซ่อนตัวเลข" : "แสดงตัวเลขที่กรอก"}
                </button>
                <span className="text-xs text-ink-faint tabular-nums">
                  {pin.length}/{ADMIN_PIN_MIN_LENGTH}–{ADMIN_PIN_MAX_LENGTH} หลัก
                </span>
              </div>

              <p className="border-l-2 border-primary/70 bg-surface-container-low px-4 py-3 text-xs leading-relaxed text-on-surface-variant">
                หลีกเลี่ยงตัวเลขซ้ำหรือเรียงกัน (เช่น 111111 หรือ 123456) เมื่อบันทึกแล้วระบบจะออกจากระบบทุกอุปกรณ์ที่เคยล็อกอินไว้ทันที
              </p>

              {error ? (
                <p className="border-l-2 border-error bg-error-container px-4 py-3 text-center text-sm text-on-error-container" role="alert">
                  {error}
                </p>
              ) : null}

              <button
                className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
                disabled={isSubmitting || pin.length < ADMIN_PIN_MIN_LENGTH || confirmPin.length < ADMIN_PIN_MIN_LENGTH}
                type="submit"
              >
                {isSubmitting ? "กำลังบันทึกรหัส PIN..." : "บันทึกรหัส PIN ใหม่"}
                <Icon name="arrow-right" size={16} />
              </button>
            </form>
          ) : null}

          {status === "success" ? (
            <div className="space-y-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-tertiary/40 bg-tertiary-container text-tertiary">
                <Icon name="shield-check" size={24} />
              </div>
              <p className="text-sm leading-relaxed text-on-surface-variant">
                บันทึกรหัส PIN ส่วนตัวของท่านเรียบร้อยแล้ว รหัสถูกจัดเก็บแบบเข้ารหัสทางเดียว และระบบได้ออกจากระบบทุกอุปกรณ์เดิมโดยอัตโนมัติ
              </p>
              <Link className="btn-primary w-full" href="/admin">
                เข้าสู่พื้นที่จัดการร้านด้วย PIN ใหม่
                <Icon name="arrow-right" size={16} />
              </Link>
            </div>
          ) : null}

          {status !== "valid" && status !== "success" ? (
            <div className="space-y-6 text-center">
              <div className="border-l-2 border-error bg-error-container px-4 py-4 text-left text-sm leading-relaxed text-on-error-container" role="alert">
                {status === "used" ? (
                  <>
                    <p className="font-semibold">ลิงก์นี้ถูกใช้งานไปแล้ว</p>
                    <p className="mt-1 text-xs opacity-90">
                      เพื่อความปลอดภัย ลิงก์ตั้งรหัส PIN ใช้ได้เพียงครั้งเดียว หากต้องการเปลี่ยน PIN อีกครั้ง กรุณาขอลิงก์ใหม่จากทีมงาน
                    </p>
                  </>
                ) : null}
                {status === "expired" ? (
                  <>
                    <p className="font-semibold">ลิงก์นี้หมดอายุแล้ว</p>
                    <p className="mt-1 text-xs opacity-90">
                      ลิงก์รีเซ็ต PIN มีอายุจำกัด กรุณาขอให้ทีมดูแลเว็บไซต์สร้างลิงก์ใหม่ให้ท่าน
                    </p>
                  </>
                ) : null}
                {status === "invalid" ? (
                  <>
                    <p className="font-semibold">ลิงก์รีเซ็ต PIN ไม่ถูกต้อง</p>
                    <p className="mt-1 text-xs opacity-90">
                      กรุณาตรวจสอบว่าเปิดลิงก์ครบถ้วนทั้งบรรทัด หรือขอลิงก์รีเซ็ต PIN ใหม่จากทีมดูแลเว็บไซต์
                    </p>
                  </>
                ) : null}
                {status === "unconfigured" || status === "unavailable" ? (
                  <>
                    <p className="font-semibold">ระบบตั้งรหัส PIN ยังไม่พร้อมใช้งาน</p>
                    <p className="mt-1 text-xs opacity-90">
                      กรุณาตรวจสอบการตั้งค่าฐานข้อมูลและรหัสลับเซสชัน หรือลองเปิดลิงก์ใหม่อีกครั้งในภายหลัง
                    </p>
                  </>
                ) : null}
              </div>

              <Link className="btn-ghost w-full" href="/admin">
                ไปหน้าเข้าสู่ระบบจัดการร้าน
              </Link>
            </div>
          ) : null}

          <Link
            className="mt-6 inline-flex min-h-11 w-full items-center justify-center text-xs font-medium text-on-surface-variant transition-colors hover:text-primary"
            href="/"
          >
            ← กลับหน้าร้าน
          </Link>
        </section>
      </div>
    </main>
  );
}
