"use client";

import Image from "next/image";
import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Icon } from "./icons";
import { shopContact } from "./site-data";
import { useModalDismiss } from "./use-modal-dismiss";
import { WishlistPanel, useWishlist } from "./wishlist";

export type ActiveNav = "home" | "gold" | "coins" | "amulets" | "jewelry" | "watches" | "services" | null;
export type PublicNavVariant = "home" | "product" | "contact";

interface PublicNavProps {
  active?: ActiveNav;
  mobileMenu?: boolean;
  variant?: PublicNavVariant;
}

const navItems = [
  { label: "หน้าแรก", href: "/", key: "home" },
  { label: "ทองคำ", href: "/products?category=gold", key: "gold" },
  { label: "เหรียญ,ธนบัตร", href: "/products?category=coins", key: "coins" },
  { label: "พระเครื่อง", href: "/products?category=amulets", key: "amulets" },
  { label: "เครื่องประดับ", href: "/products?category=jewelry", key: "jewelry" },
  { label: "นาฬิกา", href: "/products?category=watches", key: "watches" },
  { label: "หน้าร้านและติดต่อ", href: "/contact", key: "services" },
] as const;

const baseSearchItems = [
  { label: "ทองคำ", description: "ทองคำแท่งและทองรูปพรรณ สอบถามราคาวันนี้ได้โดยตรง", href: "/products?category=gold" },
  { label: "เหรียญ,ธนบัตร", description: "เหรียญไทย เหรียญกษาปณ์ ธนบัตร และเหรียญที่ระลึก", href: "/products?category=coins" },
  { label: "พระเครื่อง", description: "พระพิมพ์ไทยและวัตถุมงคลคัดสรร", href: "/products?category=amulets" },
  { label: "เครื่องประดับ", description: "เครื่องประดับโบราณ เพชร อัญมณี และของสะสม", href: "/products?category=jewelry" },
  { label: "นาฬิกา", description: "นาฬิกาหรูคัดสรร พร้อมภาพสินค้าจริงและชุดกล่อง–ใบรับประกัน", href: "/products?category=watches" },
  { label: "นัดหมายและติดต่อร้าน", description: "พันธุ์ทิพย์ งามวงศ์วาน ชั้น 7 · ประเมิน ตรวจสอบ และรับซื้อ–ขาย", href: "/contact" },
];

