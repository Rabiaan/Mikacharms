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
