import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import ProductGrid from "@/components/products/ProductGrid";
import PageShell from "@/components/site/PageShell";
import { searchProducts } from "@/lib/products";

export const metadata: Metadata = {
  title: `Search | ${siteConfig.brand.name}`,
  description: `Find a ${siteConfig.brand.name} creation.`
};

interface SearchPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = typeof rawQuery === "string" ? rawQuery.trim().slice(0, 120) : "";
  const products = query ? searchProducts(query) : [];

  return (
    <PageShell
      eyebrow="Discover"
      title="Search"
      breadcrumb="Search"
      description="Search by piece, category, or a detail from the dossier."
    >
      <form action="/search" method="get" className="flex items-center gap-3 border-b border-[#201E1C] pb-3">
        <label htmlFor="search-query" className="font-sans text-[10px] uppercase tracking-[0.18em] text-[#8A8174]">
          Query
        </label>
        <input
          id="search-query"
          type="search"
          name="q"
          defaultValue={query}
          maxLength={120}
          autoComplete="off"
          placeholder="Rings, pendants, high jewelry..."
          className="w-full bg-transparent font-sans text-sm text-[#201E1C] outline-hidden placeholder:text-[#8A8174]"
        />
        <button
          type="submit"
          className="rounded-none bg-[#201E1C] px-5 py-2 font-sans text-[10px] uppercase tracking-[0.16em] text-[#FAF8F5]"
        >
          Search
        </button>
      </form>

      <p className="mt-8 font-sans text-[11px] uppercase tracking-[0.18em] text-[#8A8174]">
        {query ? `${products.length} ${products.length === 1 ? "result" : "results"} for "${query}"` : "Enter a query to see results."}
      </p>

      {query ? (
        <div className="mt-6">
          <ProductGrid products={products} emptyMessage={`No creations matched "${query}". Try a collection name.`} />
        </div>
      ) : null}
    </PageShell>
  );
}
