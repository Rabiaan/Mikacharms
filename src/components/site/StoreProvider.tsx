"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { StoreContext } from "@/lib/store-context";
import type { ProductCardProduct } from "@/types/product";
import type { LocalCartItem, LocalWishlistItem, StoreContextValue, ToastMessage } from "@/types/store";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<LocalCartItem[]>([]);
  const [wishlistItems, setWishlistItems] = useState<LocalWishlistItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      activeTimers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const notify = useCallback((message: string) => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, message }]);
    const timer = window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3200);
    timers.current.push(timer);
  }, []);

  const addToCart = useCallback(
    (product: ProductCardProduct, quantity = 1) => {
      setCartItems((current) => {
        const existing = current.find((item) => item.productId === product.id);
        if (existing) {
          return current.map((item) =>
            item.productId === product.id
              ? { ...item, quantity: Math.min(99, item.quantity + quantity) }
              : item
          );
        }
        return [
          ...current,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            image: product.image,
            price: product.price,
            quantity
          }
        ];
      });
      notify(`${product.name} added to your bag.`);
      setCartOpen(true);
    },
    [notify]
  );

  const removeFromCart = useCallback((productId: string) => {
    setCartItems((current) => current.filter((item) => item.productId !== productId));
  }, []);

  const updateCartQuantity = useCallback((productId: string, quantity: number) => {
    setCartItems((current) =>
      quantity <= 0
        ? current.filter((item) => item.productId !== productId)
        : current.map((item) =>
            item.productId === productId ? { ...item, quantity: Math.min(99, quantity) } : item
          )
    );
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const toggleWishlist = useCallback(
    (product: ProductCardProduct) => {
      setWishlistItems((current) => {
        const exists = current.some((item) => item.productId === product.id);
        if (exists) {
          notify(`${product.name} removed from your wishlist.`);
          return current.filter((item) => item.productId !== product.id);
        }
        notify(`${product.name} saved to your wishlist.`);
        return [
          ...current,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            image: product.image,
            price: product.price
          }
        ];
      });
    },
    [notify]
  );

  const removeFromWishlist = useCallback((productId: string) => {
    setWishlistItems((current) => current.filter((item) => item.productId !== productId));
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlistItems.some((item) => item.productId === productId),
    [wishlistItems]
  );

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      cartItems,
      wishlistItems,
      cartCount: cartItems.reduce((total, item) => total + item.quantity, 0),
      wishlistCount: wishlistItems.length,
      cartOpen,
      searchOpen,
      toasts,
      setCartOpen,
      setSearchOpen,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      clearCart,
      toggleWishlist,
      removeFromWishlist,
      isWishlisted,
      notify,
      dismissToast
    }),
    [
      cartItems,
      wishlistItems,
      cartOpen,
      searchOpen,
      toasts,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      clearCart,
      toggleWishlist,
      removeFromWishlist,
      isWishlisted,
      notify,
      dismissToast
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
