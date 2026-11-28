"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import ProductCard from "@/components/products/ProductCard";
import { ArrowRightIcon, FilterIcon, SortIcon } from "@/components/site/icons";
import { siteConfig } from "@/config/site";
import type { HomeCatalogProduct, ProductCatalogTab, ProductMetalValue } from "@/types/product";

type HomeSort = "featured" | "price-low" | "price-high" | "rating";

const sortOptions: { value: HomeSort; label: string }[] = [
  { value: "featured", label: "Sort: Featured" },
  { value: "price-low", label: "Price: Low to High" },
  { value: "price-high", label: "Price: High to Low" },
  { value: "rating", label: "Highest Rated" }
];

const metalValues: ProductMetalValue[] = ["18k-yellow-gold", "18k-white-gold", "platinum-950"];

function metalValueFromHref(href: string): ProductMetalValue | "all" {
  return metalValues.find((metal) => href.endsWith(`metal=${metal}`)) ?? "all";
}

function sortProductsForHome(products: HomeCatalogProduct[], sort: HomeSort): HomeCatalogProduct[] {
  const sorted = [...products];
  if (sort === "price-low") {
    return sorted.sort((a, b) => a.price - b.price);
  }
  if (sort === "price-high") {
    return sorted.sort((a, b) => b.price - a.price);
  }
  if (sort === "rating") {
    return sorted.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller));
  }
  return sorted;
}

