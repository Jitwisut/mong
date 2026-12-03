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
    <button
      aria-label={ariaLabel ?? `${saved ? "นำออกจาก" : "เพิ่มใน"}รายการโปรด: ${item.name}`}
      aria-pressed={saved}
      className={`${className} ${saved ? "text-primary" : ""}`}
      onClick={() => toggleItem(item)}
      type="button"
    >
      <Icon name="heart" size={17} className={saved ? "fill-primary text-primary" : ""} />
      {showLabel ? <span>{saved ? "บันทึกไว้แล้ว" : "เก็บไว้ดู"}</span> : null}
    </button>
  );
}

export function WishlistPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, removeItem } = useWishlist();

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[65] bg-surface-dim/45" onClick={onClose}>
      <div
        aria-label="รายการโปรด"
        aria-modal="true"
        className="fixed right-4 top-20 flex max-h-[calc(100vh-6rem)] w-[min(380px,calc(100vw-2rem))] flex-col border border-outline-variant bg-surface-container-lowest"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-outline-variant px-5 py-4">
          <div>
            <h2 className="font-headline-md text-headline-md text-on-surface">รายการที่เก็บไว้</h2>
            <p className="mt-0.5 text-xs text-ink-faint tabular-nums">{items.length} รายการ</p>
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

        <div className="flex-1 overflow-y-auto px-5 py-3">
          {items.length === 0 ? (
            <div className="py-8 text-center">
              <Icon name="heart" className="mx-auto text-outline" size={26} />
              <p className="mt-3 font-headline-md text-[17px] text-on-surface">ยังไม่มีรายการที่เก็บไว้</p>
              <p className="mt-1 text-sm text-on-surface-variant">กดหัวใจที่ชิ้นงานที่สนใจเพื่อเก็บไว้เปรียบเทียบภายหลัง</p>
            </div>
          ) : (
            <div className="divide-y divide-outline-variant/70">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-2 py-3">
                  <Link
                    className="group flex min-w-0 flex-1 items-center gap-3.5"
                    href={item.slug ? `/products/${item.slug}` : "/products"}
                    onClick={onClose}
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden bg-surface-container">
                      <Image fill className="object-cover" sizes="56px" src={item.image} alt={item.name} />
                    </div>
                    <span className="min-w-0">
                      <span className="block truncate font-headline-md text-[15px] font-medium text-on-surface transition-colors group-hover:text-primary">
                        {item.name}
                      </span>
                      <span className="mt-0.5 block text-sm font-medium text-primary tabular-nums">{item.price}</span>
                    </span>
                  </Link>
                  <button
                    aria-label={`นำ ${item.name} ออกจากรายการโปรด`}
                    className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-ink-faint transition-colors hover:text-error"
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

        <div className="shrink-0 border-t border-outline-variant p-5">
          <Link
            className="btn-ghost min-h-11 w-full text-center"
            href="/products"
            onClick={onClose}
          >
            ดูแคตตาล็อกทั้งหมด
          </Link>
        </div>
      </div>
    </div>
  );
}
