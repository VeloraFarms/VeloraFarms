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
