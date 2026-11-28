import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import PageShell from "@/components/site/PageShell";
import { requireUser } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `Addresses | ${siteConfig.brand.name}` };

export default async function AccountAddressesPage() {
  const { supabase, userId } = await requireUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("phone, default_address")
    .eq("id", userId)
    .maybeSingle();
  const address = profile?.default_address;

  return (
    <PageShell eyebrow="Your account" title="Addresses" breadcrumb="Addresses" description="Your saved delivery details.">
      {address ? (
        <section className="max-w-2xl rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-6 sm:p-8">
          <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">Default address</h2>
          <address className="mt-5 space-y-1 font-sans text-sm not-italic leading-relaxed text-[#4A443C]">
            <p>{address.line1}</p>
            {address.line2 ? <p>{address.line2}</p> : null}
            <p>{address.city}{address.region ? `, ${address.region}` : ""} {address.postal_code}</p>
            <p>{address.country}</p>
            {profile?.phone ? <p className="mt-3 text-[#857B6C]">{profile.phone}</p> : null}
          </address>
        </section>
      ) : (
        <div className="rounded-none border border-[#E3DDD2] bg-[#FAF8F5] px-6 py-14 text-center">
          <p className="font-serif text-2xl text-[#201E1C]">No address saved.</p>
          <p className="mt-3 font-sans text-xs text-[#7D7364]">
            Your delivery address is captured with each order at checkout.
          </p>
        </div>
      )}
    </PageShell>
  );
}
