import "server-only";

import { siteConfig } from "@/config/site";
import { formatCompactMoney } from "@/lib/utils";
import type { CategoryHighlight, HomeCatalogProduct, ProductCardProduct, ProductCatalogTab, ProductMetalValue } from "@/types/product";

const staticProducts: ProductCardProduct[] = [
  {
    id: "static-rings-01",
    name: "Solitaire Ring",
    slug: "solitaire-ring",
    description: "A single-stone ring in a polished band.",
    price: 1890,
    compareAtPrice: null,
    image: "/assets/images/mikucharms_rings_stone_pedestal.webp",
    hoverImage: "/assets/images/mikucharms_hero_hand_full.webp",
    categoryName: "Rings",
    categorySlug: "rings",
    stock: 4,
    isNew: true,
    isBestseller: true,
    specs: ["A single-stone ring in a polished band."]
  },
  {
    id: "static-rings-02",
    name: "Stack Band",
    slug: "stack-band",
    description: "A slim band designed for everyday layering.",
    price: 760,
    compareAtPrice: 890,
    image: "/assets/images/mikucharms_rings_stone_pedestal.webp",
    hoverImage: null,
    categoryName: "Rings",
    categorySlug: "rings",
    stock: 0,
    isNew: false,
    isBestseller: false,
    specs: ["A slim band designed for everyday layering."]
  },
  {
    id: "static-rings-03",
    name: "Halo Ring",
    slug: "halo-ring",
    description: "A central stone framed by a fine halo setting.",
    price: 2450,
    compareAtPrice: null,
    image: "/assets/images/mikucharms_rings_stone_pedestal.webp",
    hoverImage: "/assets/images/mikucharms_hero_hand_full.webp",
    categoryName: "Rings",
    categorySlug: "rings",
    stock: 2,
    isNew: true,
    isBestseller: true,
    specs: ["A central stone framed by a fine halo setting."]
  },
  {
    id: "static-rings-04",
    name: "Signet Ring",
    slug: "signet-ring",
    description: "A smooth signet ring with a rounded face.",
    price: 1320,
    compareAtPrice: null,
    image: "/assets/images/mikucharms_rings_stone_pedestal.webp",
    hoverImage: null,
    categoryName: "Rings",
    categorySlug: "rings",
    stock: 6,
    isNew: false,
    isBestseller: false,
    specs: ["A smooth signet ring with a rounded face."]
  },
  {
    id: "static-earrings-01",
    name: "Hoop Earrings",
    slug: "hoop-earrings",
    description: "Lightweight hoops with a clean circular profile.",
    price: 940,
    compareAtPrice: null,
    image: "/assets/images/mikucharms_earrings_stone_pedestal.webp",
    hoverImage: "/assets/images/mikucharms_hero_hand_full.webp",
    categoryName: "Earrings",
    categorySlug: "earrings",
    stock: 8,
    isNew: false,
    isBestseller: true,
    specs: ["Lightweight hoops with a clean circular profile."]
  },
  {
    id: "static-earrings-02",
    name: "Drop Earrings",
    slug: "drop-earrings",
    description: "A simple drop silhouette with a polished finish.",
    price: 1180,
    compareAtPrice: 1390,
    image: "/assets/images/mikucharms_earrings_stone_pedestal.webp",
    hoverImage: null,
    categoryName: "Earrings",
    categorySlug: "earrings",
    stock: 3,
    isNew: true,
    isBestseller: false,
    specs: ["A simple drop silhouette with a polished finish."]
  },
  {
    id: "static-earrings-03",
    name: "Stud Earrings",
    slug: "stud-earrings",
    description: "Compact studs with a single stone setting.",
    price: 690,
    compareAtPrice: null,
    image: "/assets/images/mikucharms_earrings_stone_pedestal.webp",
    hoverImage: null,
    categoryName: "Earrings",
    categorySlug: "earrings",
    stock: 5,
    isNew: false,
    isBestseller: false,
    specs: ["Compact studs with a single stone setting."]
  },
  {
    id: "static-earrings-04",
    name: "Twisted Hoops",
    slug: "twisted-hoops",
    description: "A twisted hoop profile with a soft sheen.",
    price: 1020,
    compareAtPrice: null,
    image: "/assets/images/mikucharms_earrings_stone_pedestal.webp",
    hoverImage: "/assets/images/mikucharms_hero_hand_full.webp",
    categoryName: "Earrings",
    categorySlug: "earrings",
    stock: 0,
    isNew: true,
    isBestseller: true,
    specs: ["A twisted hoop profile with a soft sheen."]
  },
  {
    id: "static-necklaces-01",
    name: "Pendant Necklace",
    slug: "pendant-necklace",
    description: "A fine chain with a centered pendant.",
    price: 1350,
    compareAtPrice: null,
    image: "/assets/images/mikucharms_necklace_stone_pedestal.webp",
    hoverImage: "/assets/images/mikucharms_hero_hand_full.webp",
    categoryName: "Necklaces",
    categorySlug: "necklaces",
    stock: 7,
    isNew: true,
    isBestseller: true,
    specs: ["A fine chain with a centered pendant."]
  },
  {
    id: "static-necklaces-02",
    name: "Chain Necklace",
    slug: "chain-necklace",
    description: "A simple chain designed for daily wear.",
    price: 880,
    compareAtPrice: null,
    image: "/assets/images/mikucharms_necklace_stone_pedestal.webp",
    hoverImage: null,
    categoryName: "Necklaces",
    categorySlug: "necklaces",
    stock: 4,
    isNew: false,
    isBestseller: false,
    specs: ["A simple chain designed for daily wear."]
  },
  {
    id: "static-necklaces-03",
    name: "Line Necklace",
    slug: "line-necklace",
    description: "A straight line of stones across the neckline.",
    price: 2180,
    compareAtPrice: null,
    image: "/assets/images/mikucharms_necklace_stone_pedestal.webp",
    hoverImage: "/assets/images/mikucharms_hero_hand_full.webp",
    categoryName: "Necklaces",
    categorySlug: "necklaces",
    stock: 2,
    isNew: true,
    isBestseller: true,
    specs: ["A straight line of stones across the neckline."]
  },
  {
    id: "static-bracelets-01",
    name: "Pave Bangle",
    slug: "pave-bangle",
    description: "A slim bangle with a fine pave surface.",
    price: 1450,
    compareAtPrice: null,
    image: "/assets/images/mikucharms_bracelet_stone_pedestal.webp",
    hoverImage: "/assets/images/mikucharms_hero_hand_full.webp",
    categoryName: "Bracelets",
    categorySlug: "bracelets",
    stock: 5,
    isNew: true,
    isBestseller: true,
    specs: ["A slim bangle with a fine pave surface."]
  },
  {
    id: "static-bracelets-02",
    name: "Chain Bracelet",
    slug: "chain-bracelet",
    description: "A light chain bracelet with a polished clasp.",
    price: 720,
    compareAtPrice: 840,
    image: "/assets/images/mikucharms_bracelet_stone_pedestal.webp",
    hoverImage: null,
    categoryName: "Bracelets",
    categorySlug: "bracelets",
    stock: 0,
    isNew: false,
    isBestseller: false,
    specs: ["A light chain bracelet with a polished clasp."]
  },
  {
    id: "static-bracelets-03",
    name: "Cuff Bracelet",
    slug: "cuff-bracelet",
    description: "An open cuff with a smooth rounded profile.",
    price: 980,
    compareAtPrice: null,
    image: "/assets/images/mikucharms_bracelet_stone_pedestal.webp",
    hoverImage: null,
    categoryName: "Bracelets",
    categorySlug: "bracelets",
    stock: 6,
    isNew: false,
    isBestseller: false,
    specs: ["An open cuff with a smooth rounded profile."]
  }
];