export function PublicNav({ active = null, mobileMenu = true }: PublicNavProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { items } = useWishlist();

  const [results, setResults] = useState<typeof baseSearchItems>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("ready");
  const term = query.trim();
  const resultsUrl = "/products?q=" + encodeURIComponent(term);

  useEffect(() => {
    setResults([]);
    if (!searchOpen || !term) {
      setStatus("ready");
      return;
    }
    setStatus("loading");
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/search?q=" + encodeURIComponent(term), { signal: controller.signal });
        if (!response.ok) throw new Error();
        const items = await response.json();
        if (!controller.signal.aborted) {
          setResults(items);
          setStatus("ready");
        }
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, searchOpen]);

  const visibleSearchItems = [
    ...baseSearchItems.filter(item => (item.label + " " + item.description).toLowerCase().includes(term.toLowerCase())),
    ...results,
  ];

  const closeMobileMenu = () => setMenuOpen(false);
  const closeSearch = useCallback(() => {
    setSearchOpen(false);
    setQuery("");
  }, []);
  const closeWishlist = useCallback(() => setWishlistOpen(false), []);

  const openSearch = () => {
    setMenuOpen(false);
    setWishlistOpen(false);
    setSearchOpen(true);
  };

  const toggleWishlist = () => {
    setMenuOpen(false);
    setSearchOpen(false);
    setQuery("");
    setWishlistOpen((open) => !open);
  };

  const toggleMobileMenu = () => {
    setSearchOpen(false);
    setWishlistOpen(false);
    setMenuOpen((open) => !open);
  };

  useModalDismiss(searchOpen, closeSearch);
  useModalDismiss(wishlistOpen, closeWishlist);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!term) return;
    closeSearch();
    router.push(resultsUrl);
  };

  const renderLinks = (placement: "desktop" | "mobile") =>
    navItems.map((item) => (
      <Link
        key={item.key}
        aria-current={active === item.key ? "page" : undefined}
        className={`group font-body-md text-[14px] transition-opacity active:opacity-60 ${
          placement === "mobile" ? "flex min-h-11 items-center" : "relative inline-flex items-center py-1"
        }`}
        href={item.href}
        onClick={closeMobileMenu}
      >
        <NavLinkLabel isActive={active === item.key} label={item.label} placement={placement} />
      </Link>
    ));

  return (
    <>
      <div className="hidden border-b border-outline-variant bg-surface-container-low md:block">
        <div className="mx-auto flex max-w-container items-center justify-between px-gutter py-2 text-xs text-on-surface-variant">
          <p className="flex items-center gap-2">
            <span className="font-medium text-on-surface">กร เหรียญทองคำ</span>
            <span aria-hidden="true" className="text-outline">·</span>
            <span>{shopContact.addressPlace} {shopContact.addressFloor}</span>
          </p>
          <div className="flex items-center gap-4 tabular-nums">
            <span>เปิดรับชมและตรวจองค์จริงทุกวัน</span>
            <span aria-hidden="true" className="text-outline">·</span>
            <a className="font-medium text-on-surface transition-colors hover:text-primary" href={shopContact.phoneHref}>
              โทร {shopContact.phone}
            </a>
          </div>
        </div>
      </div>

      <nav className="sticky top-0 z-50 w-full border-b border-outline-variant bg-surface/95 nav-gpu">
        <div className="mx-auto flex w-full max-w-container items-center justify-between gap-1 px-2 py-3.5 min-[400px]:gap-4 min-[400px]:px-gutter">
          <Link href="/" className="group flex items-center gap-1 min-[400px]:gap-3 shrink-0" onClick={closeMobileMenu}>
            <span className="relative h-9 w-9 overflow-hidden rounded-full border border-outline-variant bg-surface-dim shrink-0">
              <Image fill sizes="36px" className="object-cover" src="/images/brand-logo.jpg" alt="ตรา KORN & COINS" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-latin-serif text-[16px] min-[360px]:text-[20px] min-[400px]:text-[21px] font-semibold tracking-[0.04em] text-on-surface transition-colors group-hover:text-primary sm:text-[23px]">
                KORN &amp; COINS
              </span>
              <span className="mt-0.5 hidden text-[11px] text-ink-faint sm:block">กร เหรียญทองคำ</span>
            </span>
          </Link>

          <div className="hidden items-center gap-6 lg:flex">{renderLinks("desktop")}</div>

          <div className="flex items-center gap-1">
            <button
              aria-label="ค้นหา"
              className="flex h-10 w-10 items-center justify-center text-on-surface transition-colors hover:text-primary active:scale-95 md:h-11 md:w-11"
              onClick={openSearch}
              type="button"
            >
              <Icon name="search" size={19} />
            </button>
            <button
              aria-label={`รายการโปรด${items.length > 0 ? ` (${items.length} รายการ)` : ""}`}
              aria-expanded={wishlistOpen}
              className="relative flex h-10 w-10 items-center justify-center text-on-surface transition-colors hover:text-primary active:scale-95 md:h-11 md:w-11"
              onClick={toggleWishlist}
              type="button"
            >
              <Icon name="heart" size={19} />
              {items.length > 0 ? (
                <span className="tabular-nums absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium leading-none text-on-primary">
                  {items.length}
                </span>
              ) : null}
            </button>
            <Link
              aria-label="ติดต่อเรา"
              className="hidden h-11 w-11 items-center justify-center text-on-surface transition-colors hover:text-primary active:scale-95 lg:flex"
              href="/contact"
            >
              <Icon name="map-pin" size={19} />
            </Link>
            {mobileMenu ? (
              <button
                aria-expanded={menuOpen}
                aria-label={menuOpen ? "ปิดเมนู" : "เปิดเมนู"}
                className="flex h-10 w-10 items-center justify-center text-on-surface transition-colors hover:text-primary lg:hidden"
                onClick={toggleMobileMenu}
                type="button"
              >
                <Icon name={menuOpen ? "close" : "menu"} size={20} />
              </button>
            ) : null}
          </div>
        </div>

        {mobileMenu && menuOpen ? (
          <div className="border-t border-outline-variant bg-surface-container-lowest px-gutter py-4 lg:hidden">
            <div className="flex flex-col divide-y divide-outline-variant/60">{renderLinks("mobile")}</div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-4 text-xs text-on-surface-variant">
              <span>{shopContact.addressPlace} {shopContact.addressFloor}</span>
              <a className="font-medium text-primary tabular-nums" href={shopContact.phoneHref}>{shopContact.phone}</a>
            </div>
          </div>
        ) : null}
      </nav>

      {searchOpen ? (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-surface-dim/55 p-4 md:p-10" onClick={closeSearch}>
          <section
            aria-label="ค้นหาของสะสม"
            aria-modal="true"
            className="mx-auto flex max-h-[calc(100vh-2rem)] max-w-2xl flex-col border border-outline-variant bg-surface-container-lowest md:max-h-[calc(100vh-5rem)]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-outline-variant px-6 py-4">
              <div>
                <p className="text-xs text-ink-faint">ดัชนีแคตตาล็อก</p>
                <h2 className="font-headline-md text-headline-md text-on-surface">ค้นหาของสะสม</h2>
              </div>
              <button
                aria-label="ปิดหน้าค้นหา"
                className="-mr-2 flex h-11 w-11 items-center justify-center text-on-surface-variant transition-colors hover:text-primary"
                onClick={closeSearch}
                type="button"
              >
                <Icon name="close" />
              </button>
            </div>
            <form className="shrink-0 px-6 pt-5 pb-3" onSubmit={handleSearchSubmit}>
              <div className="flex items-center gap-3 border-b border-outline pb-2.5 focus-within:border-primary">
                <Icon name="search" className="text-on-surface-variant shrink-0" size={18} />
                <input
                  aria-label="ค้นหาสินค้า"
                  className="w-full border-0 bg-transparent text-body-lg text-on-surface placeholder:text-ink-faint focus:ring-0"
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="พิมพ์ชื่อรุ่น เช่น เหรียญทอง พระสมเด็จ Patek หรือบริการ"
                  maxLength={120} type="search"
                  value={query}
                />
              </div>
            </form>
            <div className="flex-1 divide-y divide-outline-variant/70 overflow-y-auto px-6 pb-5">
              {visibleSearchItems.length > 0 ? visibleSearchItems.map((item) => (
                <Link
                  key={`${item.href}-${item.label}`}
                  className="group flex items-center justify-between gap-4 py-3.5 transition-colors hover:text-primary"
                  href={item.href}
                  onClick={closeSearch}
                >
                  <span className="min-w-0">
                    <span className="block font-headline-md text-[16px] font-medium text-on-surface transition-colors group-hover:text-primary">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-on-surface-variant">{item.description}</span>
                  </span>
                  <Icon name="chevron-right" className="shrink-0 text-outline transition-transform group-hover:translate-x-0.5 group-hover:text-primary" size={18} />
                </Link>
              )) : null}
              <p role="status" className="py-3 text-sm">
                {status === "loading" ? "กำลังค้นหา…" : status === "error" ? "โหลดสินค้าไม่ได้ กรุณาลองอีกครั้ง" :
                  !visibleSearchItems.length ? "ไม่พบรายการที่ตรงกับคำค้นหา" : ""}
              </p>
              {term && <Link className="block py-4 text-primary underline" href={resultsUrl} onClick={closeSearch}>ดูผลค้นหาสินค้าทั้งหมด</Link>}
            </div>
          </section>
        </div>
      ) : null}

      <WishlistPanel open={wishlistOpen} onClose={closeWishlist} />
    </>
  );
}

