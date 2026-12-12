"use server";

import { revalidateTag } from "next/cache";
import { INDIAN_STATES } from "@/lib/content";
import { deliveryFee } from "@/lib/products";
import { getCatalog, getSettings, TAGS } from "@/lib/server/catalog";
import { currentCustomer } from "@/lib/server/session";
import { db } from "@/lib/server/supabase";

export type CheckoutInput = {
  name: string;
  phone: string;
  email: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  notes: string;
  coupon: string;
  items: { slug: string; qty: number }[];
};

export type OrderLine = { slug: string; name: string; size: string; qty: number; price: number; total: number };

export type PlacedOrder = {
  id: string;
  placedAt: string;
  customer: Omit<CheckoutInput, "items" | "coupon">;
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  deliveryFee: number;
  total: number;
  payment: "COD";
};

export type CheckoutResult =
  | { ok: true; order: PlacedOrder }
  | { ok: false; errors: Partial<Record<keyof CheckoutInput | "form", string>> };

const clean = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");
const cleanCode = (v: unknown) => clean(v, 30).toUpperCase();

/** Cart lines priced from the catalogue on the server, never from the browser. */
async function priceLines(items: unknown) {
  const { products } = await getCatalog();
  const lines: (OrderLine & { productId: string })[] = [];
  for (const it of Array.isArray(items) ? items : []) {
    const p = products.find((x) => x.slug === String(it?.slug));
    const qty = Math.floor(Number(it?.qty));
    if (!p || !(qty >= 1 && qty <= 10)) continue;
    lines.push({ productId: p.id, slug: p.slug, name: p.name, size: p.sizeLabel, qty, price: p.price, total: p.price * qty });
  }
  return lines;
}

const orderMessage = (msg: string) => (msg.startsWith("ORDER: ") ? msg.slice(7) : null);

export type CouponResult =
  | { ok: true; code: string; discount: number; deliveryFee: number }
  | { ok: false; error: string };

/** Checks a coupon against the cart, using the same rule as the order itself (coupon_discount in schema.sql). */
export async function applyCoupon(code: string, items: CheckoutInput["items"]): Promise<CouponResult> {
  const c = cleanCode(code);
  if (!/^[A-Z0-9_-]{3,30}$/.test(c)) return { ok: false, error: "Please enter a valid coupon code." };
  const lines = await priceLines(items);
  const subtotal = lines.reduce((a, l) => a + l.total, 0);
  if (subtotal === 0) return { ok: false, error: "Your cart is empty." };
  const { data, error } = await db().rpc("coupon_discount", { p_code: c, p_subtotal: subtotal });
  if (error) return { ok: false, error: orderMessage(error.message) ?? "We could not check this coupon. Please try again." };
  const discount = Number(data) || 0;
  const { delivery } = await getSettings();
  return { ok: true, code: c, discount, deliveryFee: deliveryFee(delivery, subtotal - discount) };
}

export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  // ordering needs an account (the checkout page sends guests to log in)
  const customer = await currentCustomer();
  if (!customer) return { ok: false, errors: { form: "Please log in to place your order. Your cart is saved." } };

  const c = {
    name: clean(input.name, 80),
    phone: clean(input.phone, 20).replace(/[\s-]/g, "").replace(/^(\+91|0)/, ""),
    email: clean(input.email, 120).toLowerCase(),
    address: clean(input.address, 300),
    landmark: clean(input.landmark, 120),
    city: clean(input.city, 80),
    state: clean(input.state, 80),
    pincode: clean(input.pincode, 10),
    notes: clean(input.notes, 500),
  };

  const errors: Extract<CheckoutResult, { ok: false }>["errors"] = {};
  if (c.name.length < 2) errors.name = "Please enter your full name.";
  if (!/^[6-9]\d{9}$/.test(c.phone)) errors.phone = "Enter a valid 10-digit mobile number.";
  if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) errors.email = "Enter a valid email address.";
  if (c.address.length < 8) errors.address = "Please enter your house number, street and area.";
  if (c.city.length < 2) errors.city = "Please enter your city.";
  if (!INDIAN_STATES.includes(c.state)) errors.state = "Please select your state.";
  if (!/^[1-9]\d{5}$/.test(c.pincode)) errors.pincode = "Enter a valid 6-digit pincode.";

  const lines = await priceLines(input.items);
  if (lines.length === 0) errors.form = "Your cart is empty, or its products are no longer available.";
  if (Object.keys(errors).length) return { ok: false, errors };

  const coupon = cleanCode(input.coupon) || null;

  const { data, error } = await db().rpc("place_order", {
    p_customer: c,
    p_lines: lines.map((l) => ({ productId: l.productId, qty: l.qty })),
    p_coupon: coupon,
    p_customer_id: customer.id,
  });
  if (error) {
    const msg = orderMessage(error.message);
    if (!msg) console.error("[order] place_order failed", error.message);
    // Stock may have changed under the customer: refresh the shop's numbers.
    revalidateTag(TAGS.catalog, "max");
    return { ok: false, errors: { form: msg ?? "We could not place your order right now. Please try again, or call us." } };
  }

  revalidateTag(TAGS.catalog, "max");
  if (coupon) revalidateTag(TAGS.coupons, "max");

  const placed = data as { id: string; orderNumber: string; total: number };
  const { data: row } = await db()
    .from("orders")
    .select("subtotal, discount, coupon_code, delivery_fee, total, items, created_at")
    .eq("id", placed.id)
    .single();

  return {
    ok: true,
    order: {
      id: placed.orderNumber,
      placedAt: row?.created_at ?? new Date().toISOString(),
      customer: c,
      lines: ((row?.items ?? []) as OrderLine[]).map((l) => ({
        slug: l.slug,
        name: l.name,
        size: l.size,
        qty: l.qty,
        price: l.price,
        total: l.price * l.qty,
      })),
      subtotal: row?.subtotal ?? 0,
      discount: row?.discount ?? 0,
      couponCode: row?.coupon_code ?? null,
      deliveryFee: row?.delivery_fee ?? 0,
      total: placed.total,
      payment: "COD",
    },
  };
}
