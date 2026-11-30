import { permanentRedirect } from "next/navigation";
import { isProductCategory } from "../../../components/catalog-data";

type LegacyCatalogPageProps = {
  searchParams: Promise<{ category?: string | string[] }>;
};

export default async function LegacyCatalogRedirectPage({ searchParams }: LegacyCatalogPageProps) {
  const params = await searchParams;
  const rawCategory = Array.isArray(params.category) ? params.category[0] : params.category;

  if (isProductCategory(rawCategory)) {
    permanentRedirect(`/products?category=${rawCategory}`);
  }

  permanentRedirect("/products");
}
