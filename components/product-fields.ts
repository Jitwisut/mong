import type { CatalogProduct, ProductCategory } from "./catalog-data";
import type { ProductImage } from "./site-data";

// ใช้ร่วมกันทั้งฟอร์มหลังร้าน API และหน้าสินค้า ลำดับในนี้คือลำดับที่แสดงบนหน้าสินค้า
export const fieldLabels = {
  model: "ยี่ห้อ / รุ่น",
  year: "ปี / รุ่น",
  weight: "น้ำหนัก",
  purity: "ความบริสุทธิ์",
  material: "วัสดุ",
  maker: "วัด / เกจิ",
  condition: "สภาพ",
  accessories: "กล่อง / ใบรับประกัน",
} as const;

export type FieldKey = keyof typeof fieldLabels;
export const fieldKeys = Object.keys(fieldLabels) as FieldKey[];

// สามช่องนี้มีคอลัมน์ของตัวเองอยู่แล้ว ที่เหลือเก็บรวมในคอลัมน์ details
const columnKeys = ["year", "material", "condition"] as const;
const isColumn = (key: FieldKey): key is (typeof columnKeys)[number] => (columnKeys as readonly string[]).includes(key);

interface FormField {
  key: FieldKey;
  label: string;
  placeholder: string;
  suggestions?: string[];
}

interface ProductType {
  category: ProductCategory;
  namePlaceholder: string;
  fields: FormField[];
}

const weight = (suggestions: string[]): FormField => ({
  key: "weight", label: "น้ำหนัก", placeholder: "เช่น 1 บาท หรือ 15.2 กรัม", suggestions,
});

export const productTypes: Record<string, ProductType> = {
  ทองคำ: {
    category: "gold",
    namePlaceholder: "เช่น ทองคำแท่ง 1 บาท",
    fields: [
      weight(["1 สลึง", "2 สลึง", "1 บาท", "2 บาท", "5 บาท", "10 บาท"]),
      { key: "purity", label: "ความบริสุทธิ์", placeholder: "เช่น 96.5%", suggestions: ["96.5%", "99.99%", "90%"] },
    ],
  },
  เหรียญ: {
    category: "coins",
    namePlaceholder: "เช่น เหรียญที่ระลึก รัชกาลที่ 9",
    fields: [
      { key: "year", label: "ปี", placeholder: "เช่น พ.ศ. 2539" },
      { key: "material", label: "เนื้อเหรียญ", placeholder: "เช่น เงิน", suggestions: ["ทองคำ", "เงิน", "นิกเกิล", "ทองแดง"] },
      { key: "condition", label: "สภาพ / เกรด", placeholder: "เช่น MS65", suggestions: ["ไม่ผ่านการใช้งาน", "ผ่านการใช้งาน", "เข้าตลับเกรด"] },
    ],
  },
  ธนบัตร: {
    category: "coins",
    namePlaceholder: "เช่น ธนบัตร 100 บาท แบบ 11",
    fields: [
      { key: "year", label: "ปี / รัชกาล", placeholder: "เช่น รัชกาลที่ 9" },
      { key: "condition", label: "สภาพ / เกรด", placeholder: "เช่น UNC", suggestions: ["ไม่ผ่านการใช้งาน", "ผ่านการใช้งาน", "เข้าซองเกรด"] },
    ],
  },
  พระเครื่อง: {
    category: "amulets",
    namePlaceholder: "เช่น พระสมเด็จ พิมพ์ใหญ่",
    fields: [
      { key: "maker", label: "วัด / เกจิ", placeholder: "เช่น วัดระฆัง" },
      { key: "year", label: "ปีที่สร้าง", placeholder: "เช่น พ.ศ. 2497" },
      { key: "material", label: "เนื้อพระ", placeholder: "เช่น เนื้อผง", suggestions: ["เนื้อผง", "เนื้อดิน", "เนื้อโลหะ", "เนื้อทองคำ", "เนื้อเงิน"] },
    ],
  },
  วัตถุมงคล: {
    category: "amulets",
    namePlaceholder: "เช่น ตะกรุดมหาอุด",
    fields: [
      { key: "maker", label: "วัด / เกจิ", placeholder: "เช่น หลวงพ่อเงิน วัดบางคลาน" },
      { key: "year", label: "ปีที่สร้าง", placeholder: "เช่น พ.ศ. 2515" },
      { key: "material", label: "วัสดุ", placeholder: "เช่น ทองเหลือง" },
    ],
  },
  เครื่องประดับ: {
    category: "jewelry",
    namePlaceholder: "เช่น แหวนเพชรล้อมทับทิม",
    fields: [
      { key: "material", label: "วัสดุ / อัญมณี", placeholder: "เช่น ทอง 18K และเพชร", suggestions: ["ทองคำ", "ทอง 18K", "ทองขาว", "เงิน"] },
      weight([]),
    ],
  },
  นาฬิกา: {
    category: "watches",
    namePlaceholder: "เช่น Seiko Prospex หน้าปัดดำ",
    fields: [
      { key: "model", label: "ยี่ห้อ / รุ่น", placeholder: "เช่น Seiko SRPH75K" },
      { key: "condition", label: "สภาพ", placeholder: "เช่น ดีเยี่ยม", suggestions: ["ใหม่ / ไม่ผ่านการใช้งาน", "ดีเยี่ยม", "ดีตามอายุ"] },
      { key: "accessories", label: "กล่อง / ใบรับประกัน", placeholder: "เช่น ครบกล่องและใบ", suggestions: ["ครบกล่องและใบ", "มีกล่อง", "มีใบรับประกัน", "เฉพาะตัวเรือน"] },
    ],
  },
};

