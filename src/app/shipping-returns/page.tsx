import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import ContentPage from "@/components/site/ContentPage";

export const metadata: Metadata = {
  title: `Shipping & returns | ${siteConfig.brand.name}`,
  description: `${siteConfig.brand.name} shipping and returns information.`
};

export default function ShippingReturnsPage() {
  return (
    <ContentPage
      eyebrow="Delivery & care"
      title="Shipping & returns"
      breadcrumb="Shipping & returns"
      description="How your order reaches you, and what to do if it is not quite right."
      sections={[
        {
          heading: "Shipping",
          paragraphs: [
            "Orders are packed with care and shipped with insurance. Delivery estimates are confirmed by email once the order has been processed.",
            "Shipping costs, if any, are calculated from the catalogue at checkout rather than from the preview subtotal shown in your bag."
          ]
        },
        {
          heading: "Returns",
          paragraphs: [
            "If a piece is not right, contact us with your order number before sending anything back. We will confirm the next steps and the address to use.",
            "Items should be returned unworn and in their original packaging. Refunds are processed after the return has been received and checked."
          ]
        },
        {
          heading: "Repairs",
          paragraphs: [
            "Fine jewelry can need occasional attention. Get in touch with the order number and a description of the issue so we can advise on repair options."
          ]
        }
      ]}
    />
  );
}
