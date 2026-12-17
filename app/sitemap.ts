import type { MetadataRoute } from "next";
import { origin, productPath } from "../lib/seo";
import { postgresPool } from "../lib/postgres";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!origin) return [];
  if (!postgresPool) throw new Error("DATABASE_NOT_CONFIGURED");
  const { rows } = await postgresPool.query<{ slug: string; category: string; updated_at: Date }>(
    "SELECT slug, category, updated_at FROM products ORDER BY slug",
  );
  const pages = ["/", "/contact", "/products"];
  for (const category of new Set(rows.map(row => row.category))) pages.push("/products?category=" + category);
  return [
    ...pages.map(path => ({ url: origin + path })),
    ...rows.map(row => ({ url: origin + productPath(row.slug), lastModified: row.updated_at })),
  ];
}
