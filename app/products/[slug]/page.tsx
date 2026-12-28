import { absolute, breadcrumbs, pageMeta, productOffer, productPath, StructuredData } from "../../../lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categoryLabels } from "../../../components/catalog-data";
import { Icon } from "../../../components/icons";
import { productSpecs } from "../../../components/product-fields";
import { ProductActions } from "../../../components/product-actions";
import { ProductGallery } from "../../../components/product-gallery";
import { ProductGrid } from "../../../components/product-grid";
import { PublicNav } from "../../../components/public-nav";
import { SiteFooter } from "../../../components/site-footer";
import { getCatalogProductBySlug, getRelatedCatalogProducts } from "../../../lib/catalog-repository";

export const dynamic = "force-dynamic";

type ProductDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getCatalogProductBySlug(slug);

  if (!product) {
    return { title: "ไม่พบสินค้า | KORN & COINS" };
  }

  const summary = product.shortDescription.trim();
  const description = summary.length >= 40 ? summary
    : `${[product.name, summary].filter(Boolean).join(" ")} หมวด${categoryLabels[product.category]} ${product.price} ดูรายละเอียดและนัดชมของจริงที่ร้าน KORN & COINS พันธุ์ทิพย์ งามวงศ์วาน`;
  return pageMeta(productPath(product.slug), product.name + " | KORN & COINS", description, product.image);
}

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { slug } = await params;
  const product = await getCatalogProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = await getRelatedCatalogProducts(product);
  // ไม่แสดงข้อความสั้นซ้ำ ถ้าเป็นประโยคเดียวกับต้นรายละเอียด
  const showSummary = !product.description.replace(/\s+/g, " ").startsWith(product.shortDescription.replace(/…$/, ""));

  return (
    <div className="min-h-screen flex flex-col bg-background font-body-md text-on-background">
      <StructuredData nodes={[
        { "@type": "Product", name: product.name, description: product.shortDescription || product.description || undefined, image: absolute(product.image),
          url: absolute(productPath(product.slug)), category: categoryLabels[product.category], sku: product.id,
          offers: productOffer(product.price, productPath(product.slug)) },
        breadcrumbs(["หน้าแรก", "/"], [categoryLabels[product.category], "/products?category=" + product.category],
          [product.name, productPath(product.slug)]),
      ]} />
      <PublicNav active={product.category} variant="product" mobileMenu />

      <main className="flex-grow">
        <div className="mx-auto w-full max-w-container px-gutter pt-6 pb-4">
          <nav aria-label="ตำแหน่งหน้าปัจจุบัน" className="flex flex-wrap items-center gap-2 text-xs text-ink-faint">
            <Link className="inline-flex min-h-9 items-center transition-colors hover:text-primary" href="/">หน้าแรก</Link>
            <span aria-hidden="true">/</span>
            <Link
              className="inline-flex min-h-9 items-center transition-colors hover:text-primary"
              href={`/products?category=${product.category}`}
            >
              {categoryLabels[product.category]}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate text-on-surface">{product.name}</span>
          </nav>
        </div>

        <section className="mx-auto w-full max-w-container px-gutter pb-14 md:pb-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
            <ProductGallery key={product.id} images={product.gallery} title={product.name} />

            <div className="flex flex-col lg:col-span-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-4 text-xs">
                <span className="text-ink-faint">{product.eyebrow}</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-on-surface">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
                  {product.status}
                </span>
              </div>

              <h1 className="mt-5 font-display-lg text-[30px] leading-snug text-on-surface xl:text-[38px]">
                {product.name}
              </h1>
              {showSummary ? <p className="mt-3 font-body-lg text-body-lg text-on-surface-variant">{product.shortDescription}</p> : null}

              <div className="mt-7 border-t border-outline-variant pt-5">
                <p className="text-xs text-ink-faint">ราคาอ้างอิง</p>
                <p className="mt-1 font-headline-lg text-headline-lg text-primary tabular-nums">{product.price}</p>
                <p className="mt-1 text-xs text-on-surface-variant">ราคาขึ้นอยู่กับรุ่น สภาพ และผลการตรวจสอบองค์จริง</p>
              </div>

              <dl className="my-7 divide-y divide-outline-variant border-y border-outline-variant text-sm">
                <ProductSpec label="หมวดหมู่" value={categoryLabels[product.category]} />
                {productSpecs(product).map(spec => <ProductSpec key={spec.key} label={spec.label} value={spec.value} />)}
              </dl>

              {product.description ? (
                <p className="mb-7 whitespace-pre-line font-body-md leading-relaxed text-on-surface-variant">{product.description}</p>
              ) : null}

              <ProductActions key={product.id} product={product} />

              <div className="mt-8 space-y-3 border-t border-outline-variant pt-6 text-sm text-on-surface-variant">
                <div className="flex items-start gap-3">
                  <Icon name="shield-check" size={18} className="mt-0.5 shrink-0 text-tertiary" />
                  <p>{product.provenance}</p>
                </div>
                <div className="flex items-start gap-3">
                  <Icon name="truck" size={18} className="mt-0.5 shrink-0 text-primary-fixed-dim" />
                  <p>จัดส่งทั่วประเทศ พร้อมแพ็กสินค้าอย่างเหมาะสมกับของสะสม หรือนัดชมองค์จริงที่หน้าร้านชั้น 7</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {relatedProducts.length > 0 ? (
          <section className="border-t border-outline-variant bg-surface-container-low py-14 md:py-16">
            <div className="mx-auto w-full max-w-container px-gutter">
              <div className="mb-10 flex flex-col justify-between gap-3 border-b border-outline-variant pb-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-medium text-primary-fixed-dim">เลือกชมต่อ</p>
                  <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">รายการใกล้เคียง</h2>
                </div>
                <Link
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary hover:underline underline-offset-4"
                  href={`/products?category=${product.category}`}
                >
                  ดู{categoryLabels[product.category]}ทั้งหมด <span aria-hidden="true">→</span>
                </Link>
              </div>
              <ProductGrid products={relatedProducts} />
            </div>
          </section>
        ) : null}
      </main>

      <SiteFooter variant="product" />
    </div>
  );
}

function ProductSpec({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[110px_1fr] gap-4 py-3">
      <dt className="text-xs text-ink-faint">{label}</dt>
      <dd className="font-medium text-on-surface">{value}</dd>
    </div>
  );
}
