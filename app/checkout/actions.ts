"use server";

import { randomInt } from "node:crypto";
import { INDIAN_STATES } from "@/lib/content";
import { getProduct } from "@/lib/products";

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
  items: { slug: string; qty: number }[];
};

export type OrderLine = { slug: string; name: string; size: string; qty: number; price: number; total: number };

export type PlacedOrder = {
  id: string;
  placedAt: string;
  customer: Omit<CheckoutInput, "items">;
  lines: OrderLine[];
  total: number;
  payment: "COD";
};

export type CheckoutResult =
  | { ok: true; order: PlacedOrder }
  | { ok: false; errors: Partial<Record<keyof CheckoutInput | "form", string>> };

const clean = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");

export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const c = {
    name: clean(input.name, 80),
    phone: clean(input.phone, 20).replace(/[\s-]/g, "").replace(/^(\+91|0)/, ""),
    email: clean(input.email, 120),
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

  // Prices always come from the catalogue on the server, never from the browser.
  const lines: OrderLine[] = [];
  for (const it of Array.isArray(input.items) ? input.items : []) {
    const p = getProduct(String(it?.slug));
    const qty = Math.floor(Number(it?.qty));
    if (!p || !(qty >= 1 && qty <= 10)) continue;
    lines.push({ slug: p.slug, name: p.name, size: p.sizeLabel, qty, price: p.price, total: p.price * qty });
  }
  if (lines.length === 0) errors.form = "Your cart is empty.";

  if (Object.keys(errors).length) return { ok: false, errors };

  const order: PlacedOrder = {
    id: `VF${Date.now().toString(36).toUpperCase()}${randomInt(100, 999)}`,
    placedAt: new Date().toISOString(),
    customer: c,
    lines,
    total: lines.reduce((a, l) => a + l.total, 0),
    payment: "COD",
  };

  // TODO: orders are not stored anywhere yet. Save them to a database or order system before launch.
  // For now, if ORDER_WEBHOOK_URL is set (e.g. a Google Apps Script, Zapier or Make webhook that adds a row to a
  // sheet or sends an email), every order is POSTed there as JSON.
  const hook = process.env.ORDER_WEBHOOK_URL;
  if (hook) {
    try {
      const res = await fetch(hook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(order),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`webhook responded ${res.status}`);
    } catch (err) {
      console.error("[order] could not send order to webhook", order.id, err);
      return { ok: false, errors: { form: "We could not place your order right now. Please try again, or call us." } };
    }
  } else {
    console.warn("[order] ORDER_WEBHOOK_URL is not set, so this order was not saved anywhere:", JSON.stringify(order));
  }

  return { ok: true, order };
}
