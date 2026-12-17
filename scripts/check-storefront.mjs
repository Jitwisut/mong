import assert from "node:assert/strict";

const base = process.env.TEST_BASE_URL || "http://127.0.0.1:32187";
const origin = new URL(process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL).origin;

async function get(path, status = 200) {
  const response = await fetch(new URL(path, base), { redirect: "manual" });
  assert.equal(response.status, status, path);
  return response.text();
}

const robots = await get("/robots.txt");
assert.ok(robots.includes(origin + "/sitemap.xml"));
const sitemap = await get("/sitemap.xml");
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => new URL(match[1]));
const products = urls.filter(url => url.pathname.startsWith("/products/"));
assert.ok(products.length > 0);
assert.equal(new Set(urls.map(url => url.href)).size, urls.length);
for (const url of urls) {
  assert.equal(url.origin, origin);
  const html = await get(url.pathname + url.search);
  assert.ok(html.includes('rel="canonical" href="' + url.href + '"'), url.pathname + " canonical");
  assert.ok(html.includes('property="og:image" content="' + origin + "/"), url.pathname + " OG");
  assert.ok(html.includes('name="twitter:card"'));
  const json = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s);
  assert.ok(json, url.pathname);
  const types = JSON.parse(json[1])["@graph"].map(node => node["@type"]);
  if (products.includes(url)) assert.deepEqual(types, ["Product", "BreadcrumbList"]);
}
const linked = new Set();
for (let page = 1; page <= Math.ceil(products.length / 12); page++) {
  const html = await get(page === 1 ? "/products" : "/products?page=" + page);
  for (const match of html.matchAll(/href="(\/products\/[^"]+)"/g)) linked.add(new URL(match[1], origin).pathname);
}
assert.deepEqual(linked, new Set(products.map(url => url.pathname)));
for (const path of ["/products?category=invalid", "/products?page=0", "/products?page=999999", "/products/missing-qa"]) await get(path, 404);
assert.match(await get("/admin"), /noindex/);
assert.match(await get("/products?q=Patek"), /noindex/);
assert.ok(JSON.parse(await get("/api/search?q=Patek")).length);
await get("/api/admin/inquiries", 401);
await get("/watches/rolex-submariner", 308);
console.log("PASS", urls.length, "sitemap URLs,", linked.size, "products, pagination, metadata, search and routing");
