"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Category, Product, SiteSettings } from "@/lib/types";

/**
 * The catalogue and site settings, read on the server (cached) and handed to
 * client components (cart, drawers, navbar, shop filters) through context.
 */
export type SiteData = { products: Product[]; categories: Category[]; settings: SiteSettings };

const SiteDataContext = createContext<SiteData | null>(null);

export function SiteDataProvider({ value, children }: { value: SiteData; children: ReactNode }) {
  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
}

export function useSiteData() {
  const ctx = useContext(SiteDataContext);
  if (!ctx) throw new Error("useSiteData must be used inside <SiteDataProvider>");
  return ctx;
}
