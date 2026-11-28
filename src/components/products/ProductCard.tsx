"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/hooks/useStore";
import { BagIcon, CloseIcon, HeartFilledIcon, HeartIcon, SparkleIcon } from "@/components/site/icons";
import { formatCompactMoney } from "@/lib/utils";
import type { ProductCardProduct } from "@/types/product";

export default function ProductCard({ product }: { product: ProductCardProduct }) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const [dossierOpen, setDossierOpen] = useState(false);
  const saved = isWishlisted(product.id);

  useEffect(() => {
    if (!dossierOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDossierOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [dossierOpen]);

  return (
    <article className="group relative bg-[#F9F7F3] rounded-2xl overflow-hidden border border-[#E3DCcf] hover:border-[#BFB29F] shadow-xs hover:shadow-xl transition-all duration-500 flex flex-col justify-between">
      <Link
        href={`/products/${product.slug}`}
        aria-label={`View ${product.name}`}
        className="absolute inset-0 z-10"
      />

      <div className="relative aspect-square w-full bg-[#EBE5DB] overflow-hidden">
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="w-full h-full object-cover object-center group-hover:scale-108 transition-transform duration-700 filter contrast-[1.02]"
        />
        {product.hoverImage ? (
          <Image
            src={product.hoverImage}
            alt={`${product.name} alternate view`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="w-full h-full object-cover object-center absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700"
          />
        ) : null}

        <div className="absolute top-3 left-3 flex flex-col gap-1 z-20">
          {product.isNew ? (
            <span className="bg-[#201E1C] text-[#F7F5F0] text-[9px] font-semibold uppercase tracking-[0.2em] px-2.5 py-1 rounded-sm shadow-xs">
              New
            </span>
          ) : null}
          {product.isBestseller ? (
            <span className="bg-[#877864] text-[#FDFCF9] text-[9px] font-semibold uppercase tracking-[0.2em] px-2.5 py-1 rounded-sm shadow-xs">
              Bestseller
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={`${saved ? "Remove" : "Save"} ${product.name} ${saved ? "from" : "to"} wishlist`}
          aria-pressed={saved}
          className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 z-20 ${
            saved
              ? "bg-[#201E1C] text-red-400 opacity-100"
              : "bg-[#F7F5F0]/80 backdrop-blur-sm text-[#201E1C] hover:bg-[#201E1C] hover:text-[#F7F5F0] opacity-100 md:opacity-0 md:group-hover:opacity-100 md:-translate-y-1 md:group-hover:translate-y-0 focus-visible:opacity-100"
          }`}
        >
          {saved ? <HeartFilledIcon className="h-[15px] w-[15px]" /> : <HeartIcon className="h-[15px] w-[15px]" />}
        </button>

        <div className="absolute inset-x-3 bottom-3 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0 z-20">
          <button
            type="button"
            onClick={() => setDossierOpen(true)}
            aria-label={`Open dossier for ${product.name}`}
            className="w-full bg-[#201E1C]/90 hover:bg-[#000000] backdrop-blur-md text-[#F7F5F0] py-2 rounded-xl text-[11px] uppercase tracking-[0.2em] font-medium flex items-center justify-center gap-2 shadow-lg"
          >
            <SparkleIcon className="h-[13px] w-[13px]" />
            <span>Quick Dossier</span>
          </button>
        </div>
      </div>

      <div className="p-5 flex flex-col justify-between flex-grow space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#7A7163] uppercase tracking-wider">
            <span>{product.categoryName}</span>
          </div>
          <h3 className="font-qilgabe text-heading text-[#1E1B18] group-hover:text-[#635746] transition-colors leading-snug line-clamp-1">
            {product.name}
          </h3>
          <p className="text-[11px] text-[#857B6C] font-sans font-light tracking-[0.08em] line-clamp-1">
            {product.specs[0] ?? "[PLACEHOLDER]"}
          </p>
        </div>
        <div className="pt-2 border-t border-[#EAE4D9] flex items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-qilgabe price-spacing font-semibold text-[#1F1D1A]">
                {formatCompactMoney(product.price)}
              </span>
              {product.compareAtPrice ? (
                <span className="text-xs price-spacing text-[#9E9587] line-through">
                  {formatCompactMoney(product.compareAtPrice)}
                </span>
              ) : null}
            </div>
            <span className="text-[10px] text-[#857B6C] uppercase tracking-widest">Complimentary Insured Shipping</span>
          </div>
          <button
            type="button"
            onClick={() => addToCart(product)}
            aria-label={`Add ${product.name} to bag`}
            className="relative z-20 w-9 h-9 shrink-0 rounded-full flex items-center justify-center transition-all bg-[#201E1C] hover:bg-[#000000] text-[#F7F5F0] opacity-100 md:opacity-0 md:group-hover:opacity-100 md:translate-y-1 md:group-hover:translate-y-0 focus-visible:opacity-100"
          >
            <BagIcon className="h-[14px] w-[14px]" />
          </button>
        </div>
      </div>

      {dossierOpen ? (
        <div className="fixed inset-0 z-[85] flex items-center justify-center px-6" role="dialog" aria-modal="true" aria-label={`${product.name} dossier`}>
          <button type="button" aria-label="Close dossier" className="absolute inset-0 bg-[#201E1C]/70 backdrop-blur-sm" onClick={() => setDossierOpen(false)} />
          <div className="relative w-[min(92vw,480px)] rounded-3xl border border-[#D8D0C3] bg-[#FAF8F5] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#8A8174]">Quick dossier</p>
                <h3 className="mt-2 font-qilgabe text-heading text-[#201E1C]">{product.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setDossierOpen(false)}
                aria-label="Close dossier"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D8D0C3] text-[#4A443C] hover:border-[#201E1C]"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
            <ul className="mt-5 space-y-2 border-t border-[#E3DDD2] pt-5 font-sans text-xs leading-relaxed text-[#4A443C]">
              {product.specs.map((spec) => (
                <li key={spec}>{spec}</li>
              ))}
              <li>Category: {product.categoryName}</li>
              <li>Price: {formatCompactMoney(product.price)}</li>
            </ul>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <Link
                href={`/products/${product.slug}`}
                onClick={() => setDossierOpen(false)}
                className="rounded-full bg-[#201E1C] px-5 py-3 text-center font-sans text-[10px] uppercase tracking-[0.16em] text-[#FAF8F5]"
              >
                View creation
              </Link>
              <button
                type="button"
                onClick={() => {
                  addToCart(product);
                  setDossierOpen(false);
                }}
                className="rounded-full border border-[#201E1C] px-5 py-3 font-sans text-[10px] uppercase tracking-[0.16em] text-[#201E1C] hover:bg-[#201E1C] hover:text-[#FAF8F5]"
              >
                Add to bag
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
}
