import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductDetailActions from "@/components/products/ProductDetailActions";
import ProductGrid from "@/components/products/ProductGrid";
import RingSizeGuide from "@/components/products/RingSizeGuide";
import PageShell from "@/components/site/PageShell";
import { siteConfig } from "@/config/site";
import { getAllProducts, getProductBySlug } from "@/lib/products";
import { formatCompactMoney } from "@/lib/utils";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  return {
    title: product ? `${product.name} | ${siteConfig.brand.name}` : `Creation | ${siteConfig.brand.name}`,
    description: product?.description
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const category = siteConfig.categoryLinks.find((item) => item.slug === product.categorySlug);
  const related = getAllProducts()
    .filter((item) => item.categorySlug === product.categorySlug && item.slug !== product.slug)
    .slice(0, 4);

  return (
    <PageShell eyebrow={product.categoryName} title={product.name} breadcrumb={product.name} wide>
      <div className="grid gap-12 lg:grid-cols-2">
        <div className="relative aspect-square w-full overflow-hidden rounded-none border border-[#E3DDD2] bg-[#EBE5DB]">
          <Image
            src={product.image}
            alt={product.name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>

        <div className="flex flex-col">
          <div className="flex flex-col items-start gap-1">
            {product.isNew ? (
              <span className="product-tag bg-[#201E1C] text-[#FAF8F5]">
                New
              </span>
            ) : null}
            {product.isBestseller ? (
              <span className="product-tag bg-[#877864] text-[#FDFCF9]">
                Bestseller
              </span>
            ) : null}
          </div>

          <p className="mt-6 font-sans text-xs leading-relaxed text-[#665D50] sm:text-sm">{product.description}</p>

          <div className="mt-8 flex items-baseline gap-3 border-y border-[#E3DDD2] py-6">
            <span className="font-qilgabe text-3xl font-semibold price-spacing text-[#1F1D1A]">
              {formatCompactMoney(product.price)}
            </span>
            {product.compareAtPrice ? (
              <span className="text-sm price-spacing text-[#9E9587] line-through">
                {formatCompactMoney(product.compareAtPrice)}
              </span>
            ) : null}
          </div>

          <ProductDetailActions product={product} />

          {product.categorySlug === "rings" ? <RingSizeGuide /> : null}

          <div className="mt-10">
            <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">The details</h2>
            <ul className="mt-4 space-y-2 border-t border-[#E3DDD2] pt-4 font-sans text-xs leading-relaxed text-[#665D50]">
              {product.specs.map((spec) => (
                <li key={spec}>{spec}</li>
              ))}
              <li>Complimentary insured shipping on every order.</li>
            </ul>
          </div>

          {category ? (
            <Link
              href={category.href}
              className="mt-8 self-start font-sans text-[10px] uppercase tracking-[0.18em] text-[#201E1C] underline underline-offset-4"
            >
              More from {category.label}
            </Link>
          ) : null}
        </div>
      </div>

      {related.length > 0 ? (
        <section className="mt-20">
          <h2 className="mb-8 font-serif text-display font-medium uppercase tracking-[0.08em] text-[#201E1C]">
            You may also like
          </h2>
          <ProductGrid products={related} />
        </section>
      ) : null}
    </PageShell>
  );
}
