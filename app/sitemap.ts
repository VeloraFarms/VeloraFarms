import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/server/catalog";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getCatalog();
  const pages = ["", "/shop", "/about", "/benefits", "/contact", "/shipping-policy", "/refund-policy", "/privacy-policy", "/terms"];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p}` })),
    ...products.map((p) => ({ url: `${SITE_URL}/products/${p.slug}` })),
  ];
}
