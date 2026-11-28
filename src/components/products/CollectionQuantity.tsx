"use client";

import { useState } from "react";
import { useStore } from "@/hooks/useStore";
import type { ProductCardProduct } from "@/types/product";

export default function CollectionQuantity({ product }: { product: ProductCardProduct }) {
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useStore();

  return (
    <div className="mt-6 flex items-center gap-4 font-sans text-xs text-[#4A443C]">
      <button
        type="button"
        aria-label={`Decrease ${product.name} quantity`}
        onClick={() => setQuantity((value) => Math.max(1, value - 1))}
        className="flex h-6 w-6 items-center justify-center rounded-none border border-[#D8D0C3] text-[#665D50] transition-colors hover:border-[#201E1C] hover:text-[#201E1C]"
      >
        −
      </button>
      <button
        type="button"
        onClick={() => addToCart(product, quantity)}
        aria-label={`Add ${quantity} ${product.name} to bag`}
        className="min-w-[52px] text-center transition-colors hover:text-[#201E1C]"
      >
        {quantity} Order{quantity === 1 ? "" : "s"}
      </button>
      <button
        type="button"
        aria-label={`Increase ${product.name} quantity`}
        onClick={() => setQuantity((value) => Math.min(99, value + 1))}
        className="flex h-6 w-6 items-center justify-center rounded-none border border-[#D8D0C3] text-[#665D50] transition-colors hover:border-[#201E1C] hover:text-[#201E1C]"
      >
        +
      </button>
    </div>
  );
}
