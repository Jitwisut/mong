import { absolute, breadcrumbs, pageMeta, productPath, StructuredData } from "../../lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { CatalogFilter } from "../../components/catalog-filter";
import { ProductGrid } from "../../components/product-grid";
import { PublicNav } from "../../components/public-nav";
import {
  categoryDescriptions,
  categoryLabels,
  isProductCategory,
  type ProductCategory,
} from "../../components/catalog-data";
import { SiteFooter } from "../../components/site-footer";
import { getCatalogPage } from "../../lib/catalog-repository";

type CatalogPageProps = {
  searchParams: Promise<{ category?: string | string[]; page?: string | string[]; q?: string | string[] }>;
};

const pageSize = 12;

const categoryTitles: Record<ProductCategory, string> = {
  gold: "ทองคำแท่งและทองรูปพรรณ รับซื้อ ขาย ประเมินราคา",
  coins: "เหรียญและธนบัตรสะสม รับซื้อ ขาย ประเมินราคา",
  amulets: "พระเครื่อง รับซื้อ ขาย ประเมินราคา",
  jewelry: "เครื่องประดับ รับซื้อ ขาย ประเมินราคา",
  watches: "นาฬิกาหรู รับซื้อ ขาย ประเมินราคา",
};

function readFilters(params: Awaited<CatalogPageProps["searchParams"]>) {
  const { category, page = "1", q = "" } = params;
  if (category !== undefined && (typeof category !== "string" || !isProductCategory(category))) notFound();
  if (typeof page !== "string" || !/^[1-9][0-9]{0,6}$/.test(page) || typeof q !== "string" || q.length > 120) notFound();
  return { category: category ?? null, page: Number(page), query: q.trim() };
}

function catalogUrl(category: ProductCategory | null, page: number, query: string) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));
  if (query) params.set("q", query);
  return params.size ? "/products?" + params : "/products";
}

export async function generateMetadata({ searchParams }: CatalogPageProps): Promise<Metadata> {
  const params = await searchParams;
  const { category, page, query } = readFilters(params);
  const title = (category ? categoryTitles[category] : "แคตตาล็อกทองคำ เหรียญ พระเครื่อง และนาฬิกา") + " | KORN & COINS";

  const description = category ? categoryDescriptions[category] : "เลือกชมทองคำ เหรียญ ธนบัตร พระเครื่อง เครื่องประดับ และนาฬิกาจาก KORN & COINS";
  const meta = pageMeta(catalogUrl(category, page, query), page > 1 ? title + " · หน้า " + page : title, description);
  return query ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const params = await searchParams;
  const { category: selectedCategory, page, query } = readFilters(params);
  const { products, countsByCategory, total, matched } = await getCatalogPage(selectedCategory, page, pageSize, query);
  const pages = Math.ceil(matched / pageSize);
  if (page > 1 && page > pages) notFound();

  const heading = selectedCategory ? categoryLabels[selectedCategory] : "แคตตาล็อกทั้งหมด";
  const intro = selectedCategory
    ? categoryDescriptions[selectedCategory]
    : "รวมทองคำ เหรียญกษาปณ์ ธนบัตร พระเครื่อง เครื่องประดับ และนาฬิกาหรู พร้อมรายละเอียดสำหรับสอบถามและนัดตรวจองค์จริงที่ร้าน";

  return (
    <div className="min-h-screen flex flex-col bg-background font-body-md text-on-background">
      {!query && <StructuredData nodes={[{
        "@type": "CollectionPage", name: heading, url: absolute(catalogUrl(selectedCategory, page, query)),
        mainEntity: { "@type": "ItemList", itemListElement: products.map((product, index) => ({
          "@type": "ListItem", position: index + 1, name: product.name, url: absolute(productPath(product.slug)),
        })) },
      }, breadcrumbs(["หน้าแรก", "/"], ["แคตตาล็อก", "/products"],
        ...(selectedCategory ? [[heading, catalogUrl(selectedCategory, 1, "")] as [string, string]] : []))]} />}
      <PublicNav active={selectedCategory} variant="product" mobileMenu />

      <main className="flex-grow">
        <section className="border-b border-outline-variant bg-surface">
          <div className="mx-auto max-w-container px-gutter pt-10 pb-8 md:pt-14 md:pb-10">
            <nav aria-label="ตำแหน่งหน้าปัจจุบัน" className="mb-4 flex items-center gap-2 text-xs text-ink-faint">
              <Link className="transition-colors hover:text-primary" href="/">หน้าแรก</Link>
              <span aria-hidden="true">/</span>
              {selectedCategory ? (
                <>
                  <Link className="transition-colors hover:text-primary" href="/products">แคตตาล็อก</Link>
                  <span aria-hidden="true">/</span>
                  <span className="text-on-surface">{categoryLabels[selectedCategory]}</span>
                </>
              ) : (
                <span className="text-on-surface">แคตตาล็อกทั้งหมด</span>
              )}
            </nav>

            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div>
                <h1 className="font-display-lg text-display-lg-mobile text-on-surface md:text-display-lg">{heading}</h1>
                <p className="mt-3 max-w-2xl font-body-lg text-body-lg text-on-surface-variant">{intro}</p>
              </div>
              <div className="flex items-baseline gap-2 border-t border-outline-variant pt-4 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0 lg:text-right">
                <span className="font-latin-serif text-3xl font-semibold text-on-surface tabular-nums">
                  {products.length}
                </span>
                <span className="text-sm text-on-surface-variant">รายการที่แสดง</span>
              </div>
            </div>

            <div className="mt-8 flex flex-col justify-between gap-4 border-b border-outline-variant md:flex-row md:items-end">
              <div className="flex flex-wrap gap-x-6 gap-y-1" aria-label="ตัวกรองหมวดสินค้า">
                <CatalogFilter active={!selectedCategory} count={total} href={catalogUrl(null, 1, query)} label="ทั้งหมด" />
                {(Object.keys(categoryLabels) as ProductCategory[]).map((category) => (
                  <CatalogFilter
                    key={category}
                    active={selectedCategory === category}
                    count={countsByCategory[category]}
                    href={catalogUrl(category, 1, query)}
                    label={categoryLabels[category]}
                  />
                ))}
              </div>
              <Link
                className="inline-flex min-h-11 items-center gap-1.5 pb-2 text-xs font-medium text-primary transition-colors hover:text-primary-container hover:underline underline-offset-4"
                href="/contact"
              >
                ให้ทีมงานช่วยคัดเลือก <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-container px-gutter py-12 md:py-16">
          {query && <p className="mb-6 break-words">ผลค้นหา “{query}” · {matched} รายการ <Link href="/products" className="underline">ล้างคำค้น</Link></p>}
          <ProductGrid products={products} startIndex={(page - 1) * pageSize} />
          {pages > 1 && (
            <nav aria-label="หน้าสินค้า" className="mt-10 flex items-center justify-center gap-4 text-sm">
              {page > 1 && <Link className="py-4 underline" href={catalogUrl(selectedCategory, page - 1, query)}>ก่อนหน้า</Link>}
              <span>หน้า {page} จาก {pages}</span>
              {page < pages && <Link className="py-4 underline" href={catalogUrl(selectedCategory, page + 1, query)}>ถัดไป</Link>}
            </nav>
          )}
        </section>
      </main>

      <SiteFooter variant="product" />
    </div>
  );
}
