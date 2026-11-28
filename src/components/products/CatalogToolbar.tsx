"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { siteConfig } from "@/config/site";
import { FilterIcon, SortIcon } from "@/components/site/icons";

export default function CatalogToolbar({ count }: { count: number }) {
  const router = useRouter();

  return (
    <>
      <nav aria-label="Product categories" className="flex items-center justify-start sm:justify-center overflow-x-auto pb-4 mb-8 no-scrollbar gap-2 sm:gap-4 border-b border-[#DDD5C7]">
        <Link
          href={siteConfig.routes.shop}
          className="whitespace-nowrap px-4 py-2 text-xs uppercase tracking-[0.2em] font-medium transition-all relative text-[#1E1B18] font-semibold"
        >
          <span>All Creations</span>
          <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#201E1C]"></span>
        </Link>
        {siteConfig.categoryLinks.map((category) => (
          <Link
            key={category.slug}
            href={category.href}
            className="whitespace-nowrap px-4 py-2 text-xs uppercase tracking-[0.2em] font-medium transition-all relative text-[#7D7569] hover:text-[#1E1B18]"
          >
            <span>{category.label}</span>
          </Link>
        ))}
      </nav>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-10 text-xs text-[#524B41]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] uppercase tracking-wider text-[#8A8174] font-medium flex items-center gap-1 mr-1">
            <FilterIcon className="h-[13px] w-[13px]" />
            <span>Metal:</span>
          </span>
          {siteConfig.metalFilters.map((filter, index) => (
            <Link
              key={filter.href}
              href={filter.href}
              className={`px-3 py-1.5 rounded-none text-[11px] uppercase tracking-wider transition-all ${
                index === 0
                  ? "bg-[#201E1C] text-[#F7F5F0] shadow-xs font-medium"
                  : "bg-[#E3DDD2] text-[#4A443B] hover:bg-[#D8D0C3]"
              }`}
            >
              {filter.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-4 self-end sm:self-auto">
          <span className="text-[11px] text-[#7A7163] tracking-wider uppercase">
            {count} {count === 1 ? "Creation" : "Creations"}
          </span>
          <div className="flex items-center gap-1.5 bg-[#E3DDD2] rounded-none px-3 py-1 text-[11px]">
            <SortIcon className="h-3 w-3 text-[#6D6456]" />
            <select
              aria-label="Sort products"
              defaultValue="featured"
              onChange={(event) => router.push(`${siteConfig.routes.shop}?sort=${event.target.value}`)}
              className="bg-transparent border-none outline-hidden text-[#201E1C] uppercase tracking-wider cursor-pointer text-[11px] font-medium"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>
      </div>
    </>
  );
}
