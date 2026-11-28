import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import ContentPage from "@/components/site/ContentPage";

export const metadata: Metadata = {
  title: `Frequently asked questions | ${siteConfig.brand.name}`,
  description: `Answers to common ${siteConfig.brand.name} questions.`
};

export default function FaqPage() {
  return (
    <ContentPage
      eyebrow="Good to know"
      title="FAQs"
      breadcrumb="FAQs"
      description="Answers to the questions we hear most often."
      sections={[
        {
          heading: "Do you offer insured shipping?",
          paragraphs: [
            "Yes. Every order includes complimentary insured shipping. Delivery times are confirmed when your order is processed."
          ]
        },
        {
          heading: "How do I check my order status?",
          paragraphs: [
            "Use the track order page with your order number. Guest orders also require the secure lookup token included with your confirmation."
          ]
        },
        {
          heading: "Can I change or cancel an order?",
          paragraphs: [
            "Contact us as soon as possible. Once an order has been prepared for dispatch, changes may no longer be possible."
          ]
        },
        {
          heading: "How should I care for my jewelry?",
          paragraphs: [
            "Store pieces separately, avoid contact with perfume and cleaning products, and clean them gently with a soft cloth. More detail is on the materials and care page."
          ]
        }
      ]}
    />
  );
}
