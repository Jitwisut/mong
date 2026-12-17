import pg from "pg";
import { databaseOptions } from "../lib/database-options.mjs";

const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL required");
const apply = process.argv.includes("--apply");
const client = new pg.Client(databaseOptions(url));
await client.connect();
try {
  await client.query("BEGIN");
  if (apply) await client.query("LOCK TABLE products IN SHARE ROW EXCLUSIVE MODE");
  const candidates = `
    FROM product_images img
    WHERE img.created_at < NOW() - INTERVAL '30 days'
      AND NOT EXISTS (
        SELECT 1 FROM products p
        WHERE p.image = '/api/images/' || img.id
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(p.gallery) AS item
             WHERE item->>'src' = '/api/images/' || img.id OR item->>'poster' = '/api/images/' || img.id
           )
      )`;
  const result = await client.query((apply ? "DELETE " : "SELECT img.id ") + candidates);
  await client.query("COMMIT");
  console.log(apply ? "Removed" : "Preview only", result.rowCount, "unused images older than 30 days");
} finally {
  await client.end();
}
