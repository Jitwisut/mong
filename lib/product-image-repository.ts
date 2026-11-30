import "server-only";

import { postgresPool } from "./postgres";

export interface StoredProductImage {
  mimeType: string;
  bytes: Buffer;
}

const PRODUCT_IMAGE_URL_PREFIX = "/api/images/";

export function extractProductImageIds(urls: string[]): string[] {
  const ids = new Set<string>();

  for (const url of urls) {
    if (!url.startsWith(PRODUCT_IMAGE_URL_PREFIX)) {
      continue;
    }

    const id = url.slice(PRODUCT_IMAGE_URL_PREFIX.length).trim();
    if (/^[a-zA-Z0-9_-]{1,100}$/.test(id)) {
      ids.add(id);
    }
  }

  return [...ids];
}

export async function saveProductImage(id: string, image: StoredProductImage): Promise<string> {
  if (!postgresPool) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }

  await postgresPool.query(
    "INSERT INTO product_images (id, mime_type, bytes) VALUES ($1, $2, $3)",
    [id, image.mimeType, image.bytes],
  );

  return id;
}

export async function getProductImage(id: string): Promise<StoredProductImage | null> {
  if (!postgresPool) {
    return null;
  }

  const result = await postgresPool.query<{ mime_type: string; bytes: Buffer }>(
    "SELECT mime_type, bytes FROM product_images WHERE id = $1 LIMIT 1",
    [id],
  );

  const row = result.rows[0];
  return row ? { mimeType: row.mime_type, bytes: row.bytes } : null;
}

/**
 * ลบรูปที่ไม่มีสินค้าใดในตาราง products อ้างอิงแล้ว เพื่อป้องกันไบต์รูปค้างในฐานข้อมูลหลังลบสินค้า
 */
export async function deleteUnusedProductImages(ids: string[]): Promise<number> {
  if (!postgresPool || ids.length === 0) {
    return 0;
  }

  const result = await postgresPool.query(
    `DELETE FROM product_images img
     WHERE img.id = ANY($1::text[])
       AND NOT EXISTS (
         SELECT 1
         FROM products p
         WHERE p.image = $2 || img.id
            OR EXISTS (
              SELECT 1
              FROM jsonb_array_elements(p.gallery) AS item
              WHERE item->>'src' = $2 || img.id
                 OR item->>'poster' = $2 || img.id
            )
       )`,
    [ids, PRODUCT_IMAGE_URL_PREFIX],
  );

  return result.rowCount ?? 0;
}
