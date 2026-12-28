import { absolute, pageMeta, store, StructuredData } from "../lib/seo";
import Image from "next/image";
import Link from "next/link";
import { categoryLabels, type ProductCategory } from "../components/catalog-data";
import { productSpecs } from "../components/product-fields";
import { ProductGrid } from "../components/product-grid";
import { PublicNav } from "../components/public-nav";
import { categories, shopContact, shopGallery } from "../components/site-data";
import { SiteFooter } from "../components/site-footer";
import { getCatalogPage } from "../lib/catalog-repository";

export const dynamic = "force-dynamic";

export const metadata = pageMeta("/", "KORN & COINS · กร เหรียญทองคำ | ทองคำ เหรียญ พระเครื่อง เครื่องประดับ และนาฬิกา",
  "รับซื้อ ขาย ประเมิน และตรวจสอบทองคำ เหรียญ ธนบัตร พระเครื่อง เครื่องประดับ และนาฬิกาหรูที่พันธุ์ทิพย์ งามวงศ์วาน ชั้น 7");

const categoryKeyById: Record<number, ProductCategory> = {
  1: "gold",
  2: "coins",
  3: "amulets",
  4: "jewelry",
  5: "watches",
};

const housePrinciples = [
  {
    index: "01",
    title: "ตรวจองค์จริงทุกชิ้น",
    detail: "ดูรายละเอียดเนื้อหา พิมพ์ทรง ชุดกล่อง และใบรับประกันร่วมกันก่อนตกลงซื้อขาย",
  },
  {
    index: "02",
    title: "รับซื้อ–ฝากขายโปร่งใส",
    detail: "ประเมินตามสภาพและราคาตลาดปัจจุบัน คุยรายละเอียดตรงกับทีมงานหน้าร้าน",
  },
  {
    index: "03",
    title: "นัดชมได้ที่หน้าร้านชั้น 7",
    detail: `${shopContact.addressPlace} ${shopContact.hoursLabel}`,
  },
];

