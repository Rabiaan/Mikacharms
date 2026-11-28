import type { Metadata } from "next";
import Link from "next/link";
import { lookupOrder } from "@/app/actions/order-lookup";
import PageShell from "@/components/site/PageShell";
import { siteConfig } from "@/config/site";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: `Order received | ${siteConfig.brand.name}`,
  description: `Review a confirmed ${siteConfig.brand.name} order.`
};

interface OrderSuccessPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const orderNumberPattern = /^MK-\d{8}-\d{6}$/;

export default async function OrderSuccessPage({ searchParams }: OrderSuccessPageProps) {
  const params = await searchParams;
  const raw = Array.isArray(params.order) ? params.order[0] : params.order;
  const orderNumber = typeof raw === "string" && orderNumberPattern.test(raw) ? raw : null;

  const supabase = await createClient();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;

  const result = orderNumber && user
    ? await lookupOrder({ orderNumber, lookupToken: null })
    : null;

  return (
    <PageShell
      eyebrow="Thank you"
      title="Order received"
      breadcrumb="Order success"
      description="Your order has been recorded. Payment and delivery updates appear here once available."
    >
      {result?.ok && result.order ? (
        <section className="rounded-none border border-[#D8D0C3] bg-[#FAF8F5] p-6 sm:p-8">
          <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">{result.order.orderNumber}</h2>
          <p className="mt-3 font-sans text-xs text-[#665D50]">
            Order status: {result.order.orderStatus} · Payment: {result.order.paymentStatus}
          </p>
          <ul className="mt-6 space-y-3">
            {result.order.items.map((item, index) => (
              <li key={`${item.sku ?? item.name}-${index}`} className="flex justify-between gap-4 font-sans text-xs text-[#4A443C]">
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span className="font-qilgabe text-sm text-[#201E1C]">{formatMoney(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-[#E3DDD2] pt-5 font-qilgabe text-lg text-[#201E1C]">
            Total {formatMoney(result.order.total)}
          </p>
        </section>
      ) : (
        <div className="rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-6 sm:p-8">
          <p className="font-sans text-sm leading-relaxed text-[#4A443C]">
            Sign in to review this order, or use the secure lookup form with the order number and guest token from your
            confirmation. Order details are always checked against the database before being shown.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={siteConfig.routes.trackOrder}
              className="rounded-none bg-[#201E1C] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5]"
            >
              Track order
            </Link>
            <Link
              href={siteConfig.routes.accountOrders}
              className="rounded-none border border-[#201E1C] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#201E1C]"
            >
              My orders
            </Link>
          </div>
        </div>
      )}
    </PageShell>
  );
}
