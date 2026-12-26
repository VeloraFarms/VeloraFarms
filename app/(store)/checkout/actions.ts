"use server";

import { revalidateTag } from "next/cache";
import { INDIAN_STATES } from "@/lib/content";
import { deliveryFee } from "@/lib/products";
import { getCatalog, getSettings, TAGS } from "@/lib/server/catalog";
import {
  applyPayment,
  capturePayment,
  checkoutSignatureValid,
  createRazorpayOrder,
  expireUnpaidOrders,
  fetchOrderPayments,
  fetchPayment,
  razorpayEnabled,
  type RzpPayment,
} from "@/lib/server/razorpay";
import { sendOrderEmail } from "@/lib/server/email";
import { env } from "@/lib/server/env";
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
  payment: PaymentMethod;
  items: { slug: string; qty: number }[];
};

export type PaymentMethod = "COD" | "Online";

export type OrderLine = { slug: string; name: string; size: string; qty: number; price: number; total: number };

export type PlacedOrder = {
  id: string;
  placedAt: string;
  customer: Omit<CheckoutInput, "items" | "coupon" | "payment">;
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  deliveryFee: number;
  total: number;
  payment: PaymentMethod;
  paymentId: string | null;
};

/** What the browser needs to open Razorpay Checkout for an online order. */
export type PaymentRequest = {
  orderId: string; // our order's uuid
  orderNumber: string;
  keyId: string;
  razorpayOrderId: string;
  amount: number; // paise
  prefill: { name: string; email: string; contact: string };
};

export type CheckoutResult =
  | { ok: true; order: PlacedOrder }
  | { ok: true; pay: PaymentRequest }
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
  // no account needed: a guest's order is saved without a customer id
  const customer = await currentCustomer();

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
  const payment: PaymentMethod = input.payment === "Online" ? "Online" : "COD";
  if (payment === "Online" && !razorpayEnabled()) {
    return { ok: false, errors: { form: "Online payment is not available right now. Please choose Cash on Delivery." } };
  }

  // give back the stock held by online orders that were never paid
  await expireUnpaidOrders();

  const { data, error } = await db().rpc("place_order", {
    p_customer: c,
    p_lines: lines.map((l) => ({ productId: l.productId, qty: l.qty })),
    p_coupon: coupon,
    p_customer_id: customer?.id ?? null,
    p_payment: payment,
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
  if (payment === "COD") {
    sendOrderEmail(placed.id, "placed");
    return { ok: true, order: (await loadPlaced(placed.id))! };
  }

  // Online: open a Razorpay order for the total worked out by the database.
  try {
    const amount = placed.total * 100;
    const rzp = await createRazorpayOrder(amount, placed.id, placed.orderNumber);
    const { error: saveError } = await db().from("orders").update({ razorpay_order_id: rzp.id }).eq("id", placed.id);
    if (saveError) throw new Error(saveError.message);
    return {
      ok: true,
      pay: {
        orderId: placed.id,
        orderNumber: placed.orderNumber,
        keyId: env.razorpayKeyId,
        razorpayOrderId: rzp.id,
        amount,
        prefill: { name: c.name, email: c.email, contact: c.phone },
      },
    };
  } catch (e) {
    console.error("[order] razorpay order failed", e);
    await db().rpc("discard_unpaid_order", { p_order: placed.id });
    revalidateTag(TAGS.catalog, "max");
    return { ok: false, errors: { form: "We could not start the online payment. Please try again, or choose Cash on Delivery." } };
  }
}

/** The order as the confirmation page shows it. */
async function loadPlaced(id: string): Promise<PlacedOrder | null> {
  const { data: row } = await db().from("orders").select("*").eq("id", id).maybeSingle();
  if (!row) return null;
  return {
    id: row.order_number,
    placedAt: row.created_at,
    customer: {
      name: row.customer_name,
      phone: row.phone,
      email: row.email,
      address: row.address,
      landmark: row.landmark,
      city: row.city,
      state: row.state,
      pincode: row.pincode,
      notes: row.notes,
    },
    lines: ((row.items ?? []) as OrderLine[]).map((l) => ({
      slug: l.slug,
      name: l.name,
      size: l.size,
      qty: l.qty,
      price: l.price,
      total: l.price * l.qty,
    })),
    subtotal: row.subtotal,
    discount: row.discount,
    couponCode: row.coupon_code,
    deliveryFee: row.delivery_fee,
    total: row.total,
    payment: row.payment_method,
    paymentId: row.razorpay_payment_id,
  };
}

/**
 * An online order this visitor may pay for or close: their own, or a guest order.
 * Guests have no login to check; only the browser that placed the order is given its random id.
 */
async function ownOnlineOrder(orderId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(String(orderId))) return null;
  const customer = await currentCustomer();
  const { data } = await db()
    .from("orders")
    .select("id, customer_id, total, razorpay_order_id, payment_status")
    .eq("id", orderId)
    .eq("payment_method", "Online")
    .maybeSingle();
  if (!data || (data.customer_id && data.customer_id !== customer?.id)) return null;
  return data as { id: string; total: number; razorpay_order_id: string | null; payment_status: string };
}

