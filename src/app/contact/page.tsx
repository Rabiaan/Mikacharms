import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import ContentPage from "@/components/site/ContentPage";

export const metadata: Metadata = {
  title: `Contact | ${siteConfig.brand.name}`,
  description: `Get in touch with ${siteConfig.brand.name}.`
};

export default function ContactPage() {
  return (
    <ContentPage
      eyebrow="Get in touch"
      title="Contact"
      breadcrumb="Contact"
      description="Questions about a piece, an order, or a repair? We are here to help."
      sections={[
        {
          heading: "Before you write",
          paragraphs: [
            "Most questions are answered in the frequently asked questions or in the shipping and returns notes. Order status can be checked from the track order page with your order number and guest token."
          ]
        },
        {
          heading: "Email",
          paragraphs: [
            "Public contact details are configured in the site settings. Until they are published, please use the contact information provided with your order confirmation."
          ]
        }
      ]}
    />
  );
}
