import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import CollectionQuantity from "@/components/products/CollectionQuantity";
import { ArrowDownIcon, ArrowRightIcon, BagIcon, SparkleIcon } from "@/components/site/icons";
import { formatCompactMoney } from "@/lib/utils";
import type { ProductCardProduct } from "@/types/product";

export default function CollectionStory({ product }: { product?: ProductCardProduct }) {
  const fallbackImage = "https://images.unsplash.com/photo-1599643477877-530eb83abc8e?q=80&w=1000&auto=format&fit=crop";
  const fallbackHover = "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?q=80&w=1000&auto=format&fit=crop";
  const primaryImage = product?.image ?? fallbackImage;
  const secondaryImage = product?.hoverImage ?? fallbackHover;

  return (
    <section id="collection" className="relative overflow-hidden bg-[#F7F5F0] px-6 sm:px-12 py-16 sm:py-24">
      <div className="relative z-10 mx-auto max-w-7xl">
        <div className="mb-12 grid grid-cols-1 items-start gap-10 sm:mb-16 lg:grid-cols-[1fr_auto_1fr] lg:gap-8">
          <div className="flex flex-col items-start">
            <h2 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-light uppercase tracking-[0.08em] text-[#201E1C]">
              NEWEST
            </h2>
            <p className="mt-4 max-w-[250px] font-sans text-xs sm:text-sm font-light leading-relaxed text-[#665D50]">
              Discover signature pieces from the current celestial haute joaillerie collection.
            </p>
            <a
              href="#our-products-section"
              aria-label="Scroll to collection"
              className="mt-6 flex h-8 w-8 items-center justify-center rounded-full border border-[#D8D0C3] text-[#665D50] transition-colors hover:border-[#201E1C] hover:text-[#201E1C]"
            >
              <ArrowDownIcon className="h-[14px] w-[14px]" />
            </a>
          </div>

          <div className="flex justify-center">
            <div className="relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
              <svg id="collection-stamp" viewBox="0 0 100 100" className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <path id="collectionCirclePath" d="M 50, 50 m -37, 0 a 37,37 0 1,1 74,0 a 37,37 0 1,1 -74,0" fill="transparent" />
                </defs>
                <text className="fill-[#201E1C] font-sans text-[9px] uppercase tracking-[0.2em]">
                  <textPath href="#collectionCirclePath">JEWELRY ✦ JEWELRY ✦ JEWELRY ✦</textPath>
                </text>
              </svg>
              <SparkleIcon className="absolute h-5 w-5 text-[#201E1C]" />
            </div>
          </div>

          <div className="flex flex-col items-end text-right">
            <div className="mb-6 flex items-center gap-3">
              <span className="font-sans text-xs sm:text-sm font-light text-[#665D50]">Explore</span>
              <div className="h-px w-16 bg-[#201E1C] sm:w-20"></div>
              <Link
                href={siteConfig.routes.shop}
                aria-label="Explore collection"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#201E1C] text-[#FAF8F5] transition-colors hover:bg-[#B89B7E]"
              >
                <ArrowRightIcon className="h-[14px] w-[14px]" />
              </Link>
            </div>
            <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-light uppercase leading-[1.1] tracking-[0.04em] text-[#201E1C]">
              Summer
              <br />
              Collection
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 items-center gap-8 sm:gap-10 lg:grid-cols-3">
          <Link
            href={product ? `/products/${product.slug}` : siteConfig.routes.shop}
            aria-label={product ? `View ${product.name}` : "View the collection"}
            className="relative h-[380px] w-full overflow-hidden sm:h-[500px] lg:-translate-y-5"
          >
            <Image
              src={primaryImage}
              alt={product?.name ?? `${siteConfig.brand.name} editorial jewelry photograph`}
              fill
              sizes="(max-width: 1024px) 100vw, 33vw"
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-[-20px] left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full border-4 border-[#F7F5F0] bg-[#201E1C] text-[#FAF8F5]">
              <BagIcon className="h-4 w-4" />
            </span>
          </Link>

          <div className="flex flex-col items-center px-2 text-center lg:px-6">
            <h3 className="font-serif text-2xl sm:text-3xl font-medium leading-snug text-[#201E1C]">
              {product?.name ?? "[PLACEHOLDER]"}
            </h3>
            <p className="mt-3 font-sans text-[11px] uppercase tracking-[0.22em] text-[#8A8174]">
              {product?.categoryName ?? "[PLACEHOLDER]"}
            </p>
            <p className="mt-6 font-qilgabe text-2xl text-[#B89B7E]">
              {product ? formatCompactMoney(product.price) : "[PLACEHOLDER]"}
            </p>
            <p className="mt-1 font-sans text-[11px] text-[#8A8174]">Per item</p>
            {product ? (
              <CollectionQuantity product={product} />
            ) : (
              <p className="mt-6 font-sans text-xs text-[#8A8174]">Collection details are unavailable.</p>
            )}
            <Link
              href={siteConfig.routes.shop}
              className="mt-8 flex w-[180px] items-center justify-between bg-[#201E1C] px-5 py-3 font-sans text-xs uppercase tracking-[0.18em] text-[#FAF8F5] transition-colors hover:bg-[#B89B7E]"
            >
              Load More
              <ArrowRightIcon className="h-[14px] w-[14px]" />
            </Link>
          </div>

          <Link
            href={product ? `/products/${product.slug}` : siteConfig.routes.shop}
            aria-label={product ? `View ${product.name} alternate image` : "View the collection"}
            className="relative h-[380px] w-full overflow-hidden sm:h-[500px] lg:translate-y-5"
          >
            <Image
              src={secondaryImage}
              alt={product ? `${product.name} alternate view` : `${siteConfig.brand.name} jewelry detail`}
              fill
              sizes="(max-width: 1024px) 100vw, 33vw"
              className="h-full w-full object-cover"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
