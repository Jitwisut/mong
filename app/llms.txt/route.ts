import { categoryDescriptions, categoryLabels, type ProductCategory } from "../../components/catalog-data";
import { shopContact, shopFullAddress, socialLinks } from "../../components/site-data";
import { absolute, origin, store } from "../../lib/seo";

export const dynamic = "force-dynamic";

export function GET() {
  if (!origin) return new Response("Not found", { status: 404 });
  const body = [
    `# ${store.name} (${store.alternateName})`,
    "",
    `> ${store.description}`,
    "",
    `- ที่อยู่: ${shopFullAddress}`,
    `- เวลาทำการ: ${shopContact.hoursLabel}`,
    `- โทรศัพท์: ${shopContact.phone}`,
    `- อีเมล: ${shopContact.email}`,
    "",
    "## หน้าหลัก",
    `- [หน้าแรก](${absolute("/")})`,
    `- [แคตตาล็อกทั้งหมด](${absolute("/products")})`,
    `- [หน้าร้าน ติดต่อ และคำถามที่พบบ่อย](${absolute("/contact")})`,
    "",
    "## หมวดสินค้า",
    ...(Object.keys(categoryLabels) as ProductCategory[]).map(
      (key) => `- [${categoryLabels[key]}](${absolute("/products?category=" + key)}): ${categoryDescriptions[key]}`,
    ),
    "",
    "## ช่องทางติดตาม",
    ...socialLinks.map((link) => `- [${link.label}](${link.href})`),
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
