import type { Metadata } from "next";
import { shopContact, socialLinks } from "../components/site-data";

// เหรียญทองคํา.com ใช้เฉพาะ production บน Vercel ส่วน preview และเครื่องพัฒนายังปิดการจัดทำดัชนี
const productionUrl = "https://www.xn--42cfr4bzcf9cu1cxa2j7g.com";

function publicOrigin() {
  const value = process.env.SITE_URL?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim()
    || (process.env.VERCEL_ENV === "production" ? productionUrl : undefined);
  if (!value) return undefined;
  const url = new URL(value);
  if (url.protocol !== "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return undefined;
  return url.origin;
}

export const origin = publicOrigin();
export const absolute = (path: string) => origin ? origin + path : undefined;
export const productPath = (slug: string) => "/products/" + encodeURIComponent(slug);

export function pageMeta(path: string, title: string, description: string, image = "/images/shop-counter.jpg"): Metadata {
  const url = absolute(path);
  const images = origin ? [{ url: origin + image, alt: title }] : [];
  return {
    title, description,
    alternates: url ? { canonical: url } : undefined,
    robots: url ? undefined : { index: false },
    openGraph: { type: "website", siteName: "KORN & COINS", locale: "th_TH", title, description, url, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export const store = {
  "@type": "Store", "@id": absolute("/#store"), url: absolute("/"),
  name: "KORN & COINS", alternateName: "กร เหรียญทองคำ",
  description: "ร้านรับซื้อ ขาย ประเมิน และตรวจสอบทองคำ เหรียญ ธนบัตร พระเครื่อง เครื่องประดับ และนาฬิกาหรู",
  logo: absolute("/images/brand-logo.jpg"), image: absolute("/images/shop-counter.jpg"),
  telephone: "+66" + shopContact.phoneHref.replace("tel:0", ""), email: shopContact.email,
  address: {
    "@type": "PostalAddress",
    streetAddress: [shopContact.addressFloor, shopContact.addressPlace, shopContact.addressStreet, shopContact.addressSubdistrict].join(" "),
    addressLocality: shopContact.addressDistrict, addressRegion: shopContact.addressProvince,
    postalCode: shopContact.addressPostalCode, addressCountry: "TH",
  },
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: shopContact.opens, closes: shopContact.closes,
  },
  hasMap: shopContact.mapUrl, sameAs: socialLinks.map(link => link.href),
};

export function breadcrumbs(...items: [name: string, path: string][]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], index) => ({ "@type": "ListItem", position: index + 1, name, item: absolute(path) })),
  };
}

// ส่งราคาเฉพาะรายการที่ร้านระบุตัวเลขไว้จริง เช่น ฿20,200 ส่วน "สอบถามราคา" จะไม่มี offers
export function productOffer(price: string, path: string) {
  const amount = /^฿\s?([0-9][0-9,]*(?:\.[0-9]+)?)$/.exec(price.trim())?.[1].replace(/,/g, "");
  if (!amount || Number(amount) <= 0) return undefined;
  return { "@type": "Offer", price: amount, priceCurrency: "THB", url: absolute(path), seller: { "@type": "Store", "@id": store["@id"], name: store.name } };
}

export function StructuredData({ nodes }: { nodes: object[] }) {
  if (!origin) return null;
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
