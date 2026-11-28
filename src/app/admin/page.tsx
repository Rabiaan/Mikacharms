import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { notFound } from "next/navigation";
import MfaGate from "@/components/admin/MfaGate";
import PageShell from "@/components/site/PageShell";
import { requireUser } from "@/lib/auth-guard";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `Admin | ${siteConfig.brand.name}` };

export default async function AdminPage() {
  const { supabase } = await requireUser();

  const { data: isAdmin, error: roleError } = await supabase.rpc("is_admin");
  if (roleError || isAdmin !== true) {
    notFound();
  }

  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const mfaVerified = assurance?.currentLevel === "aal2";

  console.info("Admin dashboard access checked");

  let orders: Array<{ order_number: string; total: number; order_status: string; created_at: string }> = [];
  let products: Array<{ name: string; slug: string; stock: number; is_active: boolean }> = [];

  if (mfaVerified) {
    const [ordersResult, productsResult] = await Promise.all([
      supabase
        .from("orders")
        .select("order_number, total, order_status, created_at")
        .order("created_at", { ascending: false })
        .range(0, 49),
      supabase
        .from("products")
        .select("name, slug, stock, is_active")
        .order("created_at", { ascending: false })
        .range(0, 49)
    ]);
    orders = ordersResult.data ?? [];
    products = productsResult.data ?? [];
  }

  return (
    <PageShell
      eyebrow="Staff area"
      title="Admin"
      breadcrumb="Admin"
      description="A read-only view of recent store activity."
      wide
    >
      {!mfaVerified ? (
        <MfaGate />
      ) : (
        <div className="grid gap-10 lg:grid-cols-2">
          <section>
            <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">Recent orders</h2>
            {orders.length > 0 ? (
              <ul className="mt-5 space-y-3">
                {orders.map((order) => (
                  <li key={order.order_number} className="rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-4">
                    <p className="font-qilgabe text-base text-[#201E1C]">{order.order_number}</p>
                    <p className="mt-1 font-sans text-[10px] uppercase tracking-[0.14em] text-[#8A8174]">
                      {order.order_status} · {new Date(order.created_at).toLocaleDateString()}
                    </p>
                    <p className="mt-2 font-qilgabe text-sm text-[#201E1C]">{formatMoney(order.total)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-5 font-sans text-xs text-[#7D7364]">
                No orders recorded.
              </p>
            )}
          </section>

          <section>
            <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">Catalogue</h2>
            {products.length > 0 ? (
              <ul className="mt-5 space-y-3">
                {products.map((product) => (
                  <li key={product.slug} className="rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-4">
                    <p className="font-qilgabe text-base text-[#201E1C]">{product.name}</p>
                    <p className="mt-1 font-sans text-[10px] uppercase tracking-[0.14em] text-[#8A8174]">
                      {product.is_active ? "Active" : "Hidden"} · {product.stock} in stock
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-5 font-sans text-xs text-[#7D7364]">
                No catalogue products recorded.
              </p>
            )}
          </section>
        </div>
      )}
    </PageShell>
  );
}
