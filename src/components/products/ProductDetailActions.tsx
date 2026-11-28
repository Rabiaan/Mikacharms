"use client";

import { useState } from "react";
import { useStore } from "@/hooks/useStore";
import { ArrowRightIcon, BagIcon, HeartFilledIcon, HeartIcon } from "@/components/site/icons";
import type { ProductCardProduct } from "@/types/product";

export default function ProductDetailActions({ product }: { product: ProductCardProduct }) {
  const { addToCart, toggleWishlist, isWishlisted } = useStore();
  const [quantity, setQuantity] = useState(1);
  const saved = isWishlisted(product.id);
  const soldOut = product.stock <= 0;
  const maxQuantity = Math.min(99, product.stock);

  return (
    <div className="mt-8 space-y-5">
      <div className="flex items-center gap-4">
        <span className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#8A8174]">Quantity</span>
        <div className="flex items-center gap-3 rounded-full border border-[#D8D0C3] px-3 py-1.5">
          <button
            type="button"
            onClick={() => setQuantity((current) => Math.max(1, current - 1))}
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
            className="h-6 w-6 text-[#665D50] disabled:opacity-40 hover:text-[#201E1C]"
          >
            −
          </button>
          <span className="min-w-5 text-center font-sans text-sm">{quantity}</span>
          <button
            type="button"
            onClick={() => setQuantity((current) => Math.min(maxQuantity, current + 1))}
            disabled={quantity >= maxQuantity}
            aria-label="Increase quantity"
            className="h-6 w-6 text-[#665D50] disabled:opacity-40 hover:text-[#201E1C]"
          >
            +
          </button>
        </div>
        <span className="font-sans text-[10px] uppercase tracking-[0.14em] text-[#8A8174]">
          {soldOut ? "Currently unavailable" : `${product.stock} available`}
        </span>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => addToCart(product, quantity)}
          disabled={soldOut}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#201E1C] px-7 py-4 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5] transition-colors hover:bg-[#000000] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <BagIcon className="h-4 w-4" />
          {soldOut ? "Sold out" : "Add to bag"}
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-pressed={saved}
          className="flex items-center justify-center gap-2 rounded-full border border-[#201E1C] px-7 py-4 font-sans text-[11px] uppercase tracking-[0.18em] text-[#201E1C] transition-colors hover:bg-[#201E1C] hover:text-[#FAF8F5]"
        >
          {saved ? <HeartFilledIcon className="h-4 w-4 text-red-400" /> : <HeartIcon className="h-4 w-4" />}
          {saved ? "Saved" : "Save"}
        </button>
      </div>
    </div>
  );
}
