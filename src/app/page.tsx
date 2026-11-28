import AboutSection from "@/components/home/AboutSection";
import CategoryQuadrants from "@/components/home/CategoryQuadrants";
import CollectionStory from "@/components/home/CollectionStory";
import Hero from "@/components/home/Hero";
import ProductCatalog from "@/components/home/ProductCatalog";
import Ticker from "@/components/home/Ticker";
import { getCategoryHighlights, getFeaturedProducts } from "@/lib/products";

export default async function HomePage() {
  const [products, categories] = await Promise.all([getFeaturedProducts(), getCategoryHighlights()]);

  return (
    <div id="app" className="relative min-h-screen bg-[#F7F5F0] text-[#1E1B18] flex flex-col font-sans selection:bg-[#201E1C] selection:text-[#F7F5F0]">
      <Hero />
      <Ticker />
      <main className="flex-grow">
        <CollectionStory product={products[0]} />
        <AboutSection />
        <CategoryQuadrants categories={categories} />
          <ProductCatalog products={products} />
      </main>
    </div>
  );
}
