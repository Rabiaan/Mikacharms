import AboutSection from "@/components/home/AboutSection";
import CategoryQuadrants from "@/components/home/CategoryQuadrants";
import CollectionStory from "@/components/home/CollectionStory";
import Hero from "@/components/home/Hero";
import ProductCatalog from "@/components/home/ProductCatalog";
import Ticker from "@/components/home/Ticker";
import { getCategoryHighlights, getHomeProductTabs } from "@/lib/products";

export default async function HomePage() {
  const [tabs, categories] = await Promise.all([getHomeProductTabs(), getCategoryHighlights()]);

  return (
    <div id="app" className="relative min-h-screen bg-[#F7F5F0] text-[#1E1B18] flex flex-col font-sans selection:bg-[#201E1C] selection:text-[#F7F5F0]">
      <Hero />
      <Ticker />
      <main className="flex-grow">
        <CollectionStory product={tabs[0]?.products[0]} />
        <AboutSection />
        <CategoryQuadrants categories={categories} />
        <ProductCatalog tabs={tabs} />
      </main>
    </div>
  );
}