const productMetals: Record<string, ProductMetalValue> = {
  "solitaire-ring": "platinum-950",
  "stack-band": "18k-yellow-gold",
  "halo-ring": "18k-white-gold",
  "signet-ring": "18k-yellow-gold",
  "hoop-earrings": "18k-yellow-gold",
  "drop-earrings": "platinum-950",
  "stud-earrings": "18k-white-gold",
  "twisted-hoops": "18k-yellow-gold",
  "pendant-necklace": "platinum-950",
  "chain-necklace": "18k-yellow-gold",
  "line-necklace": "18k-white-gold",
  "pave-bangle": "18k-white-gold",
  "chain-bracelet": "18k-yellow-gold",
  "cuff-bracelet": "platinum-950"
};

export const productSortOptions = ["featured", "price-low", "price-high", "rating"] as const;
export type ProductSort = (typeof productSortOptions)[number];

export const productMetalOptions = ["18k-yellow-gold", "18k-white-gold", "platinum-950"] as const;
export type ProductMetal = (typeof productMetalOptions)[number];

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isProductSort(value: string | undefined): value is ProductSort {
  return productSortOptions.some((option) => option === value);
}

export function isProductMetal(value: string | undefined): value is ProductMetal {
  return productMetalOptions.some((option) => option === value);
}

