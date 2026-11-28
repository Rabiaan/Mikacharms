import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductGrid from "@/components/products/ProductGrid";
import PageShell from "@/components/site/PageShell";
import { siteConfig } from "@/config/site";
import { getProductsByCategory } from "@/lib/products";

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return siteConfig.categoryLinks.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: CollectionPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = siteConfig.categoryLinks.find((item) => item.slug === slug);
  return {
    title: category ? `${category.label} | ${siteConfig.brand.name}` : `Collection | ${siteConfig.brand.name}`,
    description: category ? `Explore ${siteConfig.brand.name} ${category.label.toLowerCase()} creations.` : undefined
  };
}

export default async function CollectionPage({ params }: CollectionPageProps) {
  const { slug } = await params;
  const category = siteConfig.categoryLinks.find((item) => item.slug === slug);
  if (!category) {
    notFound();
  }

  const products = getProductsByCategory(category.slug);

  return (
    <PageShell
      eyebrow="Collections"
      title={category.label}
      description={category.alt}
      breadcrumb={category.label}
      wide
    >
      <nav aria-label="Other collections" className="mb-10 flex flex-wrap gap-2">
        {siteConfig.categoryLinks.map((item) => (
          <Link
            key={item.slug}
            href={item.href}
            className={`rounded-none border px-4 py-2 font-sans text-[10px] uppercase tracking-[0.16em] transition-colors ${
              item.slug === category.slug
                ? "border-[#201E1C] bg-[#201E1C] text-[#FAF8F5]"
                : "border-[#D8D0C3] text-[#4A443C] hover:border-[#201E1C]"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <ProductGrid
        products={products}
        emptyMessage={`The ${category.label} selection is being prepared. Browse all creations in the shop.`}
      />
    </PageShell>
  );
}
