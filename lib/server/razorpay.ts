import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env";
import { db } from "./supabase";

// Razorpay over its REST API (https://razorpay.com/docs/api/). Amounts are in paise.

const API = "https://api.razorpay.com/v1";

export const razorpayEnabled = () => Boolean(env.razorpayKeyId && env.razorpayKeySecret);

type RzpError = { error?: { description?: string } };

async function call<T>(method: "GET" | "POST", path: string, body?: object): Promise<T> {
  const auth = Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString("base64");
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as T & RzpError;
  if (!res.ok) throw new Error(`Razorpay ${method} ${path} failed (${res.status}): ${data.error?.description ?? "unknown error"}`);
  return data;
}

export type RzpOrder = { id: string; amount: number; currency: string; receipt: string; status: string };
export type RzpPayment = { id: string; order_id: string; amount: number; currency: string; status: string };

/** receipt and notes carry our own order id, so the webhook can always find the order. */
export const createRazorpayOrder = (amountPaise: number, orderId: string, orderNumber: string) =>
  call<RzpOrder>("POST", "/orders", {
    amount: amountPaise,
    currency: "INR",
    receipt: orderId,
    notes: { internal_order_id: orderId, order_number: orderNumber },
  });

export const fetchPayment = (paymentId: string) => call<RzpPayment>("GET", `/payments/${encodeURIComponent(paymentId)}`);

/** Every payment attempt made on a Razorpay order. */
export const fetchOrderPayments = async (rzpOrderId: string) =>
  (await call<{ items?: RzpPayment[] }>("GET", `/orders/${encodeURIComponent(rzpOrderId)}/payments`)).items ?? [];

/** Only needed when auto-capture is off in the Razorpay dashboard. */
export const capturePayment = (paymentId: string, amountPaise: number) =>
  call<RzpPayment>("POST", `/payments/${encodeURIComponent(paymentId)}/capture`, { amount: amountPaise, currency: "INR" });

function safeEqualHex(a: string, b: string) {
  const x = Buffer.from(a, "utf8");
  const y = Buffer.from(b, "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

/** The signature Razorpay Checkout hands the browser after a payment. */
export function checkoutSignatureValid(rzpOrderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", env.razorpayKeySecret).update(`${rzpOrderId}|${paymentId}`).digest("hex");
  return safeEqualHex(String(signature), expected);
}

/** The x-razorpay-signature header of a webhook, over the raw request body. */
export function webhookSignatureValid(rawBody: string, signature: string) {
  const secret = env.razorpayWebhookSecret;
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqualHex(signature, expected);
}

export type PaidResult = "paid" | "already_paid" | "not_found" | "amount_mismatch";

/** Marks the order paid exactly once (see mark_order_paid in schema.sql). */
export async function applyPayment(rzpOrderId: string, paymentId: string, amountPaise: number): Promise<PaidResult> {
  const { data, error } = await db().rpc("mark_order_paid", {
    p_rzp_order: rzpOrderId,
    p_payment: paymentId,
    p_amount: amountPaise,
  });
  if (error) throw new Error(`mark_order_paid failed: ${error.message}`);
  return data as PaidResult;
}

/** Removes online orders left unpaid for 30 minutes, giving their stock back. */
export async function expireUnpaidOrders() {
  const { error } = await db().rpc("expire_unpaid_orders");
  if (error) console.error("[razorpay] expire_unpaid_orders failed", error.message);
}
