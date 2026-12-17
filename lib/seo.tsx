import type { Metadata } from "next";
import { shopContact, socialLinks } from "../components/site-data";

function publicOrigin() {
  const value = process.env.SITE_URL?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim();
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
  image: absolute("/images/shop-counter.jpg"), telephone: shopContact.phone, email: shopContact.email,
  address: { "@type": "PostalAddress", streetAddress: shopContact.addressPlace + " " + shopContact.addressFloor, addressCountry: "TH" },
  hasMap: shopContact.mapUrl, sameAs: socialLinks.map(link => link.href),
};

export function StructuredData({ nodes }: { nodes: object[] }) {
  if (!origin) return null;
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
