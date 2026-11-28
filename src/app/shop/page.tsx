import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import CatalogToolbar from "@/components/products/CatalogToolbar";
import ProductGrid from "@/components/products/ProductGrid";
import PageShell from "@/components/site/PageShell";
import {
  getAllProducts,
  getProductsByMetal,
  isProductMetal,
  isProductSort,
  sortProducts
} from "@/lib/products";

export const metadata: Metadata = {
  title: `Shop | ${siteConfig.brand.name}`,
  description: `Explore the complete ${siteConfig.brand.name} fine jewelry collection.`
};

interface ShopPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const sortParam = firstValue(params.sort);
  const metalParam = firstValue(params.metal);
  const sort = isProductSort(sortParam) ? sortParam : "featured";
  const metal = isProductMetal(metalParam) ? metalParam : null;

  const products = sortProducts(metal ? getProductsByMetal(metal) : getAllProducts(), sort);

  return (
    <PageShell
      eyebrow="The collection"
      title="Shop"
      description="Handcrafted pieces for everyday rituals and once-in-a-lifetime moments."
      breadcrumb="Shop"
      wide
    >
      <CatalogToolbar count={products.length} sort={sort} />
      <ProductGrid products={products} />
    </PageShell>
  );
}
