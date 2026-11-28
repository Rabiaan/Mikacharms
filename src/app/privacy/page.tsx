import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import ContentPage from "@/components/site/ContentPage";

export const metadata: Metadata = {
  title: `Privacy | ${siteConfig.brand.name}`,
  description: `How ${siteConfig.brand.name} handles personal information.`
};

export default function PrivacyPage() {
  return (
    <ContentPage
      eyebrow="Your information"
      title="Privacy"
      breadcrumb="Privacy"
      description="What we collect, why we collect it, and how it is protected."
      sections={[
        {
          heading: "What we collect",
          paragraphs: [
            "We collect only the details needed to create an account, fulfil an order, and answer a request: contact details, shipping address, order contents, and the messages you send us.",
            "Payment details are handled by the payment provider. Full card numbers are never stored on this site."
          ]
        },
        {
          heading: "How we use it",
          paragraphs: [
            "Information is used to process orders, provide support, and meet legal obligations. Marketing messages are sent only where consent has been given."
          ]
        },
        {
          heading: "Access and deletion",
          paragraphs: [
            "You can review your account details and orders after signing in. To request a copy of your data or ask for deletion, contact us with the email address used for your account."
          ]
        }
      ]}
    />
  );
}
