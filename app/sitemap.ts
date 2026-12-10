import type { MetadataRoute } from "next";
import { PRODUCTS } from "@/lib/products";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/shop", "/about", "/contact", "/shipping-policy", "/refund-policy", "/privacy-policy", "/terms"];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p}` })),
    ...PRODUCTS.map((p) => ({ url: `${SITE_URL}/products/${p.slug}` })),
  ];
}
