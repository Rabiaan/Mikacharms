import type { ProductCardProduct } from "@/types/product";

export type UserRole = "admin" | "customer";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type PaymentMethod = "cod";
export type CouponType = "percent" | "fixed";

export interface ShippingAddress {
  line1: string;
  line2?: string | null;
  city: string;
  region?: string | null;
  postal_code: string;
  country: string;
}

export interface ProductOption {
  [optionName: string]: string;
}

export interface OrderLookupItem {
  name: string;
  sku: string | null;
  price: number;
  quantity: number;
  image: string | null;
  options: ProductOption;
}

export interface LocalCartItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
}

export interface LocalWishlistItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
}

export interface ToastMessage {
  id: number;
  message: string;
}

export interface StoreContextValue {
  cartItems: LocalCartItem[];
  wishlistItems: LocalWishlistItem[];
  cartCount: number;
  wishlistCount: number;
  cartOpen: boolean;
  searchOpen: boolean;
  toasts: ToastMessage[];
  setCartOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  addToCart: (product: ProductCardProduct, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  toggleWishlist: (product: ProductCardProduct) => void;
  removeFromWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  notify: (message: string) => void;
  dismissToast: (id: number) => void;
}
