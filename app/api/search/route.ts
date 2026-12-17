import { getCatalogPage } from "../../../lib/catalog-repository";
import { categoryLabels } from "../../../components/catalog-data";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!query || query.length > 120) return Response.json([], { status: 400 });
  try {
    const { products } = await getCatalogPage(null, 1, 8, query);
    return Response.json(products.map(item => ({
      label: item.name,
      description: categoryLabels[item.category] + " · " + item.shortDescription,
      href: "/products/" + encodeURIComponent(item.slug),
    })));
  } catch {
    return Response.json([], { status: 503 });
  }
}
