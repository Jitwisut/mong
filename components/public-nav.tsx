"use client";

import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useMemo, useState } from "react";
import { catalogProducts, categoryLabels, type CatalogProduct } from "./catalog-data";
import { Icon } from "./icons";
import { useModalDismiss } from "./use-modal-dismiss";
import { WishlistPanel, useWishlist } from "./wishlist";

export type ActiveNav = "home" | "gold" | "coins" | "amulets" | "jewelry" | "watches" | "services" | null;
export type PublicNavVariant = "home" | "product" | "contact";

interface PublicNavProps {
  active?: ActiveNav;
  mobileMenu?: boolean;
  variant?: PublicNavVariant;
  searchProducts?: CatalogProduct[];
}

const navItems = [
  { label: "หน้าแรก", href: "/", key: "home" },
  { label: "ทองคำ", href: "/products?category=gold", key: "gold" },
  { label: "เหรียญ,ธนบัตร", href: "/products?category=coins", key: "coins" },
  { label: "พระเครื่อง", href: "/products?category=amulets", key: "amulets" },
  { label: "เครื่องประดับ", href: "/products?category=jewelry", key: "jewelry" },
  { label: "นาฬิกา", href: "/products?category=watches", key: "watches" },
  { label: "บริการ", href: "/contact", key: "services" },
] as const;

const baseSearchItems = [
  { label: "ทองคำ", description: "ทองคำแท่งและทองรูปพรรณ อยู่ระหว่างจัดเตรียมรายการ", href: "/products?category=gold" },
  { label: "เหรียญ,ธนบัตร", description: "เหรียญไทย เหรียญกษาปณ์ ธนบัตร และเหรียญที่ระลึก", href: "/products?category=coins" },
  { label: "พระเครื่อง", description: "พระพิมพ์ไทยและวัตถุมงคลคัดสรร", href: "/products?category=amulets" },
  { label: "เครื่องประดับ", description: "เครื่องประดับและของสะสมคัดสรร", href: "/products?category=jewelry" },
  { label: "นาฬิกา", description: "นาฬิกาหรูคัดสรร พร้อมภาพสินค้าจริง", href: "/products?category=watches" },
  { label: "บริการรับซื้อ–ขาย", description: "ประเมิน ตรวจสอบ และให้คำปรึกษา", href: "/contact" },
  { label: "ติดต่อ KORN & COINS", description: "สอบถามข้อมูลและนัดหมายเข้าชมร้าน", href: "/contact" },
];

