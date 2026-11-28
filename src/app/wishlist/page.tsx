"use client";

import Image from "next/image";
import Link from "next/link";
import { useStore } from "@/hooks/useStore";
import { HeartIcon } from "@/components/site/icons";
import PageShell from "@/components/site/PageShell";
import { siteConfig } from "@/config/site";
import { formatCompactMoney } from "@/lib/utils";

export default function WishlistPage() {
  const { wishlistItems, removeFromWishlist } = useStore();

  return (
    <PageShell
      eyebrow="Saved pieces"
      title="Wishlist"
      breadcrumb="Wishlist"
      description="Keep track of the creations you want to revisit."
      wide
    >
      {wishlistItems.length === 0 ? (
        <div className="rounded-none border border-[#E3DDD2] bg-[#FAF8F5] px-6 py-16 text-center">
          <HeartIcon className="mx-auto h-8 w-8 text-[#8A8174]" />
          <p className="mt-5 font-serif text-2xl text-[#201E1C]">Nothing saved yet.</p>
          <p className="mt-3 font-sans text-xs text-[#7D7364]">Use the heart icon on any creation to save it here.</p>
          <Link
            href={siteConfig.routes.shop}
            className="mt-7 inline-block rounded-none bg-[#201E1C] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5]"
          >
            Browse the collection
          </Link>
        </div>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {wishlistItems.map((item) => (
            <li key={item.productId} className="rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-4">
              <Link href={`/products/${item.slug}`} className="relative block aspect-square overflow-hidden rounded-none bg-[#EBE5DB]">
                <Image src={item.image} alt={item.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw" className="object-cover" />
              </Link>
              <div className="mt-4 flex items-start justify-between gap-3">
                <div>
                  <Link href={`/products/${item.slug}`} className="font-qilgabe text-base text-[#201E1C] hover:text-[#635746]">
                    {item.name}
                  </Link>
                  <p className="mt-1 font-sans text-xs text-[#857B6C]">{formatCompactMoney(item.price)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromWishlist(item.productId)}
                  aria-label={`Remove ${item.name} from wishlist`}
                  className="font-sans text-[10px] uppercase tracking-[0.12em] text-[#8A8174] hover:text-[#201E1C]"
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
