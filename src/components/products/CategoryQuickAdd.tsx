"use client";

import { useStore } from "@/hooks/useStore";
import { BagIcon } from "@/components/site/icons";
import IconButton from "@/components/ui/IconButton";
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
    <IconButton
      onClick={() => addToCart(product)}
      aria-label={`Add ${product.name} from ${categoryLabel} to bag`}
      className="relative z-30 icon-btn--on-image"
    >
      <BagIcon />
    </IconButton>
  );
}