export type PaymentResult = { ok: true; order: PlacedOrder } | { ok: false; error: string };

const PAY_FAILED =
  "We could not confirm your payment. If money was taken from your account, it will show up on your order shortly, or call us.";

/**
 * Razorpay Checkout says the customer paid: check the signature, that the
 * payment belongs to this order and is for its full amount, then mark it paid.
 * (The webhook does the same if this never arrives.)
 */
export async function verifyPayment(input: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<PaymentResult> {
  if (!razorpayEnabled()) return { ok: false, error: PAY_FAILED };
  const order = await ownOnlineOrder(input.orderId);
  if (!order || !order.razorpay_order_id || order.razorpay_order_id !== input.razorpayOrderId) {
    return { ok: false, error: PAY_FAILED };
  }
  if (!checkoutSignatureValid(input.razorpayOrderId, String(input.razorpayPaymentId), input.razorpaySignature)) {
    return { ok: false, error: PAY_FAILED };
  }

  try {
    const p = await fetchPayment(input.razorpayPaymentId);
    if (!(await settle(order, p))) return { ok: false, error: PAY_FAILED };
  } catch (e) {
    console.error("[order] verify payment failed", e);
    return { ok: false, error: PAY_FAILED };
  }
  return paidResult(order.id);
}

type OwnOrder = NonNullable<Awaited<ReturnType<typeof ownOnlineOrder>>>;

/**
 * Checks that a Razorpay payment belongs to this order and covers its full
 * amount, captures it if needed and marks the order paid (once). Returns
 * whether the order is now paid.
 */
async function settle(order: OwnOrder, payment: RzpPayment): Promise<boolean> {
  const amount = order.total * 100;
  let p = payment;
  if (p.order_id !== order.razorpay_order_id || p.amount !== amount || p.currency !== "INR") {
    console.error("[order] payment does not match order", order.id, p.id);
    return false;
  }
  if (p.status === "authorized") {
    // auto-capture is off, or hasn't run yet: capture it; if Razorpay
    // captured it meanwhile, the capture call fails, so look again
    p = await capturePayment(p.id, amount).catch(() => fetchPayment(p.id));
  }
  if (p.status !== "captured") return false;

  const result = await applyPayment(order.razorpay_order_id!, p.id, amount);
  if (result !== "paid" && result !== "already_paid") {
    console.error("[order] mark_order_paid:", result, order.id);
    return false;
  }
  sendOrderEmail(order.id, "placed"); // once, whether this or the webhook got here first
  return true;
}

async function paidResult(orderId: string): Promise<PaymentResult> {
  revalidateTag(TAGS.catalog, "max");
  const placed = await loadPlaced(orderId);
  return placed ? { ok: true, order: placed } : { ok: false, error: PAY_FAILED };
}

/**
 * The customer closed Razorpay. If a payment went through after all (a UPI
 * app can finish after the window closes), the order is confirmed; otherwise
 * it is removed completely and its stock goes back, as if it never existed.
 */
export async function closePayment(orderId: string): Promise<PaymentResult | { ok: false; error: null }> {
  const order = await ownOnlineOrder(orderId);
  if (!order) return { ok: false, error: null };
  if (order.payment_status === "Paid") return paidResult(order.id);

  if (order.razorpay_order_id && razorpayEnabled()) {
    try {
      const payments = await fetchOrderPayments(order.razorpay_order_id);
      const done = payments.find((p) => p.status === "captured" || p.status === "authorized");
      if (done && (await settle(order, done))) return paidResult(order.id);
      if (done) return { ok: false, error: PAY_FAILED }; // money moved but didn't match: keep the order for the admin
    } catch (e) {
      // can't ask Razorpay right now: leave it, it is removed after 30 minutes
      console.error("[order] could not check payments on close", e);
      return { ok: false, error: null };
    }
  }

  await db().rpc("discard_unpaid_order", { p_order: order.id });
  revalidateTag(TAGS.catalog, "max");
  revalidateTag(TAGS.coupons, "max");
  return { ok: false, error: null };
}

/** Whether checkout should offer online payment. */
export async function onlinePaymentAvailable() {
  return razorpayEnabled();
}
