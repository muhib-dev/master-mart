"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Product } from "@/modules/products/types/product.types";
import type { CommerceSettings } from "@/modules/settings/types/setting.types";

const STORAGE_KEY = "master_mart_cart";

export type CartItem = {
  product: Product;
  quantity: number;
};

type CartContextValue = {
  items: CartItem[];
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  addToCart: (product: Product) => boolean;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  getQuantity: (productId: string) => number;
  totalQuantity: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  commerce: CommerceSettings;
};

const CartContext = createContext<CartContextValue | null>(null);

/**
 * Cart state is CLIENT-ONLY (localStorage + context) — deliberately no cookie,
 * so reading it can never drag a public route into dynamic rendering.
 * Delivery pricing is baked in from the public layout at build/revalidate time.
 */
export function CartProvider({
  children,
  commerce,
}: {
  children: ReactNode;
  commerce: CommerceSettings;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setOpen] = useState(false);

  useEffect(() => {
    try {
      const cached = window.localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // storage unavailable — start empty
    }
  }, []);

  const persist = useCallback((next: CartItem[]) => {
    setItems(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const addToCart = useCallback(
    (product: Product): boolean => {
      const existing = items.find((i) => i.product._id === product._id);
      const inCart = existing?.quantity ?? 0;
      if (inCart >= product.stock) return false;
      const next = existing
        ? items.map((i) =>
            i.product._id === product._id ? { ...i, quantity: i.quantity + 1 } : i
          )
        : [...items, { product, quantity: 1 }];
      persist(next);
      return true;
    },
    [items, persist]
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      const existing = items.find((i) => i.product._id === productId);
      if (!existing) return;
      const next =
        existing.quantity <= 1
          ? items.filter((i) => i.product._id !== productId)
          : items.map((i) =>
              i.product._id === productId ? { ...i, quantity: i.quantity - 1 } : i
            );
      persist(next);
    },
    [items, persist]
  );

  const clearCart = useCallback(() => persist([]), [persist]);

  const getQuantity = useCallback(
    (productId: string) => items.find((i) => i.product._id === productId)?.quantity ?? 0,
    [items]
  );

  const value = useMemo<CartContextValue>(() => {
    const subtotal = items.reduce(
      (sum, i) => sum + (i.product.discountPrice ?? i.product.price) * i.quantity,
      0
    );
    const deliveryFee =
      subtotal > 0
        ? commerce.freeDeliveryEnabled && subtotal >= commerce.freeDeliveryThreshold
          ? 0
          : commerce.deliveryFee
        : 0;
    return {
      items,
      isOpen,
      setOpen,
      addToCart,
      removeFromCart,
      clearCart,
      getQuantity,
      totalQuantity: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      commerce,
    };
  }, [
    items,
    isOpen,
    addToCart,
    removeFromCart,
    clearCart,
    getQuantity,
    commerce,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
