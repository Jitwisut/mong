import "server-only";

import { cache } from "react";
import type { ProductImage } from "../components/site-data";
import {
  categoryLabels,
  type CatalogProduct,
  type ProductCategory,
} from "../components/catalog-data";
import { postgresPool } from "./postgres";
import { deleteUnusedProductImages, extractProductImageIds } from "./product-image-repository";

interface ProductRow {
  id: string;
  slug: string;
  category: ProductCategory;
  name: string;
  eyebrow: string;
  short_description: string;
  description: string;
  price: string;
  status: string;
  image: string;
  gallery: unknown;
  year: string;
  material: string;
  condition: string;
  provenance: string;
  details: unknown;
}

export function decodeAndNormalizeSlug(rawSlug: string): string {
  let decoded = rawSlug;
  try {
    decoded = decodeURIComponent(rawSlug);
  } catch {
    decoded = rawSlug;
  }

  return decoded.normalize("NFC");
}

function isProductImage(value: unknown): value is ProductImage {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const image = value as Record<string, unknown>;
  const validKind = image.kind === undefined || image.kind === "image" || image.kind === "video";
  const validPoster = image.poster === undefined || typeof image.poster === "string";

  return (
    typeof image.id === "number" &&
    typeof image.src === "string" &&
    typeof image.alt === "string" &&
    validKind &&
    validPoster
  );
}

function readGallery(value: unknown, image: string, name: string) {
  const gallery = Array.isArray(value) ? value.filter(isProductImage) : [];

  return gallery.length > 0
    ? gallery
    : [{ id: 0, src: image, alt: name }];
}

function readDetails(value: unknown): Record<string, string> {
  if (typeof value !== "object" || value === null) return {};
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}

function rowToProduct(row: ProductRow): CatalogProduct {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    name: row.name,
    eyebrow: row.eyebrow,
    shortDescription: row.short_description,
    description: row.description,
    price: row.price,
    status: row.status,
    image: row.image,
    gallery: readGallery(row.gallery, row.image, row.name),
    year: row.year,
    material: row.material,
    condition: row.condition,
    provenance: row.provenance,
    details: readDetails(row.details),
  };
}

// อ่าน details ผ่าน to_jsonb เพื่อให้หน้าร้านยังเปิดได้แม้ฐานข้อมูลยังไม่ได้รัน migration 008
const productColumns = `
  id, slug, category, name, eyebrow, short_description, description,
  price, status, image, gallery, year, material, condition, provenance,
  to_jsonb(products)->'details' AS details
`;

function database() {
  if (!postgresPool) throw new Error("DATABASE_NOT_CONFIGURED");
  return postgresPool;
}

export async function getCatalogProducts(): Promise<CatalogProduct[]> {
  const result = await database().query<ProductRow>(
    `SELECT ${productColumns} FROM products ORDER BY created_at DESC, id ASC`,
  );
  return result.rows.map(rowToProduct);
}

export const getCatalogProductBySlug = cache(async (rawSlug: string) => {
  const slug = decodeAndNormalizeSlug(rawSlug);
  const result = await database().query<ProductRow>(
    `SELECT ${productColumns} FROM products WHERE slug = $1 OR slug = $2 ORDER BY slug = $1 DESC LIMIT 1`,
    [slug, slug.normalize("NFKD")],
  );
  return result.rows[0] ? rowToProduct(result.rows[0]) : undefined;
});

export async function getCatalogProductById(id: string) {
  const result = await database().query<ProductRow>(`SELECT ${productColumns} FROM products WHERE id = $1`, [id]);
  return result.rows[0] ? rowToProduct(result.rows[0]) : undefined;
}

export async function getCatalogPage(category: ProductCategory | null, page: number, limit: number, query = "") {
  const categories = Object.entries(categoryLabels).filter(([, label]) => label.includes(query)).map(([key]) => key);
  const match = "(strpos(lower(name || ' ' || short_description), lower($1)) > 0 OR category = ANY($2::text[]))";
  const pool = database();
  const [counts, rows] = await Promise.all([
    pool.query<{ category: ProductCategory; count: number }>(
      `SELECT category, count(*)::int AS count FROM products WHERE ${match} GROUP BY category`, [query, categories]),
    pool.query<ProductRow>(
      `SELECT ${productColumns} FROM products WHERE ${match} AND ($3::text IS NULL OR category = $3)
       ORDER BY created_at DESC, id ASC LIMIT $4 OFFSET $5`, [query, categories, category, limit, (page - 1) * limit]),
  ]);
  const countsByCategory = { gold: 0, coins: 0, amulets: 0, jewelry: 0, watches: 0 };
  for (const row of counts.rows) countsByCategory[row.category] = row.count;
  const total = counts.rows.reduce((sum, row) => sum + row.count, 0);
  return { products: rows.rows.map(rowToProduct), countsByCategory, total, matched: category ? countsByCategory[category] : total };
}