export function getAllProducts(): ProductCardProduct[] {
  return staticProducts;
}

export function getProductBySlug(slug: string): ProductCardProduct | null {
  if (!slugPattern.test(slug)) {
    return null;
  }
  return staticProducts.find((product) => product.slug === slug) ?? null;
}

export function getProductsByCategory(slug: string): ProductCardProduct[] {
  if (!slugPattern.test(slug)) {
    return [];
  }
  if (slug === "high-jewelry") {
    return staticProducts.filter((product) => product.isBestseller);
  }
  return staticProducts.filter((product) => product.categorySlug === slug);
}

export function getProductsByMetal(metal: ProductMetal): ProductCardProduct[] {
  return staticProducts.filter((product) => productMetals[product.slug] === metal);
}

export function sortProducts(products: ProductCardProduct[], sort: ProductSort): ProductCardProduct[] {
  const sorted = [...products];
  if (sort === "price-low") {
    return sorted.sort((a, b) => a.price - b.price);
  }
  if (sort === "price-high") {
    return sorted.sort((a, b) => b.price - a.price);
  }
  if (sort === "rating") {
    return sorted.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller));
  }
  return sorted;
}

export function searchProducts(query: string): ProductCardProduct[] {
  const normalized = query.trim().toLowerCase().slice(0, 120);
  if (!normalized) {
    return [];
  }
  return staticProducts.filter((product) =>
    [product.name, product.description, product.categoryName, ...product.specs]
      .join(" ")
      .toLowerCase()
      .includes(normalized)
  );
}

export async function getFeaturedProducts(): Promise<ProductCardProduct[]> {
  return staticProducts;
}

export async function getHomeProductTabs(): Promise<ProductCatalogTab[]> {
  const orderedProducts = staticProducts
    .map((product, index) => ({ product, index }))
    .sort((a, b) => {
      const rank = (item: ProductCardProduct) => (item.isBestseller ? 0 : item.isNew ? 1 : 2);
      return rank(a.product) - rank(b.product) || a.index - b.index;
    })
    .map(({ product }) => ({
      ...product,
      metal: productMetals[product.slug] ?? "18k-yellow-gold"
    } satisfies HomeCatalogProduct));

  const tabs: ProductCatalogTab[] = [
    {
      id: "all",
      label: "All Creations",
      href: siteConfig.routes.shop,
      total: orderedProducts.length,
      products: orderedProducts.slice(0, 6)
    }
  ];

  for (const category of siteConfig.categoryLinks) {
    const categoryProducts =
      category.slug === "high-jewelry"
        ? orderedProducts.filter((product) => product.isBestseller)
        : orderedProducts.filter((product) => product.categorySlug === category.slug);

    if (categoryProducts.length === 0) {
      continue;
    }

    tabs.push({
      id: category.slug,
      label: category.label,
      href: category.href,
      total: categoryProducts.length,
      products: categoryProducts.slice(0, 6)
    });
  }

  return tabs;
}

export async function getCategoryHighlights(): Promise<CategoryHighlight[]> {
  return siteConfig.categoryLinks.slice(0, 4).map((category) => {
    const product = staticProducts.find((item) => item.categorySlug === category.slug) ?? null;

    return {
      label: category.label,
      href: category.href,
      image: category.image,
      alt: category.alt,
      productHref: product ? `/products/${product.slug}` : siteConfig.routes.shop,
      productName: product?.name ?? "[PLACEHOLDER]",
      priceLabel: product ? `from ${formatCompactMoney(product.price)}` : "[PLACEHOLDER]",
      product
    };
  });
}
