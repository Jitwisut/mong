import type { CatalogProduct } from "./catalog-data";
import { ProductCard } from "./product-card";

interface ProductGridProps {
  products: CatalogProduct[];
  emptyMessage?: string;
  startIndex?: number;
}

export function ProductGrid({
  products,
  emptyMessage = "ยังไม่มีรายการในหมวดนี้",
  startIndex = 0,
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="border-y border-outline-variant py-16 text-center">
        <p className="font-headline-md text-headline-md text-on-surface">{emptyMessage}</p>
        <p className="mt-2 text-sm text-on-surface-variant">สามารถสอบถามรายการล่าสุดหรือนัดชมของจริงกับทีมงานได้โดยตรง</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          lotNumber={startIndex + index + 1}
          priority={index < 3}
          product={product}
        />
      ))}
    </div>
  );
}
