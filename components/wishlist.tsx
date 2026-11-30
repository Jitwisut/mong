"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Icon } from "./icons";

export interface WishlistItem {
  id: string;
  name: string;
  price: string;
  image: string;
  slug?: string;
}

interface WishlistContextValue {
  items: WishlistItem[];
  isSaved: (id: string) => boolean;
  toggleItem: (item: WishlistItem) => void;
  removeItem: (id: string) => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);
const storageKey = "korn-coins-wishlist";

function isSafeWishlistImage(src: string) {
  return (
    (src.startsWith("/images/") || src.startsWith("/api/images/")) &&
    !src.includes("..") &&
    !/[\s\\]/.test(src)
  );
}

function isWishlistItem(value: unknown): value is WishlistItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const item = value as Record<string, unknown>;
  return typeof item.id === "string"
    && item.id.length > 0
    && typeof item.name === "string"
    && typeof item.price === "string"
    && typeof item.image === "string"
    && isSafeWishlistImage(item.image)
    && (item.slug === undefined || typeof item.slug === "string");
}

// localStorage ใช้ไม่ได้ในโหมดส่วนตัวหรือเมื่อเบราว์เซอร์บล็อกการเก็บข้อมูล และค่าที่เก็บไว้
// อาจเสียหายได้ ทุกการอ่าน–เขียนจึงต้องกันพลาดไว้ ไม่เช่นนั้นทั้งเว็บจะพังทั้งหน้า
function readStoredItems(): WishlistItem[] {
  let raw: string | null = null;

  try {
    raw = window.localStorage.getItem(storageKey);
  } catch {
    return [];
  }

  if (!raw) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      throw new Error("รูปแบบข้อมูลรายการโปรดไม่ถูกต้อง");
    }

    return parsed.filter(isWishlistItem);
  } catch {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      /* ไม่มีอะไรให้ทำต่อถ้าลบไม่ได้ */
    }

    return [];
  }
}

function writeStoredItems(items: WishlistItem[]) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(items));
  } catch {
    /* เต็มโควตาหรือถูกบล็อก — รายการโปรดยังใช้ได้ในหน้านี้ */
  }
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<WishlistItem[]>([]);
  // ต้องเป็น state ไม่ใช่ ref: ถ้าใช้ ref ค่าจะเป็น true ตั้งแต่ effect รอบแรก
  // ทำให้ effect ที่เขียนลง storage เขียนอาเรย์ว่างทับของเดิมก่อนที่ค่าที่โหลดมาจะ render
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setItems(readStoredItems());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }

    writeStoredItems(items);
  }, [hydrated, items]);

  const value = useMemo<WishlistContextValue>(() => ({
    items,
    isSaved: (id) => items.some((item) => item.id === id),
    toggleItem: (item) => {
      setItems((currentItems) => currentItems.some((currentItem) => currentItem.id === item.id)
        ? currentItems.filter((currentItem) => currentItem.id !== item.id)
        : [...currentItems, item]);
    },
    removeItem: (id) => {
      setItems((currentItems) => currentItems.filter((currentItem) => currentItem.id !== id));
    },
  }), [items]);

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);

  if (!context) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }

  return context;
}

export function WishlistToggle({
  item,
  className = "",
  ariaLabel,
  showLabel = true,
}: {
  item: WishlistItem;
  className?: string;
  ariaLabel?: string;
  showLabel?: boolean;
}) {
  const { isSaved, toggleItem } = useWishlist();
  const saved = isSaved(item.id);

  return (
    <button aria-label={ariaLabel ?? `${saved ? "นำออกจาก" : "เพิ่มใน"}รายการโปรด: ${item.name}`} aria-pressed={saved} className={`${className} ${saved ? "text-primary" : ""}`} onClick={() => toggleItem(item)} type="button">
      <Icon name="heart" className={saved ? "fill-primary" : ""} />
      {showLabel ? <span>{saved ? "บันทึกแล้ว" : "รายการโปรด"}</span> : null}
    </button>
  );
}

export function WishlistPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, removeItem } = useWishlist();

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[65] bg-black/50" onClick={onClose}>
      <div
        aria-label="รายการโปรด"
        aria-modal="true"
        className="fixed right-4 top-20 flex max-h-[calc(100vh-6rem)] w-[min(360px,calc(100vw-2rem))] flex-col border border-outline-variant bg-surface-container-lowest shadow-2xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-outline-variant p-4">
          <div>
            <h2 className="font-headline-md text-headline-md text-on-surface">รายการโปรด</h2>
            <p className="mt-1 font-label-caps text-label-caps text-on-surface-variant">{items.length} รายการ</p>
          </div>
          <button
            aria-label="ปิดรายการโปรด"
            className="-mr-2 flex h-11 w-11 items-center justify-center text-on-surface-variant transition-colors hover:text-primary"
            onClick={onClose}
            type="button"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="py-5 text-center">
              <Icon name="heart" className="mx-auto text-primary" size={30} />
              <p className="mt-3 font-body-md text-on-surface">ยังไม่มีรายการโปรด</p>
              <p className="mt-1 font-body-md text-sm text-on-surface-variant">กดหัวใจเพื่อเก็บรายการที่สนใจไว้ดูภายหลัง</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-2 p-2 transition-colors hover:bg-surface-container-low">
                  <Link
                    className="flex min-w-0 flex-1 items-center gap-3"
                    href={item.slug ? `/products/${item.slug}` : "/products"}
                    onClick={onClose}
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden bg-surface-container-low">
                      <Image fill className="object-cover" sizes="56px" src={item.image} alt={item.name} />
                    </div>
                    <span className="min-w-0">
                      <span className="block truncate font-body-md font-semibold text-on-surface">{item.name}</span>
                      <span className="mt-1 block font-body-md text-sm text-primary">{item.price}</span>
                    </span>
                  </Link>
                  <button
                    aria-label={`นำ ${item.name} ออกจากรายการโปรด`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center text-on-surface-variant transition-colors hover:text-error"
                    onClick={() => removeItem(item.id)}
                    type="button"
                  >
                    <Icon name="close" size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-outline-variant p-4">
          <Link
            className="inline-flex min-h-11 w-full items-center justify-center border border-outline px-4 py-3 font-label-caps text-label-caps text-on-surface transition-colors hover:bg-surface-container"
            href="/products"
            onClick={onClose}
          >
            ดูสินค้าทั้งหมด
          </Link>
        </div>
      </div>
    </div>
  );
}