function NavLinkLabel({
  label,
  isActive,
  placement,
}: {
  label: string;
  isActive: boolean;
  placement: "desktop" | "mobile";
}) {
  const { pending } = useLinkStatus();
  const highlighted = isActive || pending;

  if (placement === "mobile") {
    return (
      <span
        className={`flex w-full items-center gap-2 border-l-2 pl-3 transition-colors ${
          isActive
            ? "border-primary font-semibold text-primary"
            : pending
              ? "border-primary/60 text-primary"
              : "border-transparent text-on-surface-variant"
        }`}
      >
        {label}
        {pending ? <NavSpinner /> : null}
      </span>
    );
  }

  return (
    <span className={`relative inline-flex items-center gap-1.5 pb-1 transition-colors ${highlighted ? "font-medium text-primary" : "text-on-surface-variant group-hover:text-on-surface"}`}>
      {label}
      {pending ? <NavSpinner /> : null}
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-primary transition-transform duration-200 ${
          isActive ? "scale-x-100" : pending ? "scale-x-100 opacity-60" : "scale-x-0 group-hover:scale-x-100"
        }`}
      />
    </span>
  );
}

function NavSpinner() {
  return (
    <span
      aria-label="กำลังโหลด"
      className="inline-block h-3 w-3 shrink-0 animate-spin rounded-full border border-primary border-t-transparent"
      role="status"
    />
  );
}
