import Image from "next/image";
import Link from "next/link";
import { shopContact, shopFullAddress, socialLinks } from "./site-data";

type FooterVariant = "home" | "product" | "contact";

interface SiteFooterProps {
  variant: FooterVariant;
}

const categoryLinks = [
  { label: "ทองคำ", href: "/products?category=gold" },
  { label: "เหรียญและธนบัตร", href: "/products?category=coins" },
  { label: "พระเครื่อง", href: "/products?category=amulets" },
  { label: "เครื่องประดับ", href: "/products?category=jewelry" },
  { label: "นาฬิกาหรู", href: "/products?category=watches" },
];

const serviceLinks = [
  { label: "หน้าแรก", href: "/" },
  { label: "แคตตาล็อกทั้งหมด", href: "/products" },
  { label: "นัดหมายและประเมินราคา", href: "/contact" },
];

export function SiteFooter({ variant: _variant }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto w-full border-t border-outline-variant bg-surface-container-low text-on-surface">
      <div className="mx-auto max-w-container px-gutter py-14 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5">
            <Link href="/" className="inline-flex items-center gap-3.5">
              <span className="relative h-11 w-11 overflow-hidden rounded-full border border-outline-variant bg-surface-dim shrink-0">
                <Image fill sizes="44px" className="object-cover" src="/images/brand-logo.jpg" alt="ตรา KORN & COINS" />
              </span>
              <span>
                <span className="block font-latin-serif text-headline-sm font-semibold tracking-[0.04em] text-on-surface">
                  KORN &amp; COINS
                </span>
                <span className="block text-xs text-ink-faint">กร เหรียญทองคำ</span>
              </span>
            </Link>
            <p className="mt-5 max-w-sm font-body-md text-sm leading-relaxed text-on-surface-variant">
              รับซื้อ ขาย ประเมิน และตรวจสอบทองคำ เหรียญกษาปณ์ ธนบัตร พระเครื่อง เครื่องประดับ และนาฬิกาหรู ตรวจองค์จริงก่อนตกลงราคาทุกครั้ง
            </p>
            <div className="mt-5 space-y-1 text-sm text-on-surface-variant tabular-nums">
              <p>{shopFullAddress}</p>
              <p>{shopContact.hoursLabel}</p>
              <p>
                <a className="font-medium text-on-surface transition-colors hover:text-primary" href={shopContact.phoneHref}>
                  {shopContact.phone}
                </a>
                <span className="mx-2 text-outline">·</span>
                <a className="transition-colors hover:text-primary" href={shopContact.emailHref}>
                  {shopContact.email}
                </a>
              </p>
            </div>
          </div>

          <div className="md:col-span-3">
            <h4 className="border-b border-outline-variant pb-2.5 text-xs font-medium text-ink-faint">หมวดสะสม</h4>
            <ul className="mt-3 space-y-0.5">
              {categoryLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    className="inline-flex min-h-11 items-center text-sm text-on-surface-variant transition-colors hover:text-primary"
                    href={link.href}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="border-b border-outline-variant pb-2.5 text-xs font-medium text-ink-faint">หน้าร้าน</h4>
            <ul className="mt-3 space-y-0.5">
              {serviceLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    className="inline-flex min-h-11 items-center text-sm text-on-surface-variant transition-colors hover:text-primary"
                    href={link.href}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h4 className="border-b border-outline-variant pb-2.5 text-xs font-medium text-ink-faint">ช่องทางติดตาม</h4>
            <ul className="mt-3 space-y-0.5">
              {socialLinks.map((social) => (
                <li key={social.key}>
                  <a
                    className="inline-flex min-h-11 items-center text-sm text-on-surface-variant transition-colors hover:text-primary"
                    href={social.href}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-outline-variant pt-6 text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} KORN &amp; COINS · กร เหรียญทองคำ สงวนลิขสิทธิ์</p>
          <p>พันธุ์ทิพย์ งามวงศ์วาน ชั้น 7 · นัดเข้าชมองค์จริงได้วันอังคาร–อาทิตย์</p>
        </div>
      </div>
    </footer>
  );
}
