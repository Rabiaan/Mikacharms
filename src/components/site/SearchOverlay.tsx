"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { siteConfig } from "@/config/site";
import { useStore } from "@/hooks/useStore";
import { CloseIcon, SearchIcon } from "@/components/site/icons";

export default function SearchOverlay() {
  const { searchOpen, setSearchOpen } = useStore();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (searchOpen) {
      inputRef.current?.focus();
    } else {
      setQuery("");
    }
  }, [searchOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [setSearchOpen]);

  if (!searchOpen) return null;

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`${siteConfig.routes.search}?q=${encodeURIComponent(trimmed)}`);
    setSearchOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-[#201E1C]/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Search creations">
      <div className="mx-auto mt-24 w-[min(92vw,720px)] rounded-none border border-[#D8D0C3] bg-[#FAF8F5] p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <p className="font-serif text-2xl uppercase tracking-[0.08em] text-[#201E1C]">Search Creations</p>
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="flex h-9 w-9 items-center justify-center rounded-none border border-[#D8D0C3] text-[#4A443C] transition-colors hover:border-[#201E1C] hover:text-[#201E1C]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-6 flex items-center gap-3 border-b border-[#201E1C] pb-3">
          <SearchIcon className="h-5 w-5 shrink-0 text-[#665D50]" />
          <input
            ref={inputRef}
            type="search"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search rings, necklaces, high jewelry..."
            aria-label="Search creations"
            maxLength={120}
            autoComplete="off"
            className="w-full bg-transparent font-sans text-sm text-[#201E1C] outline-hidden placeholder:text-[#8A8174]"
          />
        </form>

        <div className="mt-6">
          <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#8A8174]">Popular collections</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {siteConfig.categoryLinks.map((category) => (
              <Link
                key={category.slug}
                href={category.href}
                onClick={() => setSearchOpen(false)}
                className="rounded-none border border-[#D8D0C3] px-4 py-2 font-sans text-[11px] uppercase tracking-[0.14em] text-[#4A443C] transition-colors hover:border-[#201E1C] hover:text-[#201E1C]"
              >
                {category.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
