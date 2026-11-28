import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { BrandWordmark } from "@/components/site/icons";

export default function Hero() {
  return (
    <section id="hero" className="relative min-h-[88vh] sm:min-h-[92vh] bg-[#C8BDB0] pt-20 sm:pt-24 pb-10 sm:pb-12 px-6 sm:px-12 flex flex-col justify-between overflow-hidden">
      <div className="absolute inset-0 bg-radial from-[#D4C9BD] via-[#C8BDB0] to-[#BCB0A3] pointer-events-none"></div>

      <div className="relative z-10 text-center max-w-7xl mx-auto w-full pt-0 -translate-y-2 sm:-translate-y-5">
        <div id="hero-wordmark" className="relative inline-block">
          <div className="absolute left-0 right-0 top-0 h-px bg-[#FAF8F5]/50"></div>
          <h1 className="text-[9vw] sm:text-[8vw] md:text-[7vw] lg:text-[6.5vw] leading-none font-serif font-light text-[#FAF8F5] select-none tracking-[0.2em] sm:tracking-[0.22em] flex items-center justify-center whitespace-nowrap py-2 sm:py-3">
            <BrandWordmark starSize={14} secondStarSize={12} />
          </h1>
          <div className="absolute left-0 right-0 bottom-0 h-px bg-[#FAF8F5]/50"></div>
        </div>
      </div>

      <div className="relative md:static z-10 max-w-7xl mx-auto w-full grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center my-auto py-2 sm:py-4">
        <div id="hero-copy-left" className="md:col-span-4 order-2 md:order-1 flex flex-col items-start space-y-5 text-left pr-0 lg:pr-6 -translate-y-6 sm:-translate-y-10">
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif text-[#FAF8F5] tracking-wide font-normal uppercase leading-tight">
              COLLECTION <br />
              <span className="font-serif font-light text-[#FAF8F5]">2025</span>
            </h2>
          </div>

          <p className="text-xs sm:text-sm leading-relaxed text-[#FAF8F5]/90 max-w-sm font-sans font-light">
            {siteConfig.brand.description}
          </p>

          <div className="pt-2">
            <Link
              href={siteConfig.routes.shop}
              className="group inline-flex items-center gap-3 bg-[#242220] hover:bg-[#000000] text-[#FAF8F5] px-7 py-3 rounded-full text-xs uppercase tracking-[0.2em] font-medium transition-all duration-300 shadow-md hover:shadow-lg focus-visible:outline-hidden transform active:scale-[0.98]"
            >
              <span>DISCOVER</span>
              <span className="text-sm font-light transform group-hover:translate-x-1.5 transition-transform">→</span>
            </Link>
          </div>
        </div>

        <div id="hero-image" className="relative z-20 w-full md:absolute md:-bottom-4 md:left-1/2 md:-translate-x-1/2 md:h-[82vh] md:w-auto order-1 md:order-2 flex justify-center items-center -mt-12 sm:-mt-16 md:mt-0">
          <div id="hero-image-inner" className="relative w-72 sm:w-80 md:w-auto md:h-full aspect-[3/4] flex items-center justify-center [perspective:1000px]">
            <div id="hero-image-tilt" className="relative w-full h-full flex items-center justify-center [transform-style:preserve-3d]">
              <Image
                src="/assets/images/mikacharms_hero_hand.png"
                alt={`${siteConfig.brand.name} fine jewelry hand adorned with an emerald cut cocktail ring and gold solitaire ring`}
                fill
                priority
                sizes="(max-width: 768px) 80vw, 42vw"
                className="w-full h-full object-contain object-bottom drop-shadow-2xl transform scale-105"
              />
            </div>
          </div>
        </div>

        <div id="hero-copy-right" className="md:col-span-4 md:col-start-9 order-3 flex flex-col justify-between items-start md:items-end h-full space-y-8 sm:space-y-12 text-left md:text-right pl-0 lg:pl-6">
          <div className="space-y-1">
            <h3 className="text-base sm:text-lg md:text-xl lg:text-2xl font-serif text-[#FAF8F5] uppercase tracking-normal leading-snug">
              <span className="block whitespace-nowrap">A CELESTIAL TOUCH</span>
              <span className="block whitespace-nowrap">FOR TIMELESS MOMENTS</span>
            </h3>
          </div>

          <div className="w-full max-w-sm space-y-1 -translate-y-6 sm:-translate-y-10">
            {siteConfig.categoryLinks.slice(0, 4).map((category) => (
              <Link
                key={category.slug}
                href={category.href}
                className="w-full group flex items-center justify-between py-2.5 sm:py-3 border-b border-[#FAF8F5]/50 text-xs sm:text-sm font-serif tracking-[0.2em] text-[#FAF8F5] hover:text-white hover:border-[#FAF8F5] transition-all"
              >
                <span className="font-serif uppercase font-normal">{category.label}</span>
                <span className="font-sans text-sm sm:text-base font-light text-[#FAF8F5]/80 group-hover:text-white transform group-hover:translate-x-1.5 transition-transform">
                  →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto"></div>
    </section>
  );
}
