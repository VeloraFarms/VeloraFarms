// Helpers for products and money. Safe to import anywhere (server or browser).
// The catalogue itself lives in the database (see lib/server/catalog.ts).
import type { CheckoutCoupon, DeliverySettings, Product } from "./types";

export type { Product } from "./types";

/** % off the MRP, rounded down (never overstates the discount) */
export const discountPct = (p: Pick<Product, "price" | "mrp">) =>
  p.mrp && p.mrp > p.price ? Math.floor(((p.mrp - p.price) / p.mrp) * 100) : 0;

export const formatINR = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const fullName = (p: Pick<Product, "name" | "sizeLabel">) => `${p.name} ${p.sizeLabel}`.trim();

/**
 * One kind of ghee with all its jar sizes. Each size is its own product row
 * (own price, stock and photos); sizes of one ghee share a product group.
 */
export type ProductGroup = { key: string; variants: Product[] };

/** Sizes grouped into one entry per product, in catalogue order (Admin sort order: smallest jar first). An old product without a group stands alone. */
export function groupProducts(products: Product[]): ProductGroup[] {
  const groups = new Map<string, Product[]>();
  for (const p of products) {
    const key = p.groupId ?? `product:${p.id}`;
    const list = groups.get(key);
    if (list) list.push(p);
    else groups.set(key, [p]);
  }
  return [...groups].map(([key, variants]) => ({ key, variants }));
}

/** Price per litre (or kg), read from the size label: "0.5 L", "500 ml", "1 kg", "500 g". Null when the label has no amount. */
export function unitPrice(p: Pick<Product, "price" | "sizeLabel">): { value: number; unit: "L" | "kg" } | null {
  const m = /(\d+(?:\.\d+)?)\s*(ml|l|ltr|litre|liter|g|gm|kg)\b/i.exec(p.sizeLabel);
  if (!m) return null;
  const n = Number(m[1]);
  const u = m[2].toLowerCase();
  const qty = u === "ml" || u === "g" || u === "gm" ? n / 1000 : n;
  if (!qty) return null;
  return { value: Math.round(p.price / qty), unit: u === "g" || u === "gm" || u === "kg" ? "kg" : "L" };
}

/** "₹1,200 / L", or "" when the size has no amount. */
export function unitPriceText(p: Pick<Product, "price" | "sizeLabel">) {
  const u = unitPrice(p);
  return u ? `${formatINR(u.value)} / ${u.unit}` : "";
}

/** The size of one ghee that costs least per litre, if it is in stock and clearly the cheapest; else null. */
export function bestValueId(sizes: Product[]): string | null {
  const priced = sizes
    .map((p) => ({ p, u: unitPrice(p) }))
    .filter((x): x is { p: Product; u: NonNullable<ReturnType<typeof unitPrice>> } => !!x.u && x.p.stock > 0);
  if (priced.length < 2) return null;
  priced.sort((a, b) => a.u.value - b.u.value);
  return priced[0].u.value < priced[1].u.value ? priced[0].p.id : null;
}

/** Star rating of one ghee across all its sizes (reviews are kept per size). */
export function combinedRating(sizes: Pick<Product, "rating" | "reviewCount">[]) {
  const count = sizes.reduce((a, x) => a + (x.reviewCount ?? 0), 0);
  const rating = count ? Math.round((sizes.reduce((a, x) => a + (x.rating ?? 0) * (x.reviewCount ?? 0), 0) / count) * 10) / 10 : 0;
  return { rating, count };
}

/** How many of this product one order may hold. */
export const MAX_QTY = 10;
export const maxQty = (p: Pick<Product, "stock">) => Math.max(0, Math.min(MAX_QTY, p.stock));

/** lifestyle shots shown after the product photos in the gallery */
export const GALLERY_EXTRAS = [
  { src: "/images/ghee-pour.png", alt: "Golden ghee pouring from a wooden spoon into a bowl" },
];

/** Delivery charge for an order value (after discount). Same rule as place_order in schema.sql. */
export const deliveryFee = (d: DeliverySettings, amount: number) =>
  d.flatFee <= 0 || (d.freeAbove > 0 && amount >= d.freeAbove) ? 0 : d.flatFee;

/** "Free shipping across India", "Free shipping above ₹999" or "Shipping ₹60 per order". */
export function shippingText(d: DeliverySettings) {
  if (d.flatFee <= 0) return "Free shipping across India";
  if (d.freeAbove > 0) return `Free shipping above ${formatINR(d.freeAbove)}`;
  return `Shipping ${formatINR(d.flatFee)} per order`;
}

/** Discount a coupon gives on a subtotal. Same rule as coupon_discount in schema.sql. */
export function couponDiscount(c: CheckoutCoupon, subtotal: number) {
  if (subtotal < c.minOrder) return 0;
  let d = c.kind === "percent" ? Math.floor((subtotal * Math.min(c.value, 100)) / 100) : c.value;
  if (c.maxDiscount) d = Math.min(d, c.maxDiscount);
  return Math.min(d, subtotal);
}

export const couponLabel = (c: Pick<CheckoutCoupon, "kind" | "value" | "maxDiscount">) =>
  c.kind === "percent"
    ? `${c.value}% off${c.maxDiscount ? ` up to ${formatINR(c.maxDiscount)}` : ""}`
    : `${formatINR(c.value)} off`;
