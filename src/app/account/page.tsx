import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/site/PageShell";
import { siteConfig } from "@/config/site";
import { requireUser } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `Account | ${siteConfig.brand.name}` };

export default async function AccountPage() {
  const { supabase, userId } = await requireUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, phone, role, created_at")
    .eq("id", userId)
    .maybeSingle();

  return (
    <PageShell
      eyebrow="Your account"
      title="Account"
      breadcrumb="Account"
      description="Your profile and order history."
    >
      <section className="rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-6 sm:p-8">
        <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">Profile</h2>
        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">Name</dt>
            <dd className="mt-1 font-sans text-sm text-[#201E1C]">{profile?.full_name || "Not set"}</dd>
          </div>
          <div>
            <dt className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">Phone</dt>
            <dd className="mt-1 font-sans text-sm text-[#201E1C]">{profile?.phone || "Not set"}</dd>
          </div>
          <div>
            <dt className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">Role</dt>
            <dd className="mt-1 font-sans text-sm capitalize text-[#201E1C]">{profile?.role ?? "customer"}</dd>
          </div>
          <div>
            <dt className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">Member since</dt>
            <dd className="mt-1 font-sans text-sm text-[#201E1C]">
              {profile ? new Date(profile.created_at).toLocaleDateString() : "—"}
            </dd>
          </div>
        </dl>
      </section>

      <nav className="mt-8 flex flex-wrap gap-3 font-sans text-[10px] uppercase tracking-[0.16em] text-[#201E1C]">
        <Link href={siteConfig.routes.accountOrders} className="rounded-none border border-[#201E1C] px-5 py-3">
          My orders
        </Link>
        <Link href={siteConfig.routes.accountAddresses} className="rounded-none border border-[#201E1C] px-5 py-3">
          Addresses
        </Link>
      </nav>
    </PageShell>
  );
}
