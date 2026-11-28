import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/site/PageShell";
import { siteConfig } from "@/config/site";
import { requireUser } from "@/lib/auth-guard";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `Orders | ${siteConfig.brand.name}` };

export default async function AccountOrdersPage() {
  const { supabase, userId } = await requireUser();
  const { data: orders } = await supabase
    .from("orders")
    .select("order_number, total, payment_status, order_status, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .range(0, 49);

  return (
    <PageShell eyebrow="Your account" title="Orders" breadcrumb="Orders" description="Your most recent orders.">
      {orders && orders.length > 0 ? (
        <ul className="space-y-4">
          {orders.map((order) => (
            <li key={order.order_number} className="rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-qilgabe text-lg text-[#201E1C]">{order.order_number}</p>
                  <p className="mt-1 font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
                    {new Date(order.created_at).toLocaleDateString()} · {order.order_status} · {order.payment_status}
                  </p>
                </div>
                <span className="font-qilgabe text-lg text-[#201E1C]">{formatMoney(order.total)}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-none border border-[#E3DDD2] bg-[#FAF8F5] px-6 py-14 text-center">
          <p className="font-serif text-2xl text-[#201E1C]">No orders yet.</p>
          <Link
            href={siteConfig.routes.shop}
            className="mt-6 inline-block rounded-none bg-[#201E1C] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5]"
          >
            Explore the collection
          </Link>
        </div>
      )}
    </PageShell>
  );
}
