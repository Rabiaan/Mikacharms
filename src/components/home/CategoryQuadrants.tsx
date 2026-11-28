import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import CategoryQuickAdd from "@/components/products/CategoryQuickAdd";
import { EyeIcon, StarIcon } from "@/components/site/icons";
import type { CategoryHighlight } from "@/types/product";

const starStyles: Record<number, { className: string; size: number }> = {
  0: { className: "absolute inset-0 m-auto", size: 18 },
  2: { className: "absolute top-1 right-1", size: 12 },
  3: { className: "absolute top-1 left-2", size: 14 },
  5: { className: "absolute -top-1 right-1", size: 14 },
  7: { className: "absolute inset-0 m-auto", size: 15 },
  8: { className: "absolute inset-0 m-auto", size: 18 },
  9: { className: "absolute top-1 right-1", size: 12 }
};

function StarLetter({ letter, index }: { letter: string; index: number }) {
  const star = starStyles[index];
  if (!star) return <span>{letter}</span>;
  return (
    <span className="relative inline-flex items-center justify-center">
      <span>{letter}</span>
      <StarIcon
        className={`inline-block text-[#C8BDA9] ${star.className}`}
        style={{ width: star.size, height: star.size }}
      />
    </span>
  );
}

function CategoriesWordmark() {
  const letters = ["O", "U", "R", "C", "A", "T", "E", "G", "O", "R", "I", "E", "S"];
  return (
    <h2 className="font-serif text-[12vw] sm:text-[9vw] md:text-[7.5vw] lg:text-[6vw] tracking-[0.06em] text-white leading-none uppercase select-none flex items-center justify-center flex-wrap">
      {letters.map((letter, index) => (
        <span key={`${letter}-${index}`}>
          <StarLetter letter={letter} index={index} />
          {index === 2 ? <span className="mx-3 sm:mx-6 text-[#C2B5A0] font-light">✦</span> : null}
        </span>
      ))}
    </h2>
  );
}

export default function CategoryQuadrants({ categories }: { categories: CategoryHighlight[] }) {
  return (
    <section id="our-categories" className="relative bg-[#CDC1B2] text-[#1E1B18] overflow-hidden">
      <div className="pt-16 pb-10 sm:pt-20 sm:pb-12 px-6 bg-[#CDC1B2] text-center border-t border-b border-[#E7DFC5]/60">
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center">
          <CategoriesWordmark />
          <div className="mt-3 flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-[#827768] font-sans font-medium">
            <span>High Jewelry Collections</span>
            <span className="text-[#B5A997]">✦</span>
            <span>Ethically Forged in 18K Solid Gold</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 bg-[#D1C7BA] gap-[1px]">
        {categories.map((category) => (
          <article
            key={category.label}
            className="relative group bg-[#D5CBBD] hover:bg-[#CDC1B2] transition-colors duration-500 flex flex-col justify-between p-6 sm:p-10 md:p-12 min-h-[460px] sm:min-h-[540px] md:min-h-[580px] lg:min-h-[640px] overflow-hidden"
          >
            <Link
              href={category.href}
              aria-label={`Explore ${category.label} collection`}
              className="absolute inset-0 z-10"
            />

            <div className="relative z-20 w-full mb-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#FAF8F5]/60 group-hover:border-[#FFFFFF] transition-colors">
                <div className="flex items-center gap-2 font-qilgabe text-xl sm:text-2xl md:text-3xl text-[#FAF8F5] tracking-[0.14em] uppercase font-normal group-hover:text-white transition-all">
                  <span>{category.label}</span>
                  <span className="font-sans text-lg sm:text-xl font-light text-[#FAF8F5]/85 group-hover:translate-x-2 transition-transform duration-300">
                    →
                  </span>
                </div>
                <span className="text-[10px] sm:text-xs font-sans uppercase tracking-[0.25em] text-[#FAF8F5]/75 group-hover:text-[#FAF8F5] transition-colors">
                  Explore Collection
                </span>
              </div>
            </div>

            <div className="absolute inset-0 z-0 overflow-hidden">
              <Image
                src={category.image}
                alt={category.alt}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="w-full h-full object-cover object-center filter brightness-[1.01] contrast-[1.02] transform group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#201E1C]/60 via-[#201E1C]/15 to-[#201E1C]/70"></div>
              <div className="absolute inset-0 bg-[#201E1C]/0 group-hover:bg-[#201E1C]/15 transition-colors duration-300"></div>
              <div className="absolute bottom-24 right-6 sm:right-10 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0 z-30">
                <Link
                  href={category.productHref}
                  aria-label={`View specifications for ${category.productName}`}
                  className="bg-[#201E1C]/90 hover:bg-[#000000] text-[#F7F5F0] px-4 py-2 rounded-full text-[10px] uppercase tracking-[0.2em] font-medium shadow-md flex items-center gap-1.5 backdrop-blur-sm transition-all"
                >
                  <EyeIcon className="h-3 w-3" />
                  <span>View Specs</span>
                </Link>
              </div>
            </div>

            <div className="relative z-20 flex items-center justify-between text-xs text-[#FAF8F5]/90 pt-3 border-t border-[#FAF8F5]/30">
              <div className="flex items-center gap-2">
                <StarIcon className="inline-block text-[#FAF8F5]" style={{ width: 8, height: 8 }} />
                <span className="font-serif text-xs sm:text-sm tracking-wide text-[#FAF8F5]">{category.productName}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-qilgabe price-spacing text-xs font-semibold text-[#FAF8F5]">{category.priceLabel}</span>
                <CategoryQuickAdd product={category.product} categoryLabel={category.label} />
              </div>
            </div>
          </article>
        ))}

        {categories.length === 0 ? (
          <div className="col-span-1 md:col-span-2 bg-[#D5CBBD] px-6 py-20 text-center">
            <p className="font-serif text-2xl text-[#FAF8F5]">Collections are being prepared.</p>
            <Link
              href={siteConfig.routes.shop}
              className="mt-6 inline-block rounded-full bg-[#201E1C] px-6 py-3 font-sans text-[10px] uppercase tracking-[0.18em] text-[#FAF8F5]"
            >
              Browse all creations
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
