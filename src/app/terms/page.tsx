import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import ContentPage from "@/components/site/ContentPage";

export const metadata: Metadata = {
  title: `Terms | ${siteConfig.brand.name}`,
  description: `Terms of service for ${siteConfig.brand.name}.`
};

export default function TermsPage() {
  return (
    <ContentPage
      eyebrow="The details"
      title="Terms"
      breadcrumb="Terms"
      description={`The terms that apply when you browse and order from ${siteConfig.brand.name}.`}
      sections={[
        {
          heading: "Orders",
          paragraphs: [
            "An order is confirmed only after it has been accepted and payment has been verified. Prices, availability, and shipping are confirmed at checkout rather than from the preview catalogue.",
            "We may decline or cancel an order where stock is unavailable or details cannot be verified."
          ]
        },
        {
          heading: "Images and descriptions",
          paragraphs: [
            "We take care to describe each piece accurately. Small differences in stones, settings, and photography can occur."
          ]
        },
        {
          heading: "Accounts",
          paragraphs: [
            "Keep your account credentials private and notify us if you believe your account has been used without your permission."
          ]
        }
      ]}
    />
  );
}
