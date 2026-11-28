import Link from "next/link";
import { siteConfig } from "@/config/site";
import CatalogToolbar from "@/components/products/CatalogToolbar";
import ProductCard from "@/components/products/ProductCard";
import { StarIcon } from "@/components/site/icons";
import type { ProductCardProduct } from "@/types/product";

export default function ProductCatalog({ products }: { products: ProductCardProduct[] }) {
  return (
    <section id="products" className="py-24 sm:py-32 px-6 sm:px-12 bg-[#F2EDE4] border-t border-[#DFD8CC]">
      <div className="max-w-7xl mx-auto">
        <div className="text-center relative mb-12 sm:mb-16">
          <h2 className="text-5xl sm:text-7xl md:text-8xl font-serif text-[#DFD8CB] tracking-tight uppercase select-none leading-none flex items-center justify-center">
            <span>OUR</span>
            <StarIcon className="inline-block text-[#D0C7B7] mx-3 sm:mx-6" style={{ width: 32, height: 32 }} />
            <span>PRODUCTS</span>
          </h2>
          <div className="relative mt-4 sm:mt-6 flex flex-col items-center">
            <span className="text-xs uppercase tracking-[0.35em] font-sans font-semibold text-[#665D50] bg-[#F2EDE4] px-4 py-0.5">
              The Celestial Haute Joaillerie Catalogue
            </span>
            <p className="text-sm text-[#7D7364] max-w-md mt-2 font-sans font-light">
              Each piece is individually hallmarked and accompanied by our bespoke gemological dossier.
            </p>
          </div>
        </div>

        <CatalogToolbar count={products.length} />

        {products.length === 0 ? (
          <div className="rounded-3xl border border-[#DDD5C7] bg-[#F9F7F3] px-6 py-16 text-center">
            <p className="font-serif text-3xl text-[#201E1C]">No creations are available right now.</p>
            <p className="mt-3 font-sans text-xs text-[#7D7364]">
              The catalogue will appear here as soon as pieces are published.
            </p>
            <Link
              href={siteConfig.routes.contact}
              className="mt-6 inline-block rounded-full bg-[#201E1C] px-6 py-3 font-sans text-[10px] uppercase tracking-[0.18em] text-[#FAF8F5]"
            >
              Contact the maison
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
