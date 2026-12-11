"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { MAX_QTY, maxQty, type Product } from "@/lib/products";
import { useSiteData } from "./site-data";

/* ---------------------------------------------------------------------------
 * Cart + wishlist, saved in localStorage and synced across tabs.
 * An external store (useSyncExternalStore) so the server render and the first
 * client render both see an empty cart, then the saved one loads.
 * ------------------------------------------------------------------------- */

export { MAX_QTY };
const KEY = "velora-store-v1";

type State = { cart: Record<string, number>; wishlist: string[] };
const EMPTY: State = { cart: {}, wishlist: [] };

let state: State | null = null;
const listeners = new Set<() => void>();

function sanitize(raw: unknown): State {
  if (!raw || typeof raw !== "object") return EMPTY;
  const r = raw as Partial<State>;
  const cart: Record<string, number> = {};
  for (const [slug, qty] of Object.entries(r.cart ?? {})) {
    const n = Math.floor(Number(qty));
    if (n > 0) cart[slug] = Math.min(n, MAX_QTY);
  }
  // Unknown or removed products are dropped when the cart is read (useStore).
  const wishlist = Array.isArray(r.wishlist)
    ? [...new Set(r.wishlist.filter((s): s is string => typeof s === "string"))]
    : [];
  return { cart, wishlist };
}

function getSnapshot(): State {
  if (state) return state;
  try {
    const raw = window.localStorage.getItem(KEY);
    state = raw ? sanitize(JSON.parse(raw)) : EMPTY;
  } catch {
    state = EMPTY;
  }
  return state;
}

const getServerSnapshot = () => EMPTY;

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    state = null; // re-read on next snapshot
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function update(fn: (s: State) => State) {
  state = fn(getSnapshot());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep the in-memory state */
  }
  listeners.forEach((l) => l());
}

const clampQty = (n: number) => Math.max(0, Math.min(MAX_QTY, Math.floor(n)));

function setQty(slug: string, qty: number) {
  update((s) => {
    const cart = { ...s.cart };
    const n = clampQty(qty);
    if (n === 0) delete cart[slug];
    else cart[slug] = n;
    return { ...s, cart };
  });
}

export const storeActions = {
  addToCart: (slug: string, qty = 1) => setQty(slug, (getSnapshot().cart[slug] ?? 0) + qty),
  setQty,
  removeFromCart: (slug: string) => setQty(slug, 0),
  clearCart: () => update((s) => ({ ...s, cart: {} })),
  toggleWishlist: (slug: string) =>
    update((s) => ({
      ...s,
      wishlist: s.wishlist.includes(slug) ? s.wishlist.filter((x) => x !== slug) : [...s.wishlist, slug],
    })),
  removeFromWishlist: (slug: string) => update((s) => ({ ...s, wishlist: s.wishlist.filter((x) => x !== slug) })),
};

/* ------------------------------------------------------------ drawer state */

export type DrawerName = "cart" | "wishlist" | null;

const DrawerContext = createContext<{ drawer: DrawerName; setDrawer: (d: DrawerName) => void } | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [drawer, setDrawer] = useState<DrawerName>(null);
  const value = useMemo(() => ({ drawer, setDrawer }), [drawer]);
  return <DrawerContext.Provider value={value}>{children}</DrawerContext.Provider>;
}

export function useDrawer() {
  const ctx = useContext(DrawerContext);
  if (!ctx) throw new Error("useDrawer must be used inside <StoreProvider>");
  const { drawer, setDrawer } = ctx;
  const close = useCallback(() => setDrawer(null), [setDrawer]);
  return { drawer, open: setDrawer, close };
}

/* ------------------------------------------------------------------- hooks */

export type CartLine = { product: Product; qty: number; total: number };

export function useStore() {
  const s = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const { products } = useSiteData();
  return useMemo(() => {
    const bySlug = new Map(products.map((p) => [p.slug, p]));
    // keep the catalogue order so lines don't jump around; never more than is in stock
    const lines: CartLine[] = products
      .filter((p) => s.cart[p.slug] && maxQty(p) > 0)
      .map((p) => {
        const qty = Math.min(s.cart[p.slug], maxQty(p));
        return { product: p, qty, total: p.price * qty };
      });
    return {
      cart: s.cart,
      lines,
      count: lines.reduce((a, l) => a + l.qty, 0),
      subtotal: lines.reduce((a, l) => a + l.total, 0),
      wishlist: s.wishlist,
      wishlistProducts: s.wishlist.map((slug) => bySlug.get(slug)).filter((p): p is Product => !!p),
      /** cart lines for products that are now sold out (shown so the customer knows) */
      soldOut: products.filter((p) => s.cart[p.slug] && maxQty(p) === 0),
      ...storeActions,
    };
  }, [s, products]);
}

const noopSubscribe = () => () => {};

/** false during the server render and hydration, true afterwards */
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
