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
}

export interface CreateCatalogProductInput {
  id: string;
  slug: string;
  category: ProductCategory;
  name: string;
  eyebrow: string;
  shortDescription: string;
  description: string;
  price: string;
  status: string;
  image: string;
  gallery: ProductImage[];
  year: string;
  material: string;
  condition: string;
  provenance: string;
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
  };
}

const productColumns = `
  id, slug, category, name, eyebrow, short_description, description,
  price, status, image, gallery, year, material, condition, provenance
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

export async function createCatalogProduct(input: CreateCatalogProductInput): Promise<CatalogProduct> {
  if (!postgresPool) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }

  const imageIds = extractProductImageIds([
    input.image, ...input.gallery.flatMap(item => [item.src, item.poster ?? ""]),
  ]);
  const result = await postgresPool.query<ProductRow>(
    `INSERT INTO products (
      id, slug, category, name, eyebrow, short_description, description,
      price, status, image, gallery, year, material, condition, provenance
    ) SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, $14, $15
    WHERE (SELECT count(*) FROM product_images WHERE id = ANY($16::text[])) = cardinality($16::text[])
    RETURNING ${productColumns}`,
    [
      input.id,
      input.slug,
      input.category,
      input.name,
      input.eyebrow,
      input.shortDescription,
      input.description,
      input.price,
      input.status,
      input.image,
      JSON.stringify(input.gallery),
      input.year,
      input.material,
      input.condition,
      input.provenance,
      imageIds,
    ],
  );

  if (!result.rows[0]) throw new Error("MISSING_IMAGE");
  return rowToProduct(result.rows[0]);
}

export async function deleteCatalogProduct(id: string): Promise<CatalogProduct | null> {
  if (!postgresPool) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }

  const result = await postgresPool.query<ProductRow>(
    `DELETE FROM products WHERE id = $1 RETURNING ${productColumns}`,
    [id],
  );

  const deleted = result.rows[0] ? rowToProduct(result.rows[0]) : null;

  if (deleted) {
    const mediaUrls = [
      deleted.image,
      ...deleted.gallery.flatMap((entry) => [entry.src, entry.poster ?? ""]),
    ];
    const imageIds = extractProductImageIds(mediaUrls);

    if (imageIds.length > 0) {
      try {
        await deleteUnusedProductImages(imageIds);
      } catch (error) {
        console.error("Orphan product image cleanup failed.", error);
      }
    }
  }

  return deleted;
}
