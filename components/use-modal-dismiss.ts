"use client";

import { useEffect } from "react";

// ใช้ตัวนับกลางเพื่อกันบัคกรณีเปิด modal ซ้อนกันแล้วปิดไม่ตามลำดับ จน body.style.overflow ค้างเป็น hidden
let activeModalLocks = 0;
let savedOverflow = "";
let savedPaddingRight = "";

function lockBodyScroll() {
  const { body } = document;

  if (activeModalLocks === 0) {
    savedOverflow = body.style.overflow;
    savedPaddingRight = body.style.paddingRight;
    // ชดเชยความกว้างของ scrollbar ที่หายไป เพื่อไม่ให้เนื้อหากระตุกตอนเปิด modal
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }
  }

  activeModalLocks += 1;
}

function unlockBodyScroll() {
  activeModalLocks = Math.max(0, activeModalLocks - 1);

  if (activeModalLocks === 0) {
    const { body } = document;
    body.style.overflow = savedOverflow;
    body.style.paddingRight = savedPaddingRight;
  }
}

/**
 * พฤติกรรมพื้นฐานที่ทุก modal ควรมี: กด Escape เพื่อปิด และล็อกไม่ให้พื้นหลังเลื่อน
 * ระหว่างที่เปิดอยู่ (สำคัญมากบนมือถือ เพราะพื้นหลังจะเลื่อนหนีใต้ modal)
 */
export function useModalDismiss(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) {
      return;
    }

    const previous = document.activeElement;
    const dialog = document.querySelector<HTMLElement>('[role="dialog"][aria-modal="true"]');
    if (!dialog) return;
    const controls = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'a[href],button:enabled,input:enabled,textarea:enabled,select:enabled,[tabindex="0"]',
    )).filter(element => element.getClientRects().length > 0);
    const focusFirst = () => (dialog.querySelector<HTMLElement>("input[type=search]") ?? controls()[0])?.focus();
    focusFirst();
    const observer = new MutationObserver(() => {
      if (!dialog.contains(document.activeElement)) focusFirst();
    });
    observer.observe(dialog, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "Tab") {
        const elements = controls();
        const first = elements[0];
        const last = elements.at(-1);
        if (!dialog.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
      }
    };

    lockBodyScroll();
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      observer.disconnect();
      unlockBodyScroll();
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [open, onClose]);
}
