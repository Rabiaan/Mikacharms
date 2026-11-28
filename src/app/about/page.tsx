import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import ContentPage from "@/components/site/ContentPage";

export const metadata: Metadata = {
  title: `Our story | ${siteConfig.brand.name}`,
  description: `The story behind ${siteConfig.brand.name} fine jewelry.`
};

export default function AboutPage() {
  return (
    <ContentPage
      eyebrow="Our story"
      title="About"
      breadcrumb="About"
      description="Fine jewelry made to be worn, kept, and passed on."
      sections={[
        {
          heading: "A house built on detail",
          paragraphs: [
            `${siteConfig.brand.name} is a jewelry house focused on quiet, considered design. Each piece begins with a sketch and ends with a hand-finished setting, so the details reward a closer look.`,
            "We work in small collections rather than endless catalogues. That lets us give each design the time it needs, from stone selection to the final polish."
          ]
        },
        {
          heading: "Materials we trust",
          paragraphs: [
            "Our creations are offered in 18k yellow gold, 18k white gold, and platinum 950. Stones are selected for clarity and character, then set by hand.",
            "Every order is packed with care and accompanied by guidance on how to keep your piece looking its best."
          ]
        },
        {
          heading: "Made for real life",
          paragraphs: [
            "Jewelry should feel at home in everyday rituals as well as on memorable occasions. Our pieces are designed to be worn often, layered freely, and kept for years."
          ]
        }
      ]}
    />
  );
}
