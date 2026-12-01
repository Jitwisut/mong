import type { Metadata } from "next";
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
import { getCatalogProducts } from "../../lib/catalog-repository";

type CatalogPageProps = {
  searchParams: Promise<{ category?: string | string[] }>;
};

function readCategory(value: string | string[] | undefined): ProductCategory | null {
  const category = Array.isArray(value) ? value[0] : value;
  return isProductCategory(category) ? category : null;
}

export async function generateMetadata({ searchParams }: CatalogPageProps): Promise<Metadata> {
  const params = await searchParams;
  const category = readCategory(params.category);
  const title = category ? `${categoryLabels[category]} | KORN & COINS` : "แคตตาล็อกสินค้า | KORN & COINS";

  return {
    title,
    description: category ? categoryDescriptions[category] : "เลือกชมทองคำ เหรียญ ธนบัตร พระเครื่อง เครื่องประดับ และนาฬิกาหลายรายการจาก KORN & COINS",
  };
}

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const params = await searchParams;
  const selectedCategory = readCategory(params.category);
  const catalogProducts = await getCatalogProducts();
  const products = selectedCategory
    ? catalogProducts.filter((product) => product.category === selectedCategory)
    : catalogProducts;

  const countsByCategory = catalogProducts.reduce<Record<ProductCategory, number>>(
    (counts, product) => {
      counts[product.category] = (counts[product.category] ?? 0) + 1;
      return counts;
    },
    { gold: 0, coins: 0, amulets: 0, jewelry: 0, watches: 0 },
  );

  const heading = selectedCategory ? categoryLabels[selectedCategory] : "แคตตาล็อกทั้งหมด";
  const intro = selectedCategory
    ? categoryDescriptions[selectedCategory]
    : "รวมทองคำ เหรียญกษาปณ์ ธนบัตร พระเครื่อง เครื่องประดับ และนาฬิกาหรู พร้อมรายละเอียดสำหรับสอบถามและนัดตรวจองค์จริงที่ร้าน";

  return (
    <div className="min-h-screen flex flex-col bg-background font-body-md text-on-background">
      <PublicNav active={selectedCategory} searchProducts={catalogProducts} variant="product" mobileMenu />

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
                <CatalogFilter active={!selectedCategory} count={catalogProducts.length} href="/products" label="ทั้งหมด" />
                {(Object.keys(categoryLabels) as ProductCategory[]).map((category) => (
                  <CatalogFilter
                    key={category}
                    active={selectedCategory === category}
                    count={countsByCategory[category]}
                    href={`/products?category=${category}`}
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
          <ProductGrid products={products} />
        </section>
      </main>

      <SiteFooter variant="product" />
    </div>
  );
}