export function PublicNav({ active = null, mobileMenu = true, variant = "home", searchProducts }: PublicNavProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { items } = useWishlist();
  const actionTextClass = variant === "home" ? "text-primary" : variant === "product" ? "text-on-surface" : "text-on-surface-variant";
  const navLinkClass = "hidden md:flex items-center gap-stack-lg";
  const searchItems = useMemo(
    () => [
      ...baseSearchItems,
      ...(searchProducts ?? catalogProducts).map((product) => ({
        label: product.name,
        description: `${categoryLabels[product.category]} · ${product.shortDescription}`,
        href: `/products/${product.slug}`,
      })),
    ],
    [searchProducts],
  );
  const filteredSearchItems = useMemo(
    () => searchItems.filter((item) => `${item.label} ${item.description}`.toLowerCase().includes(query.toLowerCase())),
    [query, searchItems],
  );
  const visibleSearchItems = filteredSearchItems.slice(0, 8);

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
    const firstMatch = visibleSearchItems[0];
    if (firstMatch) {
      closeSearch();
      router.push(firstMatch.href);
    }
  };

  const renderLinks = (placement: "desktop" | "mobile") =>
    navItems.map((item) => (
      <Link
        key={item.key}
        aria-current={active === item.key ? "page" : undefined}
        className={`group font-label-caps text-label-caps transition-opacity active:opacity-60 ${placement === "mobile" ? "flex min-h-11 items-center" : "relative inline-flex items-center"}`}
        href={item.href}
        onClick={closeMobileMenu}
      >
        <NavLinkLabel isActive={active === item.key} label={item.label} placement={placement} />
      </Link>
    ));

  const brand = (
    <Link href="/" className="font-display-lg text-lg text-primary tracking-tight sm:text-headline-md" onClick={closeMobileMenu}>
      KORN &amp; COINS
    </Link>
  );

  return (
    <>
      <nav className="w-full top-0 sticky z-50 nav-gpu transition-all duration-300">
        <div
          aria-hidden="true"
          className={`absolute inset-0 -z-10 ${variant === "home" ? "glass-nav" : "bg-surface/60 backdrop-blur-md border-b border-outline-variant"}`}
        />
        <div className="relative flex justify-between items-center px-gutter py-4 w-full max-w-container mx-auto">
          {brand}
          <div className={navLinkClass}>{renderLinks("desktop")}</div>

          <div className="flex items-center gap-1 sm:gap-2">
            {/* ค้นหาและรายการโปรดต้องเข้าถึงได้บนมือถือด้วย ก่อนหน้านี้ถูกซ่อนไว้หลัง md:
                ทำให้ผู้ใช้มือถือกดหัวใจเก็บของได้แต่เปิดดูไม่ได้เลย */}
            <button aria-label="ค้นหา" className={`flex h-10 w-10 items-center justify-center transition-all duration-300 hover:opacity-80 active:scale-95 md:h-11 md:w-11 ${actionTextClass}`} onClick={openSearch} type="button">
              <Icon name="search" />
            </button>
            <button aria-label={`รายการโปรด${items.length > 0 ? ` (${items.length} รายการ)` : ""}`} aria-expanded={wishlistOpen} className={`relative flex h-10 w-10 items-center justify-center transition-all duration-300 hover:opacity-80 active:scale-95 md:h-11 md:w-11 ${actionTextClass}`} onClick={toggleWishlist} type="button">
              <Icon name="heart" />
              {items.length > 0 ? (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] leading-none text-on-primary">{items.length}</span>
              ) : null}
            </button>
            <Link aria-label="ติดต่อเรา" className={`hidden h-11 w-11 items-center justify-center transition-all duration-300 hover:opacity-80 active:scale-95 md:flex ${actionTextClass}`} href="/contact">
              <Icon name="user" />
            </Link>
            {mobileMenu ? (
              <button aria-expanded={menuOpen} aria-label={menuOpen ? "ปิดเมนู" : "เปิดเมนู"} className="flex h-10 w-10 items-center justify-center text-primary md:hidden" onClick={toggleMobileMenu} type="button">
                <Icon name={menuOpen ? "close" : "menu"} />
              </button>
            ) : null}
          </div>
        </div>

        {mobileMenu && menuOpen ? (
          <div className="relative md:hidden border-t border-outline-variant bg-surface/95 backdrop-blur-md px-gutter py-5 space-y-4">
            <div className="flex flex-col divide-y divide-outline-variant/40">{renderLinks("mobile")}</div>
          </div>
        ) : null}
      </nav>

      {searchOpen ? (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-black/65 p-4 md:p-10" onClick={closeSearch}>
          <section
            aria-label="ค้นหาของสะสม"
            aria-modal="true"
            className="mx-auto flex max-h-[calc(100vh-2rem)] max-w-2xl flex-col border border-outline-variant bg-surface-container-lowest shadow-2xl md:max-h-[calc(100vh-5rem)]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-outline-variant p-5">
              <h2 className="font-headline-md text-headline-md text-on-surface">ค้นหาของสะสม</h2>
              <button aria-label="ปิดหน้าค้นหา" className="-mr-2 flex h-11 w-11 items-center justify-center text-on-surface-variant hover:text-primary" onClick={closeSearch} type="button">
                <Icon name="close" />
              </button>
            </div>
            <form className="shrink-0 p-5" onSubmit={handleSearchSubmit}>
              <div className="flex items-center gap-3 border-b border-outline-variant pb-2">
                <Icon name="search" className="text-primary" />
                <input autoFocus className="w-full bg-transparent border-0 focus:ring-0 text-body-lg text-on-surface" onChange={(event) => setQuery(event.target.value)} placeholder="เช่น เหรียญ พระเครื่อง หรือบริการ" type="search" value={query} />
              </div>
            </form>
            <div className="flex-1 space-y-2 overflow-y-auto px-5 pb-5">
              {visibleSearchItems.length > 0 ? visibleSearchItems.map((item) => (
                <Link key={`${item.href}-${item.label}`} className="flex items-center justify-between gap-4 border border-outline-variant p-4 hover:bg-surface-container-low transition-colors" href={item.href} onClick={closeSearch}>
                  <span>
                    <span className="block font-body-md font-semibold text-on-surface">{item.label}</span>
                    <span className="block font-body-md text-sm text-on-surface-variant mt-1">{item.description}</span>
                  </span>
                  <Icon name="chevron-right" className="text-primary shrink-0" size={18} />
                </Link>
              )) : <p className="font-body-md text-on-surface-variant py-4">ไม่พบรายการที่ค้นหา</p>}
              {filteredSearchItems.length > visibleSearchItems.length ? <p className="pt-2 text-center font-label-caps text-label-caps tracking-widest text-on-surface-variant">แสดง 8 รายการแรก · พิมพ์ชื่อสินค้าเพื่อค้นหาให้เจาะจงขึ้น</p> : null}
            </div>
          </section>
        </div>
      ) : null}

      <WishlistPanel open={wishlistOpen} onClose={closeWishlist} />
    </>
  );
}


/**
 * ต้องเป็นคอมโพเนนต์ลูกของ <Link> เพราะ useLinkStatus อ่านสถานะจาก Link ที่ครอบอยู่
 * ให้ผู้ใช้เห็นทันทีว่า "กดไปแล้ว" ระหว่างที่หน้ากำลังโหลด และเห็นว่าตอนนี้อยู่หน้าไหน
 */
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
            ? "border-primary text-primary"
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
    <span className={`relative inline-flex items-center gap-2 pb-1 transition-colors ${highlighted ? "text-primary" : "text-on-surface-variant group-hover:text-primary"}`}>
      {label}
      {pending ? <NavSpinner /> : null}
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary transition-transform duration-300 ${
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
