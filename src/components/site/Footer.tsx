import Link from "next/link";
import { siteConfig } from "@/config/site";
import { BrandWordmark, FacebookIcon, InstagramIcon, PinterestIcon } from "@/components/site/icons";

const socialIcons = {
  facebook: FacebookIcon,
  instagram: InstagramIcon,
  pinterest: PinterestIcon
} as const;

export default function Footer() {
  return (
    <footer id="contact" className="relative bg-[#C8BDB0] text-[#FAF8F5] pt-14 sm:pt-18 pb-4 sm:pb-6 px-6 sm:px-12 border-t border-[#BAAEA0] overflow-hidden">
      <div className="absolute inset-0 bg-radial from-[#D4C9BD] via-[#C8BDB0] to-[#BCB0A3] pointer-events-none"></div>

      <div className="relative z-10 max-w-7xl mx-auto space-y-8 sm:space-y-12">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <nav aria-label="Footer categories" className="flex items-center gap-6 sm:gap-10 text-xs sm:text-sm font-sans tracking-[0.18em] uppercase font-light text-[#FAF8F5]/95 flex-wrap justify-center sm:justify-start">
              {siteConfig.categoryLinks.slice(0, 4).map((category) => (
                <Link key={category.slug} href={category.href} className="hover:text-white hover:tracking-[0.22em] transition-all">
                  {category.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-3.5 text-[#FAF8F5]/90">
              {siteConfig.socialLinks.map((link) => {
                const Icon = socialIcons[link.icon];
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${siteConfig.brand.name} on ${link.label}`}
                    className="w-7 h-7 rounded-full border border-[#FAF8F5]/80 hover:border-white hover:bg-white hover:text-[#C8BDB0] flex items-center justify-center transition-all"
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </a>
                );
              })}
            </div>
          </div>

          <div className="w-full h-[1px] bg-[#FAF8F5]/60"></div>
        </div>

        <div className="py-2 sm:py-6 text-center">
          <div className="relative inline-block w-full">
            <div className="absolute left-0 right-0 top-0 h-px bg-[#FAF8F5]/50"></div>
            <h2 className="text-[14.5vw] sm:text-[12.5vw] md:text-[11.5vw] lg:text-[10.5vw] leading-none font-serif font-light text-[#FAF8F5] select-none tracking-[0.03em] flex items-center justify-center whitespace-nowrap py-2 sm:py-3">
              <BrandWordmark starSize={20} secondStarSize={16} />
            </h2>
            <div className="absolute left-0 right-0 bottom-0 h-px bg-[#FAF8F5]/50"></div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-xs sm:text-sm font-sans font-light text-[#FAF8F5]/90">
          {siteConfig.footerLinkGroups.map((group, index) => (
            <nav
              key={index}
              aria-label={index === 0 ? "Customer care" : "Legal"}
              className="flex flex-wrap items-center justify-center md:justify-start gap-4 sm:gap-6 md:gap-8"
            >
              {group.map((link) => (
                <Link key={`${link.href}-${link.label}`} href={link.href} className="hover:text-white hover:underline transition-colors">
                  {link.label}
                </Link>
              ))}
            </nav>
          ))}
        </div>

        <div className="pt-4 sm:pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#FAF8F5]/80 font-sans font-light tracking-wide">
          <p>
            © <span id="footer-year">{new Date().getFullYear()}</span> {siteConfig.brand.displayName} Jewelry. All rights reserved.
          </p>
          <a
            href={siteConfig.designerLink.href}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white hover:underline transition-colors"
          >
            {siteConfig.designerLink.label}
          </a>
        </div>
      </div>
    </footer>
  );
}
