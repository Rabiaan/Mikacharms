"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { siteConfig } from "@/config/site";
import { useStore } from "@/hooks/useStore";
import { ArrowRightIcon, BagIcon, CloseIcon } from "@/components/site/icons";
import { formatCompactMoney } from "@/lib/utils";

export default function CartDrawer() {
  const { cartOpen, setCartOpen, cartItems, updateCartQuantity, removeFromCart } = useStore();

  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCartOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  const subtotal = cartItems.reduce((total, item) => total + item.price * item.quantity, 0);

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <button type="button" aria-label="Close shopping bag" className="absolute inset-0 bg-[#201E1C]/70 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
      <aside className="absolute right-0 top-0 flex h-full w-[min(100%,440px)] flex-col border-l border-[#D8D0C3] bg-[#F7F5F0] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#DDD5C7] px-6 py-5">
          <div className="flex items-center gap-3">
            <BagIcon className="h-5 w-5 text-[#201E1C]" />
            <h2 className="font-serif text-title uppercase tracking-[0.12em] text-[#201E1C]">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="flex h-9 w-9 items-center justify-center rounded-none border border-[#D8D0C3] text-[#4A443C] transition-colors hover:border-[#201E1C] hover:text-[#201E1C]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        {cartItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <p className="font-serif text-2xl text-[#201E1C]">Your bag is waiting.</p>
            <p className="font-sans text-xs leading-relaxed text-[#7D7364]">
              Discover handcrafted pieces made for life&apos;s most precious moments.
            </p>
            <Link
              href={siteConfig.routes.shop}
              onClick={() => setCartOpen(false)}
              className="inline-flex items-center gap-2 rounded-none bg-[#201E1C] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5]"
            >
              Explore the collection
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {cartItems.map((item) => (
                <div key={item.productId} className="flex gap-4 border-b border-[#E3DDD2] pb-5">
                  <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-none bg-[#EBE5DB]">
                    <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-3">
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="font-qilgabe text-sm leading-snug text-[#1E1B18] hover:text-[#635746]"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-1 font-sans text-xs text-[#857B6C]">{formatCompactMoney(item.price)}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 rounded-none border border-[#D8D0C3] px-2 py-1">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                          aria-label={`Decrease ${item.name} quantity`}
                          className="h-5 w-5 text-[#665D50] hover:text-[#201E1C]"
                        >
                          −
                        </button>
                        <span className="min-w-4 text-center font-sans text-xs">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                          aria-label={`Increase ${item.name} quantity`}
                          className="h-5 w-5 text-[#665D50] hover:text-[#201E1C]"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        aria-label={`Remove ${item.name} from bag`}
                        className="font-sans text-[10px] uppercase tracking-[0.12em] text-[#8A8174] hover:text-[#201E1C]"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[#DDD5C7] px-6 py-5">
              <div className="flex items-center justify-between font-sans text-sm text-[#4A443C]">
                <span>Subtotal</span>
                <span className="font-qilgabe text-base text-[#201E1C]">{formatCompactMoney(subtotal)}</span>
              </div>
              <p className="mt-1 font-sans text-[10px] text-[#857B6C]">Shipping and taxes are confirmed at checkout.</p>
              <div className="mt-4 grid gap-2">
                <Link
                  href={siteConfig.routes.checkout}
                  onClick={() => setCartOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-none bg-[#201E1C] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5] transition-colors hover:bg-[#000000]"
                >
                  Checkout
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={siteConfig.routes.cart}
                  onClick={() => setCartOpen(false)}
                  className="flex items-center justify-center rounded-none border border-[#201E1C] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#201E1C] transition-colors hover:bg-[#201E1C] hover:text-[#FAF8F5]"
                >
                  View bag
                </Link>
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
