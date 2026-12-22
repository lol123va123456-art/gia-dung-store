"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CartItem, ProductDTO } from "./types";

interface StoreState {
  cart: CartItem[];
  compareList: ProductDTO[];
  selectedCity: string;
  isCartDrawerOpen: boolean;
  addToCart: (product: ProductDTO, qty?: number, openDrawer?: boolean) => void;
  updateCartQty: (productId: number, delta: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  setCartDrawerOpen: (open: boolean) => void;
  toggleCompare: (product: ProductDTO) => { added: boolean; message?: string };
  clearCompare: () => void;
  setSelectedCity: (city: string) => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      cart: [],
      compareList: [],
      selectedCity: "TP. Hồ Chí Minh",
      isCartDrawerOpen: false,

      addToCart: (product, qty = 1, openDrawer = true) => {
        set((state) => {
          const existing = state.cart.find((item) => item.id === product.id);
          const maxStock = Math.max(1, product.stock);
          if (existing) {
            return {
              cart: state.cart.map((item) =>
                item.id === product.id
                  ? { ...item, quantity: Math.min(maxStock, item.quantity + qty) }
                  : item
              ),
              isCartDrawerOpen: openDrawer ? true : state.isCartDrawerOpen,
            };
          }
          return {
            cart: [...state.cart, { ...product, quantity: Math.min(maxStock, qty) }],
            isCartDrawerOpen: openDrawer ? true : state.isCartDrawerOpen,
          };
        });
      },

      updateCartQty: (productId, delta) => {
        set((state) => ({
          cart: state.cart
            .map((item) =>
              item.id === productId
                ? { ...item, quantity: Math.min(Math.max(1, item.stock), item.quantity + delta) }
                : item
            )
            .filter((item) => item.quantity > 0),
        }));
      },

      removeFromCart: (productId) => {
        set((state) => ({
          cart: state.cart.filter((item) => item.id !== productId),
        }));
      },

      clearCart: () => set({ cart: [] }),

      setCartDrawerOpen: (open) => set({ isCartDrawerOpen: open }),

      toggleCompare: (product) => {
        const current = get().compareList;
        const exists = current.some((p) => p.id === product.id);
        if (exists) {
          set({ compareList: current.filter((p) => p.id !== product.id) });
          return { added: false };
        }
        if (current.length >= 3) {
          return {
            added: false,
            message: "Bạn chỉ có thể so sánh tối đa 3 sản phẩm cùng lúc.",
          };
        }
        set({ compareList: [...current, product] });
        return { added: true };
      },

      clearCompare: () => set({ compareList: [] }),

      setSelectedCity: (city) => set({ selectedCity: city }),
    }),
    {
      name: "giadungviet-store-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        cart: state.cart,
        compareList: state.compareList,
        selectedCity: state.selectedCity,
      }),
    }
  )
);
