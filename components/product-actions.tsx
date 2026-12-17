"use client";

import { FormEvent, useCallback, useRef, useState } from "react";
import { FacebookHint, prepareInquiry, useFacebookInquiry } from "./facebook-inquiry";
import { FIELD_LIMITS } from "../lib/inquiry-limits";
import { Icon } from "./icons";
import { shopContact } from "./site-data";
import { useModalDismiss } from "./use-modal-dismiss";
import { WishlistToggle } from "./wishlist";

interface ProductActionsProps {
  product: {
    id: string;
    slug?: string;
    name: string;
    price: string;
    image: string;
  };
}

type DialogMode = "purchase" | "offer" | null;

export function ProductActions({ product }: ProductActionsProps) {
  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const facebook = useFacebookInquiry();
  const [length, setLength] = useState(0);
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);

  const requestId = useRef(0);
  const closeDialog = useCallback(() => {
    requestId.current++;
    setIsSending(false);
    setLength(0);
    setDialogMode(null);
    facebook.clear();
    setError("");
  }, [facebook.clear]);

  useModalDismiss(dialogMode !== null, closeDialog);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;
    const current = ++requestId.current;
    const form = event.currentTarget;
    const formData = new FormData(form);

    const draft = prepareInquiry(formData, dialogMode === "purchase", product);
    const openChat = async (saved: boolean) => {
      const copied = await draft.copied;
      if (current === requestId.current) facebook.openChat(draft.text, copied, saved);
    };
    setError("");
    setIsSending(true);

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: dialogMode,
          name: String(formData.get("name") ?? "").trim(),
          email: String(formData.get("email") ?? "").trim(),
          phone: String(formData.get("phone") ?? "").trim(),
          message: String(formData.get("message") ?? "").trim(),
          productId: product.id,
          productName: product.name,
          productSlug: product.slug ?? "",
        }),
      });
      const result: unknown = await response.json().catch(() => null);

      if (current !== requestId.current) return;
      if (response.status >= 500) return await openChat(false);
      if (!response.ok) {
        const apiMessage = typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
          ? result.error
          : "ส่งข้อมูลไม่สำเร็จ";
        setError(apiMessage);
        return;
      }

      await openChat(true);
    } catch {
      if (current !== requestId.current) return;
      await openChat(false);
    } finally {
      if (current === requestId.current) setIsSending(false);
    }
  };

  return (
    <>
      <div className="mt-auto flex flex-col gap-3">
        <button className="btn-primary w-full" onClick={() => setDialogMode("purchase")} type="button">
          สอบถามเพื่อสั่งซื้อ
        </button>
        <div className="grid grid-cols-2 gap-3">
          <button className="btn-ghost w-full px-4" onClick={() => setDialogMode("offer")} type="button">
            ขอประเมินราคา
          </button>
          <WishlistToggle item={product} className="btn-ghost w-full px-4" />
        </div>
      </div>

      {dialogMode ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-surface-dim/55 p-4 md:p-10" onClick={closeDialog}>
          <section
            aria-label={dialogMode === "purchase" ? "สอบถามเพื่อสั่งซื้อ" : "ขอประเมินราคา"}
            aria-modal="true"
            className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto border border-outline-variant bg-surface-container-lowest md:max-h-[calc(100vh-5rem)]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-outline-variant bg-surface-container-lowest px-6 py-4">
              <div>
                <p className="text-xs text-primary">กร เหรียญทองคำ</p>
                <h2 className="mt-0.5 font-headline-md text-headline-md text-on-surface">
                  {dialogMode === "purchase" ? "สอบถามเพื่อสั่งซื้อ" : "ขอประเมินราคา"}
                </h2>
              </div>
              <button
                aria-label="ปิดหน้าต่าง"
                className="-mr-2 flex h-11 w-11 items-center justify-center text-on-surface-variant transition-colors hover:text-primary"
                onClick={closeDialog}
                type="button"
              >
                <Icon name="close" />
              </button>
            </div>

            {facebook.panel ? (
              <div className="p-6">{facebook.panel}</div>
            ) : (
              <form className="p-6" onSubmit={handleSubmit}>
                <fieldset className="min-w-0 space-y-5" disabled={isSending}>
                  <div className="border-l-2 border-primary bg-surface-container-low px-4 py-3">
                    <p className="text-xs text-ink-faint">รายการที่สนใจ</p>
                    <p className="mt-0.5 font-headline-md text-[17px] text-on-surface">{product.name}</p>
                    <p className="mt-0.5 text-sm font-medium text-primary tabular-nums">{product.price}</p>
                  </div>
                  <label className="block">
                    <span className="text-xs font-medium text-on-surface-variant">ชื่อผู้ติดต่อ</span>
                    <input required className="input-minimal mt-1 w-full text-body-md text-on-surface focus:ring-0" maxLength={FIELD_LIMITS.name} name="name" placeholder="เช่น คุณกมล" type="text" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-on-surface-variant">เบอร์โทรศัพท์</span>
                    <input required className="input-minimal mt-1 w-full text-body-md text-on-surface focus:ring-0" maxLength={FIELD_LIMITS.phone} name="phone" placeholder="08x-xxx-xxxx" type="tel" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-on-surface-variant">อีเมล (ไม่บังคับ)</span>
                    <input className="input-minimal mt-1 w-full text-body-md text-on-surface focus:ring-0" maxLength={FIELD_LIMITS.email} name="email" placeholder="เช่น hello@example.com" type="email" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-on-surface-variant">ข้อความเพิ่มเติม</span>
                    <textarea onChange={(event) => setLength(event.target.value.length)} className="input-minimal mt-1 w-full resize-y text-body-md text-on-surface focus:ring-0" maxLength={FIELD_LIMITS.message} name="message" placeholder="ระบุรายละเอียดหรือเวลาที่สะดวกให้ติดต่อกลับ" rows={3} />
                    <span className="block text-right text-xs text-on-surface-variant">{length} / {FIELD_LIMITS.message} ตัวอักษร</span>
                  </label>
                  {error ? (
                    <div className="border-l-2 border-error bg-error-container px-4 py-3 text-sm text-on-error-container" role="alert">
                      <p>{error}</p>
                      <p className="mt-2 text-xs text-on-surface-variant">
                        ติดต่อร้านโดยตรงได้ที่{" "}
                        <a className="font-medium text-primary underline" href={shopContact.phoneHref}>{shopContact.phone}</a>
                        {" "}หรือ{" "}
                        <a className="font-medium text-primary underline" href={shopContact.emailHref}>{shopContact.email}</a>
                      </p>
                    </div>
                  ) : null}
                  <FacebookHint />
                  <button
                    className="btn-primary w-full disabled:cursor-wait disabled:opacity-60"
                    disabled={isSending}
                    type="submit"
                  >
                    {isSending ? "กำลังส่ง..." : "ส่งข้อมูลและเปิด Messenger"} <Icon name="send" size={16} />
                  </button>
                </fieldset>
              </form>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}
