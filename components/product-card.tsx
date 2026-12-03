import Image from "next/image";
import Link from "next/link";
import type { CatalogProduct } from "./catalog-data";
import { WishlistToggle } from "./wishlist";

function formatLot(num: number) {
  return `No. ${String(num).padStart(2, "0")}`;
}

/**
 * แผ่นแคตตาล็อกสไตล์หนังสือประมูล (Borderless Museum Plate)
 * ไม่ใช้กรอบแข็ง เงาเด้ง หรือป้ายทับรูป เพื่อให้ตัวเหรียญ พระ และนาฬิกาเด่นเต็มตา
 */
export function ProductCard({
  product,
  priority = false,
  lotNumber,
}: {
  product: CatalogProduct;
  priority?: boolean;
  lotNumber?: number;
}) {
  const hasVideo = product.gallery.some((item) => item.kind === "video");

  return (
    <article className="group flex h-full flex-col">
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-container">
        <Link className="absolute inset-0 z-0" href={`/products/${product.slug}`} aria-label={`ดูรายละเอียด ${product.name}`}>
          <Image
            priority={priority}
            fill
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
            sizes="(min-width: 1280px) 28vw, (min-width: 768px) 33vw, 100vw"
            src={product.image}
            alt={product.name}
          />
        </Link>
        <div className="pointer-events-none absolute right-2.5 top-2.5 z-10">
          <WishlistToggle
            item={product}
            showLabel={false}
            className="pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-lowest/90 text-on-surface-variant transition-colors hover:bg-surface-container-lowest hover:text-primary"
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col pt-4">
        <div className="flex items-center justify-between gap-3 text-xs">
          <p className="flex min-w-0 items-center gap-2 text-ink-faint">
            {lotNumber !== undefined ? (
              <span className="font-latin-serif italic text-[14px] font-medium text-primary-fixed-dim tabular-nums shrink-0">
                {formatLot(lotNumber)}
              </span>
            ) : null}
            <span className="truncate">{product.eyebrow}</span>
          </p>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-on-surface-variant">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />
            {product.status}
          </span>
        </div>

        <Link href={`/products/${product.slug}`} className="mt-2 block">
          <h3 className="font-headline-md text-headline-md text-on-surface transition-colors group-hover:text-primary">
            {product.name}
          </h3>
        </Link>

        <p className="mb-5 mt-2 line-clamp-2 font-body-md text-sm leading-relaxed text-on-surface-variant">
          {product.shortDescription}
        </p>

        <div className="mt-auto flex items-baseline justify-between gap-3 border-t border-outline-variant pt-3.5">
          <div className="flex items-center gap-2.5">
            <span className="font-body-md text-[15px] font-semibold text-on-surface tabular-nums">
              {product.price}
            </span>
            {hasVideo ? (
              <span className="border-l border-outline-variant pl-2.5 text-xs text-primary-fixed-dim">มีคลิป</span>
            ) : null}
          </div>
          <Link
            className="-my-2 inline-flex min-h-11 items-center gap-1 py-2 text-xs font-medium text-primary transition-colors hover:text-primary-container hover:underline underline-offset-4"
            href={`/products/${product.slug}`}
          >
            ดูรายละเอียด <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