export const isProductType = (value: unknown): value is string =>
  typeof value === "string" && Object.hasOwn(productTypes, value);

export function productTypeOf(product: CatalogProduct): string {
  if (isProductType(product.details?.type)) return product.details.type;
  // สินค้าที่ลงไว้ก่อนมีช่องประเภท ดูจากข้อความกำกับและชื่อแทน
  const candidates = Object.keys(productTypes).filter(type => productTypes[type].category === product.category);
  return candidates.find(type => (product.eyebrow + " " + product.name).includes(type)) ?? candidates[0];
}

export function readField(product: CatalogProduct, key: FieldKey): string {
  return isColumn(key) ? product[key] : product.details?.[key] ?? "";
}

export function withField(product: CatalogProduct, key: FieldKey, value: string): CatalogProduct {
  if (isColumn(key)) return { ...product, [key]: value };
  const details = { ...product.details };
  if (value) details[key] = value;
  else delete details[key];
  return { ...product, details };
}

export function productSpecs(product: CatalogProduct) {
  return fieldKeys.flatMap(key => {
    const value = readField(product, key).trim();
    return value ? [{ key, label: fieldLabels[key], value }] : [];
  });
}

// ข้อความสั้นบนการ์ดสินค้า ร้านไม่ต้องพิมพ์เอง
export function summarize(product: CatalogProduct): string {
  const facts = productSpecs(product).map(({ key, label, value }) =>
    key === "weight" || key === "purity" ? `${label} ${value}` : value);
  if (facts.length > 0) return facts.join(" · ");
  const text = product.description.replace(/\s+/g, " ").trim();
  return text.length > 140 ? text.slice(0, 140).trimEnd() + "…" : text;
}

export const hasAutoSummary = (product: CatalogProduct) =>
  [summarize(product), product.description, ""].includes(product.shortDescription);

export const askPrice = "สอบถามราคา";

/** คืนข้อความราคาที่ใช้แสดงบนเว็บ หรือ null ถ้าอ่านเป็นราคาไม่ได้ */
export function formatPrice(input: string): string | null {
  const text = input
    .replace(/[๐-๙]/g, digit => String(digit.charCodeAt(0) - 0x0e50))
    .trim();
  if (!text || text === askPrice) return askPrice;
  const match = /^(เริ่มต้น)?\s*฿?\s*(\d+|\d{1,3}(?:,\d{3})+)(\.\d{1,2})?\s*(?:บาท)?$/.exec(text);
  const amount = match ? Number(match[2].replace(/,/g, "") + (match[3] ?? "")) : 0;
  if (!match || amount <= 0 || amount > 1e12) return null;
  const formatted = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(amount);
  return match[1] ? `เริ่มต้น ${formatted} บาท` : `฿${formatted}`;
}

export type PhotoSlots = [main: string, second: string, third: string];

/** ฟอร์มมีช่องรูป 3 ช่อง ส่วนวิดีโอและรูปที่เกินมาไม่แสดงในฟอร์ม */
export function photoSlots(product: CatalogProduct): PhotoSlots {
  const others = product.gallery.filter(item => item.kind !== "video" && item.src !== product.image);
  return [product.image, others[0]?.src ?? "", others[1]?.src ?? ""];
}

/** เปลี่ยนเฉพาะรูปในช่องที่แก้ วิดีโอ รูปที่เกินมา ลำดับ และคำบรรยายเดิมยังอยู่ครบ */
export function mergeGallery(gallery: ProductImage[], before: PhotoSlots, after: PhotoSlots, name: string): ProductImage[] {
  const slotOf = (item: ProductImage) => item.kind === "video" ? -1 : before.indexOf(item.src);
  const placed = new Set(gallery.map(slotOf));
  const kept = gallery.flatMap<ProductImage>(item => {
    const slot = slotOf(item);
    if (slot < 0 || after[slot] === before[slot]) return [item];
    return after[slot] ? [{ id: 0, src: after[slot], alt: name }] : [];
  });
  const added = (slot: number): ProductImage[] =>
    after[slot] && after[slot] !== before[slot] && !placed.has(slot) ? [{ id: 0, src: after[slot], alt: name }] : [];
  return [...added(0), ...kept, ...added(1), ...added(2)].map((item, id) => ({ ...item, id }));
}
