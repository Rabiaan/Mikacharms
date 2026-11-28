import Link from "next/link";
import { siteConfig } from "@/config/site";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

export default function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="font-sans text-[10px] uppercase tracking-[0.18em] text-[#8A8174]">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <Link href={siteConfig.routes.home} className="hover:text-[#201E1C]">
            Home
          </Link>
        </li>
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-2">
            <span aria-hidden="true">/</span>
            {item.href ? (
              <Link href={item.href} className="hover:text-[#201E1C]">
                {item.label}
              </Link>
            ) : (
              <span className="text-[#4A443C]" aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
