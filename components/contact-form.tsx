"use client";

import { FormEvent, useState } from "react";
import { FacebookHint, prepareInquiry, useFacebookInquiry } from "./facebook-inquiry";
import { FIELD_LIMITS } from "../lib/inquiry-limits";
import { Icon } from "./icons";
import { shopContact } from "./site-data";

export function ContactForm() {
  const [inquiryType, setInquiryType] = useState("");
  const facebook = useFacebookInquiry();
  const [length, setLength] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<{ message: string; showFallbackContact: boolean } | null>(null);
  const [isSending, setIsSending] = useState(false);

  const viaFacebook = inquiryType === "buy" || inquiryType === "appraisal";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const message = String(formData.get("message") ?? "").trim();

    if (!name || !email || !inquiryType || !message) {
      setSubmitted(false);
      setError({ message: "กรุณากรอกข้อมูลให้ครบทุกช่องก่อนส่งข้อความ", showFallbackContact: false });
      return;
    }

    const draft = viaFacebook ? prepareInquiry(formData, inquiryType === "buy") : null;
    facebook.clear();
    setError(null);
    setSubmitted(false);
    setIsSending(true);

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "contact", topic: inquiryType, name, email, message }),
      });
      const result: unknown = await response.json().catch(() => null);

      if (draft && response.status >= 500) return facebook.openChat(draft.text, await draft.copied, false);
      if (!response.ok) {
        const apiMessage = typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
          ? result.error
          : "ส่งข้อความไม่สำเร็จ";
        setError({ message: apiMessage, showFallbackContact: response.status >= 500 });
        return;
      }

      if (draft) facebook.openChat(draft.text, await draft.copied);
      else setSubmitted(true);
      form.reset();
      setLength(0);
      setInquiryType("");
    } catch {
      if (draft) return facebook.openChat(draft.text, await draft.copied, false);
      setError({ message: "เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ", showFallbackContact: true });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <section className="lg:col-span-7 border border-outline-variant bg-surface-container-lowest p-6 md:p-10">
      <p className="text-xs font-medium text-primary">ฝากข้อความถึงหน้าร้าน</p>
      <h2 className="mt-1 border-b border-outline-variant pb-4 font-headline-lg text-headline-lg text-on-surface">
        ส่งข้อความหาทีมงาน
      </h2>

      {facebook.panel ? (
        <div className="mt-7">
          {facebook.panel}
          <button type="button" className="btn-ghost mt-4" onClick={facebook.clear}>เขียนข้อความใหม่</button>
        </div>
      ) : (
        <form className="mt-7" onSubmit={handleSubmit}>
          <fieldset disabled={isSending} className="min-w-0 space-y-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-on-surface-variant" htmlFor="contact-name">ชื่อผู้ติดต่อ</label>
                <input
                  required
                  className="input-minimal mt-1 w-full font-body-md text-body-md text-on-surface placeholder:text-ink-faint focus:ring-0"
                  id="contact-name"
                  maxLength={FIELD_LIMITS.name} name="name"
                  placeholder="เช่น คุณกมล"
                  type="text"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-on-surface-variant" htmlFor="contact-email">อีเมล</label>
                <input
                  required
                  className="input-minimal mt-1 w-full font-body-md text-body-md text-on-surface placeholder:text-ink-faint focus:ring-0"
                  id="contact-email"
                  maxLength={FIELD_LIMITS.email} name="email"
                  placeholder="เช่น hello@example.com"
                  type="email"
                />
              </div>
            </div>

            <div className="relative">
              <label className="block text-xs font-medium text-on-surface-variant" htmlFor="inquiry-type">หัวข้อที่ต้องการติดต่อ</label>
              <select
                required
                className={`input-minimal mt-1 w-full appearance-none bg-transparent pr-8 font-body-md text-body-md focus:ring-0 ${
                  inquiryType ? "text-on-surface" : "text-ink-faint"
                }`}
                id="inquiry-type"
                name="inquiry"
                value={inquiryType}
                onChange={(event) => setInquiryType(event.target.value)}
              >
                <option disabled value="">เลือกหัวข้อ</option>
                <option value="buy">สอบถามการซื้อ</option>
                <option value="sell">ต้องการขาย/ฝากขาย</option>
                <option value="appraisal">ขอประเมินราคา</option>
                <option value="visit">นัดหมายเข้าชมร้าน</option>
                <option value="general">สอบถามทั่วไป</option>
              </select>
              <div className="pointer-events-none absolute bottom-3 right-0 text-ink-faint">
                <Icon name="chevron-down" size={16} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-on-surface-variant" htmlFor="contact-message">รายละเอียด</label>
              <textarea onChange={(event) => setLength(event.target.value.length)}
                required
                className="input-minimal mt-1 w-full resize-none font-body-md text-body-md text-on-surface placeholder:text-ink-faint focus:ring-0"
                id="contact-message"
                maxLength={FIELD_LIMITS.message} name="message"
                placeholder="ระบุรุ่น สภาพ หรือวันที่ต้องการนัดเข้าชมร้าน"
                rows={4}
              />
              <p className="text-right text-xs text-on-surface-variant">{length} / {FIELD_LIMITS.message} ตัวอักษร</p>
            </div>

            {error ? (
              <div className="border-l-2 border-error bg-error-container px-4 py-3 font-body-md text-sm text-on-error-container" role="alert">
                <p>{error.message}</p>
                {error.showFallbackContact ? (
                  <p className="mt-2 text-xs text-on-surface-variant">
                    ติดต่อร้านโดยตรงได้ที่{" "}
                    <a className="font-medium text-primary underline" href={shopContact.phoneHref}>{shopContact.phone}</a>
                    {" "}หรือ{" "}
                    <a className="font-medium text-primary underline" href={shopContact.emailHref}>{shopContact.email}</a>
                  </p>
                ) : null}
              </div>
            ) : null}

            {submitted ? (
              <p className="flex items-center gap-2 border-l-2 border-tertiary bg-tertiary-container px-4 py-3 font-body-md text-sm text-on-tertiary-container" role="status">
                <Icon name="check" size={18} /> ส่งข้อความเรียบร้อยแล้ว ทีมงานจะติดต่อกลับโดยเร็วที่สุด
              </p>
            ) : null}

            {viaFacebook && <FacebookHint />}
            <button
              className="btn-primary w-full md:w-auto disabled:cursor-wait disabled:opacity-60"
              disabled={isSending}
              type="submit"
            >
              {isSending ? "กำลังส่ง..." : viaFacebook ? "ส่งข้อมูลและเปิด Messenger" : "ส่งข้อความ"} <Icon name="send" size={16} />
            </button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
