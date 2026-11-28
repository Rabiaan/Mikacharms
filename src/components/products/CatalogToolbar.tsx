"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FilterIcon } from "@/components/site/icons";
import Select from "@/components/ui/Select";
import { siteConfig } from "@/config/site";
import type { ProductSort } from "@/lib/products";

const sortOptions: { value: ProductSort; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price-low", label: "Price: Low to High" },
  { value: "price-high", label: "Price: High to Low" },
  { value: "rating", label: "Highest Rated" }
];

export default function CatalogToolbar({ count, sort }: { count: number; sort: ProductSort }) {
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

        <div className="flex w-full items-center justify-end gap-4 self-end sm:w-auto sm:self-auto">
          <span className="text-[11px] text-[#7A7163] tracking-wider uppercase">
            {count} {count === 1 ? "Creation" : "Creations"}
          </span>
          <div className="w-full sm:w-auto">
            <Select
              label="Sort by"
              shortLabel="Sort"
              value={sort}
              options={sortOptions}
              onChange={(value) => router.push(`${siteConfig.routes.shop}?sort=${value}`)}
            />
          </div>
        </div>
      </div>
    </>
  );
}