export async function getRelatedCatalogProducts(product: CatalogProduct, limit = 4) {
  const result = await database().query<ProductRow>(
    `SELECT ${productColumns} FROM products WHERE category = $1 AND id <> $2
     ORDER BY created_at DESC, id ASC LIMIT $3`, [product.category, product.id, limit]);
  return result.rows.map(rowToProduct);
}

const imageIdsOf = (product: CatalogProduct) => extractProductImageIds([
  product.image, ...product.gallery.flatMap(item => [item.src, item.poster ?? ""]),
]);

const productValues = (product: CatalogProduct) => [
  product.id, product.slug, product.category, product.name, product.eyebrow, product.shortDescription,
  product.description, product.price, product.status, product.image, JSON.stringify(product.gallery),
  product.year, product.material, product.condition, product.provenance, JSON.stringify(product.details ?? {}),
];

async function removeUnusedImages(imageIds: string[]) {
  if (imageIds.length === 0) return;
  try {
    await deleteUnusedProductImages(imageIds);
  } catch (error) {
    console.error("Orphan product image cleanup failed.", error);
  }
}

export async function createCatalogProduct(input: CatalogProduct): Promise<CatalogProduct> {
  // ชื่อซ้ำกันเป็นเรื่องปกติ เช่น ทองคำแท่ง 1 บาท จึงต่อท้ายลิงก์ด้วยเลขให้เอง
  for (let attempt = 1; ; attempt += 1) {
    const suffix = attempt === 1 ? "" : attempt <= 20 ? `-${attempt}` : `-${input.id.slice(0, 8)}`;
    const product = { ...input, slug: input.slug + suffix };
    try {
      const result = await database().query<ProductRow>(
        `INSERT INTO products (
          id, slug, category, name, eyebrow, short_description, description,
          price, status, image, gallery, year, material, condition, provenance, details
        ) SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, $14, $15, $16::jsonb
        WHERE (SELECT count(*) FROM product_images WHERE id = ANY($17::text[])) = cardinality($17::text[])
        RETURNING ${productColumns}`,
        [...productValues(product), imageIdsOf(product)],
      );
      if (!result.rows[0]) throw new Error("MISSING_IMAGE");
      return rowToProduct(result.rows[0]);
    } catch (error) {
      const duplicateSlug = typeof error === "object" && error !== null && "constraint" in error
        && error.constraint === "products_slug_key";
      if (!duplicateSlug || attempt > 20) throw error;
    }
  }
}

export async function updateCatalogProduct(product: CatalogProduct, previous: CatalogProduct): Promise<CatalogProduct> {
  const before = imageIdsOf(previous);
  const after = imageIdsOf(product);
  const result = await database().query<ProductRow>(
    `UPDATE products SET
      slug = $2, category = $3, name = $4, eyebrow = $5, short_description = $6, description = $7,
      price = $8, status = $9, image = $10, gallery = $11::jsonb, year = $12, material = $13,
      condition = $14, provenance = $15, details = $16::jsonb, updated_at = NOW()
    WHERE id = $1
      AND (SELECT count(*) FROM product_images WHERE id = ANY($17::text[])) = cardinality($17::text[])
    RETURNING ${productColumns}`,
    [...productValues(product), after.filter(id => !before.includes(id))],
  );
  if (!result.rows[0]) throw new Error("MISSING_IMAGE");
  await removeUnusedImages(before.filter(id => !after.includes(id)));
  return rowToProduct(result.rows[0]);
}

export async function deleteCatalogProduct(id: string): Promise<CatalogProduct | null> {
  const result = await database().query<ProductRow>(
    `DELETE FROM products WHERE id = $1 RETURNING ${productColumns}`,
    [id],
  );
  const deleted = result.rows[0] ? rowToProduct(result.rows[0]) : null;
  if (deleted) await removeUnusedImages(imageIdsOf(deleted));
  return deleted;
}
