"use client";

import { useStore } from "@/hooks/useStore";
import { BagIcon } from "@/components/site/icons";
import type { ProductCardProduct } from "@/types/product";

export default function CategoryQuickAdd({
  product,
  categoryLabel
}: {
  product: ProductCardProduct | null;
  categoryLabel: string;
}) {
  const { addToCart } = useStore();

  if (!product) return null;

  return (
    <button
      type="button"
      onClick={() => addToCart(product)}
      aria-label={`Add ${product.name} from ${categoryLabel} to bag`}
      className="relative z-30 p-1.5 rounded-full bg-[#FAF8F5]/20 hover:bg-[#FAF8F5] text-[#FAF8F5] hover:text-[#201E1C] transition-all"
    >
      <BagIcon className="h-[13px] w-[13px]" />
    </button>
  );
}