export default async function HomePage() {
  const { products, countsByCategory: categoryCounts, total } = await getCatalogPage(null, 1, 7);
  const [spotlightProduct, ...gridFeaturedProducts] = products;
  const spotlightSpecs = spotlightProduct ? productSpecs(spotlightProduct) : [];
  const spotlightSpec = spotlightSpecs.find(spec => spec.key === "material") ?? spotlightSpecs[0];

  // จัดลำดับหมวดเด่น 2 หมวดใหญ่ด้านบน และอีก 3 หมวดรองด้านล่างให้มีจังหวะแบบหน้าหนังสือ
  const leadCategories = categories.slice(1, 3); // เหรียญ,ธนบัตร & พระเครื่อง
  const secondaryCategories = [categories[4], categories[3], categories[0]]; // นาฬิกา, เครื่องประดับ, ทองคำ

  return (
    <div className="min-h-screen bg-background text-on-background antialiased">
      <StructuredData nodes={[store, { "@type": "WebSite", "@id": absolute("/#website"), url: absolute("/"), name: store.name, alternateName: store.alternateName, inLanguage: "th", publisher: { "@id": store["@id"] } }]} />
      <PublicNav active="home" mobileMenu />

      <main>
        {/* 1. Opening Editorial Spread */}
        <section className="border-b border-outline-variant bg-surface">
          <div className="mx-auto max-w-container px-gutter py-10 md:py-16 lg:py-20">
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="order-2 flex flex-col lg:order-1 lg:col-span-5 lg:pt-2">
                <p className="inline-flex items-center gap-2 text-xs font-medium text-primary">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
                  กร เหรียญทองคำ · พันธุ์ทิพย์ งามวงศ์วาน ชั้น 7
                </p>

                <h1 className="mt-4 font-display-lg text-display-lg-mobile text-on-surface md:text-display-lg">
                  คุณค่าที่กาลเวลาไม่อาจลดทอน
                </h1>

                <p className="mt-5 max-w-md font-body-lg text-body-lg text-on-surface-variant">
                  ร้านรับซื้อ ขาย และประเมินทองคำ เหรียญกษาปณ์ ธนบัตร พระเครื่อง เครื่องประดับโบราณ และนาฬิกาหรู คัดสรรและตรวจสอบองค์จริงโดยคุณกรและทีมงาน
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link className="btn-primary" href="/products">
                    เลือกชมแคตตาล็อก <span aria-hidden="true">→</span>
                  </Link>
                  <Link className="btn-ghost" href="/contact">
                    นัดเข้าชมหน้าร้าน
                  </Link>
                </div>

                <div className="mt-10 grid grid-cols-1 gap-5 border-t border-outline-variant pt-7 sm:grid-cols-3 lg:grid-cols-1 lg:gap-4">
                  {housePrinciples.map((item) => (
                    <div key={item.index} className="grid grid-cols-[28px_1fr] items-baseline gap-3">
                      <span className="font-latin-serif italic text-base font-semibold text-primary-fixed-dim tabular-nums">
                        {item.index}
                      </span>
                      <div>
                        <p className="font-body-md text-sm font-semibold text-on-surface">{item.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-on-surface-variant">{item.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <figure className="order-1 lg:order-2 lg:col-span-7">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-container lg:aspect-[5/4]">
                  <Image
                    priority
                    fill
                    className="object-cover object-center"
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    src="/images/shop-owner-front.jpg"
                    alt="คุณกร เจ้าของร้าน KORN & COINS กับถาดเหรียญทองคำและพระเครื่องสะสมที่หน้าร้าน"
                  />
                </div>
                <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-3 text-xs text-ink-faint">
                  <span>คุณกร ณ โต๊ะคัดสรรเหรียญทองคำและพระเครื่องหน้าร้าน</span>
                  <span>{shopContact.addressPlace} {shopContact.addressFloor}</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* 2. Asymmetric Department Index */}
        <section id="categories" className="mx-auto max-w-container px-gutter py-14 md:py-20">
          <div className="mb-10 flex flex-col justify-between gap-4 border-b border-outline-variant pb-5 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium text-primary-fixed-dim">หมวดหมู่สะสม</p>
              <h2 className="mt-1.5 font-headline-lg text-headline-lg text-on-surface">เลือกชมตามประเภทชิ้นงาน</h2>
            </div>
            <Link
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary transition-colors hover:text-primary-container hover:underline underline-offset-4 tabular-nums"
              href="/products"
            >
              ดูทั้งหมด {total} รายการ <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {leadCategories.map((category, idx) => {
              const key = categoryKeyById[category.id];
              const count = categoryCounts[key] ?? 0;

              return (
                <Link key={category.id} className="group block" href={category.href}>
                  <div className="relative aspect-[16/10] overflow-hidden bg-surface-container">
                    <Image
                      fill
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                      sizes="(min-width: 768px) 48vw, 100vw"
                      src={category.image}
                      alt={category.alt}
                    />
                  </div>
                  <div className="flex items-baseline justify-between gap-4 pt-4">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-latin-serif italic text-base text-primary-fixed-dim tabular-nums">
                        0{idx + 1}
                      </span>
                      <h3 className="font-headline-md text-[22px] text-on-surface transition-colors group-hover:text-primary">
                        {category.name}
                      </h3>
                    </div>
                    <span className="shrink-0 text-xs text-ink-faint tabular-nums">{count} รายการ</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-on-surface-variant">{category.description}</p>
                </Link>
              );
            })}
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 border-t border-outline-variant pt-10 md:grid-cols-3">
            {secondaryCategories.map((category, idx) => {
              const key = categoryKeyById[category.id];
              const count = categoryCounts[key] ?? 0;

              return (
                <Link key={category.id} className="group block" href={category.href}>
                  <div className="relative aspect-[4/3] overflow-hidden bg-surface-container">
                    <Image
                      fill
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                      sizes="(min-width: 768px) 31vw, 100vw"
                      src={category.image}
                      alt={category.alt}
                    />
                  </div>
                  <div className="flex items-baseline justify-between gap-4 pt-4">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-latin-serif italic text-base text-primary-fixed-dim tabular-nums">
                        0{idx + 3}
                      </span>
                      <h3 className="font-headline-md text-headline-md text-on-surface transition-colors group-hover:text-primary">
                        {category.name}
                      </h3>
                    </div>
                    <span className="shrink-0 text-xs text-ink-faint tabular-nums">
                      {count > 0 ? `${count} รายการ` : "สอบถามราคา"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-on-surface-variant">{category.description}</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3. Spotlight Lot + Borderless Catalog Plates */}
        <section id="products" className="border-y border-outline-variant bg-surface-container-low py-14 md:py-20">
          <div className="mx-auto max-w-container px-gutter">
            <div className="mb-10 flex flex-col justify-between gap-4 border-b border-outline-variant pb-5 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-medium text-primary">รายการคัดสรรประจำหน้าร้าน</p>
                <h2 className="mt-1.5 font-headline-lg text-headline-lg text-on-surface">แคตตาล็อกของสะสมล่าสุด</h2>
              </div>
              <Link
                className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary transition-colors hover:text-primary-container hover:underline underline-offset-4"
                href="/products"
              >
                เปิดดูแคตตาล็อกทั้งหมด <span aria-hidden="true">→</span>
              </Link>
            </div>

            {spotlightProduct ? (
              <article className="group grid grid-cols-1 items-center gap-8 pb-12 lg:grid-cols-12 lg:gap-12">
                <Link
                  className="relative aspect-[4/3] w-full overflow-hidden bg-surface-container lg:col-span-7 lg:aspect-[16/10]"
                  href={`/products/${spotlightProduct.slug}`}
                  aria-label={`ดูรายละเอียด ${spotlightProduct.name}`}
                >
                  <Image
                    fill
                    priority
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    src={spotlightProduct.image}
                    alt={spotlightProduct.name}
                  />
                </Link>
                <div className="flex flex-col lg:col-span-5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="flex items-center gap-2 text-ink-faint">
                      <span className="font-latin-serif italic text-[15px] font-medium text-primary-fixed-dim">No. 01</span>
                      <span>·</span>
                      <span>{categoryLabels[spotlightProduct.category]}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
                      {spotlightProduct.status}
                    </span>
                  </div>
                  <Link href={`/products/${spotlightProduct.slug}`} className="mt-3 block">
                    <h3 className="font-headline-lg text-[26px] leading-snug text-on-surface transition-colors group-hover:text-primary md:text-headline-lg">
                      {spotlightProduct.name}
                    </h3>
                  </Link>
                  <p className="mt-3 font-body-md text-on-surface-variant">{spotlightProduct.shortDescription}</p>
                  <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-outline-variant py-4 text-sm">
                    {spotlightSpec ? (
                      <div>
                        <dt className="text-xs text-ink-faint">{spotlightSpec.label}</dt>
                        <dd className="mt-0.5 font-medium text-on-surface">{spotlightSpec.value}</dd>
                      </div>
                    ) : null}
                    <div>
                      <dt className="text-xs text-ink-faint">ราคาอ้างอิง</dt>
                      <dd className="mt-0.5 font-semibold text-primary tabular-nums">{spotlightProduct.price}</dd>
                    </div>
                  </dl>
                  <div className="mt-6">
                    <Link
                      className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary transition-colors hover:text-primary-container hover:underline underline-offset-4"
                      href={`/products/${spotlightProduct.slug}`}
                    >
                      ชมรายละเอียดและสอบถามชิ้นนี้ <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </article>
            ) : null}

            {gridFeaturedProducts.length > 0 ? (
              <div className="border-t border-outline-variant pt-12">
                <ProductGrid products={gridFeaturedProducts} startIndex={1} />
              </div>
            ) : null}
          </div>
        </section>

        {/* 4. Storefront Photo Essay */}
        <section id="gallery" className="bg-surface py-14 md:py-20">
          <div className="mx-auto max-w-container px-gutter">
            <div className="grid grid-cols-1 items-end gap-8 border-b border-outline-variant pb-10 lg:grid-cols-12">
              <div className="flex items-center gap-5 lg:col-span-7">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-outline-variant bg-surface-dim sm:h-24 sm:w-24">
                  <Image fill sizes="96px" className="object-cover" src="/images/brand-logo.jpg" alt="โลโก้ KORN & COINS" />
                </div>
                <div>
                  <p className="text-xs font-medium text-primary-fixed-dim">เรื่องราวจากหน้าร้าน</p>
                  <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">
                    พื้นที่พูดคุยของคนรักของสะสม
                  </h2>
                </div>
              </div>
              <div className="lg:col-span-5">
                <p className="font-body-md text-on-surface-variant">
                  เราเชื่อว่าของสะสมที่ดีไม่ได้มีแค่ราคา แต่มีเรื่องราว ที่มา และความผูกพันของผู้คนอยู่ในทุกชิ้น แวะมาชมของจริงหรือนำมาปรึกษาที่ร้านได้เสมอ
                </p>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-12">
              {shopGallery.map((image, idx) => {
                const spanClass =
                  idx === 0
                    ? "lg:col-span-7"
                    : idx === 1
                      ? "lg:col-span-5"
                      : "lg:col-span-3";
                const ratioClass =
                  idx === 0
                    ? "aspect-[16/10]"
                    : idx === 1
                      ? "aspect-[4/3] lg:aspect-[11/10]"
                      : "aspect-[4/3]";

                return (
                  <figure key={image.id} className={spanClass}>
                    <div className={`relative w-full overflow-hidden bg-surface-container ${ratioClass}`}>
                      <Image
                        fill
                        className="object-cover"
                        sizes={idx < 2 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 24vw, (min-width: 640px) 48vw, 100vw"}
                        src={image.src}
                        alt={image.alt}
                      />
                    </div>
                    <figcaption className="mt-2.5 flex items-baseline gap-2.5 text-xs text-on-surface-variant">
                      <span className="font-latin-serif italic text-sm text-primary-fixed-dim tabular-nums">
                        0{idx + 1}
                      </span>
                      <span>{image.caption}</span>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter variant="home" />
    </div>
  );
}
