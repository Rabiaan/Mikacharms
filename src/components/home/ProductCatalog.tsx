import ProductCatalogTabs from "@/components/home/ProductCatalogTabs";
import { StarIcon } from "@/components/site/icons";
import type { ProductCatalogTab } from "@/types/product";

export default function ProductCatalog({ tabs }: { tabs: ProductCatalogTab[] }) {
  return (
    <section id="products" className="scroll-mt-24 py-24 sm:py-32 px-6 sm:px-12 bg-[#F2EDE4] border-t border-[#DFD8CC]">
      <div className="max-w-7xl mx-auto">
        <div className="text-center relative mb-12 sm:mb-16">
          <h2 className="text-section font-serif text-[#DFD8CB] tracking-tight uppercase select-none leading-none flex items-center justify-center">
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

        <ProductCatalogTabs tabs={tabs} />
      </div>
    </section>
  );
}
