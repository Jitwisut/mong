"use client";

import { useCallback, useState } from "react";
import { facebookId, facebookUrl } from "./site-data";

const messengerUrl = "https://m.me/" + facebookId;

export function prepareInquiry(data: FormData, purchase: boolean, product?: { name: string; price: string; slug?: string }) {
  const field = (key: string) => String(data.get(key) ?? "").trim();
  const phone = field("phone");
  const email = field("email");
  const text = [
    purchase ? "สวัสดี สนใจสั่งซื้อสินค้า ขอสอบถามราคาและสินค้าคงเหลือ" : "สวัสดี ต้องการขอประเมินราคาสินค้า",
    product && "สินค้า: " + product.name,
    product && "ราคาบนเว็บไซต์: " + product.price,
    product && window.location.origin + (product.slug ? "/products/" + encodeURIComponent(product.slug) : window.location.pathname),
    field("message"),
    "ชื่อ: " + field("name"),
    phone && "โทร: " + phone,
    email && "อีเมล: " + email,
  ].filter(Boolean).join("\n");

  // Start copying during the click, while Safari still grants clipboard access.
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return { text, copied: copy() };
}

export function useFacebookInquiry() {
  const [draft, setDraft] = useState<{ text: string; copied: boolean; saved: boolean } | null>(null);

  function openChat(text: string, copied: boolean, saved = true) {
    setDraft({ text, copied, saved });
    if (copied) {
      const tab = window.open("about:blank", "_blank");
      if (tab) {
        tab.opener = null;
        tab.location.replace(messengerUrl);
      } else {
        window.location.assign(messengerUrl);
      }
    }
  }

  const panel = draft && (
    <div className="space-y-3 text-sm" role="status">
      <p>{draft.saved ? "ร้านได้รับข้อมูลทางเว็บไซต์แล้ว" : "เว็บยืนยันการบันทึกไม่ได้ กรุณาส่งข้อความใน Messenger"}</p>
      <p>{draft.copied ? "คัดลอกข้อความแล้ว วางในแชตแล้วกดส่ง" : "กรุณาคัดลอกข้อความด้านล่าง แล้วเปิดแชตเพื่อวางและกดส่ง"}</p>
      <textarea readOnly aria-label="ข้อความสำหรับ Messenger" onFocus={event => event.target.select()}
        className="w-full border border-outline-variant p-3" rows={6} value={draft.text} />
      <a className="btn-primary w-full" href={messengerUrl} target="_blank" rel="noopener noreferrer">เปิดแชต Messenger</a>
      <a className="block text-center underline" href={facebookUrl} target="_blank" rel="noopener noreferrer">เปิดหน้า Facebook ของร้าน</a>
    </div>
  );
  const clear = useCallback(() => setDraft(null), []);
  return { openChat, panel, clear };
}

export function FacebookHint() {
  return <p className="text-sm text-on-surface-variant">เมื่อส่งข้อมูลให้ร้าน เว็บจะคัดลอกข้อความพร้อมข้อมูลติดต่อและเปิด Messenger ให้วางข้อความแล้วกดส่งในแชต</p>;
}
