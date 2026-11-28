import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { StarIcon } from "@/components/site/icons";

export default function AboutSection() {
  return (
    <section id="about" className="py-20 sm:py-28 px-6 sm:px-12 bg-[#FAF8F5] relative overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-start mb-8 sm:mb-12">
          <div className="lg:col-span-6">
            <h2 className="text-[14vw] sm:text-[10vw] md:text-[8vw] lg:text-[6.5vw] font-serif text-[#E4DCD0] tracking-tight uppercase select-none leading-[0.88] flex flex-col">
              <span className="flex items-center">
                <span>AB</span>
                <span className="relative inline-flex items-center justify-center">
                  <span>O</span>
                  <StarIcon className="inline-block absolute inset-0 m-auto text-[#D0C5B5]" style={{ width: 20, height: 20 }} />
                </span>
                <span>UT</span>
              </span>
              <span>US</span>
            </h2>
          </div>

          <div className="lg:col-span-6 pt-2 sm:pt-4">
            <p className="text-xs sm:text-sm md:text-base text-[#4A443C] leading-relaxed font-sans font-light">
              At {siteConfig.brand.name}, we believe that jewelry is more than just an accessory; it&apos;s a timeless expression of elegance and a celebration of life&apos;s most precious moments. With a legacy spanning over decades, our brand has become synonymous with exceptional craftsmanship and sophistication.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-6 space-y-6 text-[#4A443C] text-xs sm:text-sm leading-relaxed font-sans font-light pr-0 lg:pr-6">
            <p>
              We carefully select the finest materials—precious metals, sparkling gemstones, and luxurious pearls—to create each piece. Every design is meticulously crafted by skilled artisans, ensuring that each item is not only beautiful but built to last.
            </p>
            <p>
              Our commitment to excellence is reflected in every detail, from the intricate designs to the flawless finish. At {siteConfig.brand.name}, we are dedicated to creating jewelry that transcends trends, offering pieces that will remain cherished for generations.
            </p>
            <p>
              Whether you&apos;re celebrating love, marking a special occasion, or simply treating yourself, we invite you to explore our collection and experience the celestial elegance that defines us.
            </p>
            <div className="pt-3">
              <Link
                href={siteConfig.routes.about}
                className="group inline-flex items-center gap-3 bg-[#242220] hover:bg-[#000000] text-[#FAF8F5] px-7 py-3.5 rounded-full text-xs uppercase tracking-[0.2em] font-medium transition-all duration-300 shadow-md hover:shadow-lg focus-visible:outline-hidden transform active:scale-[0.98]"
              >
                <span>MORE ABOUT US</span>
                <span className="text-sm font-light transform group-hover:translate-x-1.5 transition-transform">→</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-md aspect-[3/4] rounded-t-[140px] sm:rounded-t-[180px] rounded-b-2xl overflow-hidden shadow-xl bg-[#E6DFD4] border border-[#DDD5C7]">
              <Image
                src="/assets/images/mikacharms_about_models.webp"
                alt={`${siteConfig.brand.name} fine jewelry campaign models adorned in gold collar choker and hoop earrings`}
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="w-full h-full object-cover object-center filter contrast-[1.03] brightness-[1.01] transform hover:scale-[1.03] transition-transform duration-700"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
