import type { Metadata } from "next";
import OrderLookupForm from "@/components/orders/OrderLookupForm";
import PageShell from "@/components/site/PageShell";

export const metadata: Metadata = {
  title: "Track your order | MIKUCHARMS",
  description: "Look up the status of a MIKUCHARMS order."
};

export default function TrackOrderPage() {
  return (
    <PageShell
      eyebrow="Order status"
      title="Track order"
      breadcrumb="Track order"
      description="Enter your order number and, for guest orders, the secure token from your confirmation."
    >
      <OrderLookupForm />
    </PageShell>
  );
}
