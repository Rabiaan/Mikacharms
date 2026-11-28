import ProductCard from "@/components/products/ProductCard";
import type { ProductCardProduct } from "@/types/product";

export default function ProductGrid({ products, emptyMessage }: { products: ProductCardProduct[]; emptyMessage?: string }) {
  if (products.length === 0) {
    return (
      <p className="rounded-none border border-[#E3DDD2] bg-[#FAF8F5] px-6 py-14 text-center font-sans text-sm text-[#7D7364]">
        {emptyMessage ?? "No creations are available in this selection."}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
