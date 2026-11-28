"use client";

import Image from "next/image";
import Link from "next/link";
import { useStore } from "@/hooks/useStore";
import { ArrowRightIcon, BagIcon } from "@/components/site/icons";
import PageShell from "@/components/site/PageShell";
import { siteConfig } from "@/config/site";
import { formatCompactMoney } from "@/lib/utils";

export default function CartPage() {
  const { cartItems, updateCartQuantity, removeFromCart, clearCart } = useStore();
  const subtotal = cartItems.reduce((total, item) => total + item.price * item.quantity, 0);

  return (
    <PageShell
      eyebrow="Your selection"
      title="Shopping bag"
      breadcrumb="Bag"
      description="Review your pieces before checkout. Prices are confirmed again when the order is placed."
      wide
    >
      {cartItems.length === 0 ? (
        <div className="rounded-none border border-[#E3DDD2] bg-[#FAF8F5] px-6 py-16 text-center">
          <BagIcon className="mx-auto h-8 w-8 text-[#8A8174]" />
          <p className="mt-5 font-serif text-2xl text-[#201E1C]">Your bag is empty.</p>
          <p className="mt-3 font-sans text-xs text-[#7D7364]">Discover creations made for life&apos;s most precious moments.</p>
          <Link
            href={siteConfig.routes.shop}
            className="mt-7 inline-flex items-center gap-2 rounded-none bg-[#201E1C] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5]"
          >
            Explore the collection
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
          <ul className="space-y-6">
            {cartItems.map((item) => (
              <li key={item.productId} className="flex gap-5 border-b border-[#E3DDD2] pb-6">
                <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-none bg-[#EBE5DB]">
                  <Image src={item.image} alt={item.name} fill sizes="96px" className="object-cover" />
                </div>
                <div className="flex flex-1 flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        className="font-qilgabe text-lg text-[#201E1C] hover:text-[#635746]"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1 font-sans text-xs text-[#857B6C]">{formatCompactMoney(item.price)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      className="font-sans text-[10px] uppercase tracking-[0.12em] text-[#8A8174] hover:text-[#201E1C]"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 rounded-none border border-[#D8D0C3] px-3 py-1.5">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                        aria-label={`Decrease ${item.name} quantity`}
                        className="h-6 w-6 text-[#665D50] hover:text-[#201E1C]"
                      >
                        −
                      </button>
                      <span className="min-w-5 text-center font-sans text-sm">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                        aria-label={`Increase ${item.name} quantity`}
                        className="h-6 w-6 text-[#665D50] hover:text-[#201E1C]"
                      >
                        +
                      </button>
                    </div>
                    <span className="font-qilgabe text-base text-[#201E1C]">
                      {formatCompactMoney(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <aside className="h-fit rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-6">
            <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">Summary</h2>
            <div className="mt-6 flex items-center justify-between border-b border-[#E3DDD2] pb-4 font-sans text-sm text-[#4A443C]">
              <span>Subtotal</span>
              <span className="font-qilgabe text-lg text-[#201E1C]">{formatCompactMoney(subtotal)}</span>
            </div>
            <p className="mt-4 font-sans text-[10px] leading-relaxed text-[#857B6C]">
              Shipping and taxes are recalculated from the catalogue at checkout. The displayed subtotal is indicative.
            </p>
            <Link
              href={siteConfig.routes.checkout}
              className="mt-6 flex items-center justify-center gap-2 rounded-none bg-[#201E1C] px-6 py-4 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5]"
            >
              Continue to checkout
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={clearCart}
              className="mt-3 w-full rounded-none border border-[#D8D0C3] px-6 py-3 font-sans text-[10px] uppercase tracking-[0.16em] text-[#4A443C]"
            >
              Empty bag
            </button>
          </aside>
        </div>
      )}
    </PageShell>
  );
}
