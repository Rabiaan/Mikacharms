import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import ContentPage from "@/components/site/ContentPage";

export const metadata: Metadata = {
  title: `Materials & care | ${siteConfig.brand.name}`,
  description: `How to care for ${siteConfig.brand.name} gold and platinum jewelry.`
};

export default function MaterialsCarePage() {
  return (
    <ContentPage
      eyebrow="Care guide"
      title="Materials & care"
      breadcrumb="Materials & care"
      description="Simple habits that keep fine jewelry looking its best."
      sections={[
        {
          heading: "Gold and platinum",
          paragraphs: [
            "Our pieces are offered in 18k yellow gold, 18k white gold, and platinum 950. These metals are durable but can still scratch, so store each piece separately in a soft pouch or lined box."
          ]
        },
        {
          heading: "Everyday wear",
          paragraphs: [
            "Put jewelry on after applying perfume, lotion, or hair products. Remove it before swimming, exercising, or using household cleaners."
          ]
        },
        {
          heading: "Cleaning",
          paragraphs: [
            "Wipe pieces with a dry, soft cloth after wear. For a deeper clean, use mild soap and lukewarm water, then dry thoroughly. Have settings checked periodically by a professional."
          ]
        }
      ]}
    />
  );
}
