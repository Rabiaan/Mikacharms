import Link from "next/link";
import type { ReactNode } from "react";

interface PageShellProps {
  eyebrow: string;
  title: string;
  description?: string;
  breadcrumb?: string;
  children: ReactNode;
  wide?: boolean;
}

export default function PageShell({ eyebrow, title, description, breadcrumb, children, wide = false }: PageShellProps) {
  return (
    <main className="flex flex-grow flex-col bg-[#F7F5F0]">
      <section className="bg-[#201E1C] px-6 pt-32 pb-14 text-[#FAF8F5] sm:px-12">
        <div className={`mx-auto ${wide ? "max-w-7xl" : "max-w-5xl"}`}>
          <nav aria-label="Breadcrumb" className="font-sans text-[10px] uppercase tracking-[0.18em] text-white/50">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="hover:text-white">
                  Home
                </Link>
              </li>
              {breadcrumb ? (
                <li className="flex items-center gap-2">
                  <span aria-hidden="true">/</span>
                  <span className="text-white/80" aria-current="page">
                    {breadcrumb}
                  </span>
                </li>
              ) : null}
            </ol>
          </nav>
          <p className="mt-10 font-sans text-[10px] uppercase tracking-[0.3em] text-[#C8BDB0]">{eyebrow}</p>
          <h1 className="mt-4 font-serif text-5xl font-light uppercase leading-[1.05] tracking-[0.06em] sm:text-6xl lg:text-7xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-6 max-w-2xl font-sans text-xs font-light leading-relaxed text-white/70 sm:text-sm">
              {description}
            </p>
          ) : null}
        </div>
      </section>
      <div className={`mx-auto w-full px-6 py-14 sm:px-12 sm:py-20 ${wide ? "max-w-7xl" : "max-w-5xl"}`}>{children}</div>
    </main>
  );
}