export default function ProductCatalogTabs({ tabs }: { tabs: ProductCatalogTab[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [renderedIndex, setRenderedIndex] = useState(0);
  const [phase, setPhase] = useState<"idle" | "out" | "in">("idle");
  const [metal, setMetal] = useState<ProductMetalValue | "all">("all");
  const [sort, setSort] = useState<HomeSort>("featured");
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });
  const [indicatorReady, setIndicatorReady] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tablistRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const frameRef = useRef<number | null>(null);
  const measuredRef = useRef(false);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(
    () => () => {
      clearTimers();
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
      }
    },
    [clearTimers]
  );

  const measureIndicator = useCallback(() => {
    const tab = tabRefs.current[activeIndex];
    if (!tab) {
      return;
    }
    setIndicator({ left: tab.offsetLeft, width: tab.offsetWidth });
    if (!measuredRef.current) {
      measuredRef.current = true;
      frameRef.current = window.requestAnimationFrame(() => setIndicatorReady(true));
    }
  }, [activeIndex]);

  useLayoutEffect(() => {
    let cancelled = false;
    const measure = () => {
      if (!cancelled) {
        measureIndicator();
      }
    };
    measure();
    const tablist = tablistRef.current;
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (observer) {
      if (tablist) {
        observer.observe(tablist);
      }
      tabRefs.current.forEach((tab) => {
        if (tab) {
          observer.observe(tab);
        }
      });
    }
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure).catch(() => undefined);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [measureIndicator]);

  useEffect(() => {
    const tab = tabRefs.current[activeIndex];
    tab?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "nearest",
      inline: "center"
    });
  }, [activeIndex, prefersReducedMotion]);

  const selectTab = useCallback(
    (index: number) => {
      if (index === activeIndex) {
        return;
      }
      clearTimers();
      setActiveIndex(index);
      if (prefersReducedMotion) {
        setRenderedIndex(index);
        setPhase("idle");
        return;
      }
      setPhase("out");
      const firstTimer = window.setTimeout(() => {
        setRenderedIndex(index);
        setPhase("in");
        timersRef.current = [];
        timersRef.current.push(
          window.setTimeout(() => {
            setPhase("idle");
            timersRef.current = [];
          }, 300)
        );
      }, 150);
      timersRef.current.push(firstTimer);
    },
    [activeIndex, clearTimers, prefersReducedMotion]
  );

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = index;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    selectTab(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  };

  const activeTab = tabs[activeIndex] ?? tabs[0];
  const renderedTab = tabs[renderedIndex] ?? tabs[0];
  const visibleProducts = useMemo(() => {
    if (!renderedTab) {
      return [];
    }
    const filtered =
      metal === "all" ? renderedTab.products : renderedTab.products.filter((product) => product.metal === metal);
    return sortProductsForHome(filtered, sort).slice(0, 6);
  }, [metal, renderedTab, sort]);

  if (!activeTab || !renderedTab) {
    return null;
  }

  return (
    <>
      <div
        ref={tablistRef}
        role="tablist"
        aria-label="Product categories"
        className="no-scrollbar relative mb-8 flex items-center justify-start gap-2 overflow-x-auto border-b border-[#DDD5C7] pb-4 sm:justify-center sm:gap-4"
      >
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            ref={(node) => {
              tabRefs.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`product-tab-${tab.id}`}
            aria-selected={index === activeIndex}
            aria-controls="product-catalog-panel"
            tabIndex={index === activeIndex ? 0 : -1}
            onClick={() => selectTab(index)}
            onKeyDown={(event) => onTabKeyDown(event, index)}
            className={`whitespace-nowrap px-4 py-2 font-sans text-xs uppercase tracking-[0.2em] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#201E1C] ${
              index === activeIndex ? "font-semibold text-[#1E1B18]" : "text-[#7D7569] hover:text-[#1E1B18]"
            }`}
          >
            {tab.label}
          </button>
        ))}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-px origin-left bg-[#201E1C]"
          style={{
            transform: `translateX(${indicator.left}px) scaleX(${indicator.width})`,
            opacity: indicator.width ? 1 : 0,
            transition: indicatorReady && !prefersReducedMotion ? "transform 350ms cubic-bezier(0.65, 0, 0.35, 1)" : "none"
          }}
        />
      </div>

      <div className="mb-10 flex flex-col items-start justify-between gap-4 text-xs text-[#524B41] sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 flex items-center gap-1 font-sans text-[11px] font-medium uppercase tracking-wider text-[#8A8174]">
            <FilterIcon className="h-[13px] w-[13px]" />
            <span>Metal:</span>
          </span>
          {siteConfig.metalFilters.map((filter) => {
            const value = metalValueFromHref(filter.href);
            const isActive = metal === value;
            return (
              <button
                key={filter.href}
                type="button"
                aria-pressed={isActive}
                onClick={() => setMetal(value)}
                className={`rounded-none px-3 py-1.5 font-sans text-[11px] uppercase tracking-wider transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#201E1C] ${
                  isActive
                    ? "bg-[#201E1C] font-medium text-[#F7F5F0] shadow-xs"
                    : "bg-[#E3DDD2] text-[#4A443B] hover:bg-[#D8D0C3]"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4 self-end sm:self-auto">
          <span role="status" aria-live="polite" className="font-sans text-[11px] uppercase tracking-wider text-[#7A7163]">
            {visibleProducts.length} of {renderedTab.total} Creations
          </span>
          <div className="flex items-center gap-1.5 rounded-none bg-[#E3DDD2] px-3 py-1 text-[11px]">
            <SortIcon className="h-3 w-3 text-[#6D6456]" />
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(event) => setSort(event.target.value as HomeSort)}
              className="cursor-pointer border-none bg-transparent font-sans text-[11px] font-medium uppercase tracking-wider text-[#201E1C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#201E1C]"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div
        id="product-catalog-panel"
        role="tabpanel"
        aria-labelledby={`product-tab-${renderedTab.id}`}
        className="grid min-h-[720px] grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3 xl:grid-cols-4"
      >
        {visibleProducts.length === 0 ? (
          <div className="col-span-full rounded-none border border-[#DDD5C7] bg-[#F9F7F3] px-6 py-16 text-center">
            <p className="font-serif text-3xl text-[#201E1C]">No creations match this selection.</p>
            <p className="mt-3 font-sans text-xs text-[#7D7364]">Try another metal or browse every creation.</p>
            <Link
              href={siteConfig.routes.contact}
              className="mt-6 inline-block rounded-none bg-[#201E1C] px-6 py-3 font-sans text-[10px] uppercase tracking-[0.18em] text-[#FAF8F5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#201E1C]"
            >
              Contact the maison
            </Link>
          </div>
        ) : (
          visibleProducts.map((product, index) => (
            <div
              key={`${renderedTab.id}-${product.id}`}
              className={`${index > 3 ? "hidden sm:block" : ""} ${
                phase === "out" ? "catalog-card-out" : phase === "in" ? "catalog-card-in" : ""
              }`}
              style={phase === "in" ? { animationDelay: `${index * 40}ms` } : undefined}
            >
              <ProductCard product={product} />
            </div>
          ))
        )}
      </div>

      <div className="mt-12 flex justify-center sm:justify-end">
        <Link
          href={activeTab.href}
          className="flex w-[220px] items-center justify-between rounded-none bg-[#201E1C] px-5 py-3 font-sans text-xs uppercase tracking-[0.18em] text-[#FAF8F5] transition-colors hover:bg-[#B89B7E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#201E1C]"
        >
          <span>View all {activeTab.label}</span>
          <ArrowRightIcon className="h-[14px] w-[14px]" />
        </Link>
      </div>
    </>
  );
}
