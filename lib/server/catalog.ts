import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cleanPage } from "../pages";
import { cleanContent, cleanDelivery, cleanStore } from "../settings";
import type { Category, CheckoutCoupon, PageContent, PageKey, Product, PublicReview, SiteSettings, Testimonial } from "../types";
import { PRODUCT_COLUMNS, toCategory, toProduct } from "./mappers";
import { db, must } from "./supabase";

// Cached reads for the storefront. Each one is tagged; admin changes and new
// orders expire the tag so the site shows the change on the next request.
export const TAGS = {
  catalog: "catalog",
  settings: "settings",
  reviews: "reviews",
  coupons: "coupons",
} as const;

/** Active categories and products (in the order the admin set), with review averages. */
export async function getCatalog(): Promise<{ categories: Category[]; products: Product[] }> {
  "use cache";
  cacheTag(TAGS.catalog, TAGS.reviews);
  cacheLife("hours");

  const [cats, groups, prods, reviews] = await Promise.all([
    db().from("categories").select("*").eq("is_active", true).order("sort_order").order("name"),
    db().from("product_groups").select("id").eq("is_active", true),
    db().from("products").select(PRODUCT_COLUMNS).eq("is_active", true).order("sort_order").order("created_at"),
    db().from("reviews").select("product_id, rating").eq("status", "approved"),
  ]);

  const stats = new Map<string, { sum: number; n: number }>();
  for (const r of must(reviews)) {
    const s = stats.get(r.product_id) ?? { sum: 0, n: 0 };
    s.sum += r.rating;
    s.n += 1;
    stats.set(r.product_id, s);
  }

  const categories = must(cats).map(toCategory);
  const activeIds = new Set(categories.map((c) => c.id));
  const liveGroups = new Set(must(groups).map((g) => g.id as string));
  const products = must(prods)
    // a size of a hidden product, or in a hidden category, is hidden too
    .filter((p) => (!p.group_id || liveGroups.has(p.group_id)) && (!p.category_id || activeIds.has(p.category_id)))
    .map((p) => {
      const s = stats.get(p.id);
      return toProduct(p, s ? { rating: Math.round((s.sum / s.n) * 10) / 10, reviews: s.n } : undefined);
    });

  return { categories, products };
}

export async function getProduct(slug: string) {
  const { products } = await getCatalog();
  return products.find((p) => p.slug === slug) ?? null;
}

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(TAGS.settings);
  cacheLife("hours");
  const rows = must(await db().from("settings").select("key, value"));
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  return { store: cleanStore(get("store")), delivery: cleanDelivery(get("delivery")), content: cleanContent(get("content")) };
}

/** One page's words and pictures (Admin > Pages), with the original copy as defaults. */
export async function getPage<K extends PageKey>(key: K): Promise<PageContent[K]> {
  "use cache";
  cacheTag(TAGS.settings);
  cacheLife("hours");
  const { data, error } = await db().from("settings").select("value").eq("key", key).maybeSingle();
  if (error) throw new Error(error.message);
  return cleanPage(key, data?.value);
}

/** Approved reviews for these products (the sizes of one ghee), newest first. */
export async function getProductReviews(productIds: string[]): Promise<PublicReview[]> {
  "use cache";
  cacheTag(TAGS.reviews);
  cacheLife("hours");
  const rows = must(
    await db()
      .from("reviews")
      .select("id, name, title, body, rating, created_at")
      .in("product_id", productIds)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(50),
  );
  return rows.map((r) => ({ id: r.id, name: r.name, title: r.title, body: r.body, rating: r.rating, createdAt: r.created_at }));
}

/** Approved reviews the admin marked "Show on homepage". */
export async function getTestimonials(): Promise<Testimonial[]> {
  "use cache";
  cacheTag(TAGS.reviews);
  cacheLife("hours");
  const rows = must(
    await db()
      .from("reviews")
      .select("name, body")
      .eq("status", "approved")
      .eq("is_featured", true)
      .order("created_at", { ascending: false })
      .limit(12),
  );
  return rows.map((r) => ({ name: r.name, text: r.body }));
}

/** Coupons the admin chose to suggest on the checkout page, usable right now. */
export async function getCheckoutCoupons(): Promise<CheckoutCoupon[]> {
  "use cache";
  cacheTag(TAGS.coupons);
  cacheLife("minutes");
  const rows = must(
    await db()
      .from("coupons")
      .select("code, description, kind, value, min_order, max_discount, starts_at, expires_at, usage_limit, used_count")
      .eq("is_active", true)
      .eq("show_at_checkout", true)
      .order("min_order"),
  );
  const now = Date.now();
  return rows
    .filter(
      (c) =>
        (!c.starts_at || new Date(c.starts_at).getTime() <= now) &&
        (!c.expires_at || new Date(c.expires_at).getTime() > now) &&
        (c.usage_limit == null || c.used_count < c.usage_limit),
    )
    .map((c) => ({
      code: c.code,
      description: c.description,
      kind: c.kind,
      value: c.value,
      minOrder: c.min_order,
      maxDiscount: c.max_discount,
    }));
}
