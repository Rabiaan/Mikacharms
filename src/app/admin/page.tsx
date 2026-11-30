import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { QueryResultRow } from "pg";
import PageShell from "@/components/site/PageShell";
import { siteConfig } from "@/config/site";
import { requireUser } from "@/lib/auth-guard";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `Admin | ${siteConfig.brand.name}` };

interface AdminRow extends QueryResultRow {
  is_admin: boolean;
}

export default async function AdminPage() {
  const { userId } = await requireUser();
  const { rows } = await query<AdminRow>(
    "select public.is_admin($1) as is_admin",
    [userId],
    userId
  );

  if (!rows[0]?.is_admin) {
    notFound();
  }

  console.info("Admin dashboard access checked");

  return (
    <PageShell
      eyebrow="Staff area"
      title="Admin"
      breadcrumb="Admin"
      description="A read-only view of recent store activity."
      wide
    >
      <p className="rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-5 font-sans text-xs text-[#7D7364]">
        Admin access is temporarily unavailable while MFA is reimplemented for Neon Auth. No store data is displayed.
      </p>
    </PageShell>
  );
}
