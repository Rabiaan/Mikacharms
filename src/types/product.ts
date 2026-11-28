export interface ProductCardProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  image: string;
  hoverImage: string | null;
  categoryName: string;
  categorySlug: string;
  stock: number;
  isNew: boolean;
  isBestseller: boolean;
  specs: string[];
}

export type ProductMetalValue = "18k-yellow-gold" | "18k-white-gold" | "platinum-950";

export interface HomeCatalogProduct extends ProductCardProduct {
  metal: ProductMetalValue;
}

export interface ProductCatalogTab {
  id: string;
  label: string;
  href: string;
  total: number;
  products: HomeCatalogProduct[];
}

export interface CategoryHighlight {
  label: string;
  href: string;
  image: string;
  alt: string;
  productHref: string;
  productName: string;
  priceLabel: string;
  product: ProductCardProduct | null;
}
