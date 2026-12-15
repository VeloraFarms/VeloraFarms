import "server-only";
import type { Parcel } from "../parcel";
import type { OrderStatus } from "../types";
import { getSettings } from "./catalog";
import { sendStatusEmail } from "./email";
import { env } from "./env";
import {
  assignAwb,
  cancelOrder,
  createOrder,
  generateLabel,
  requestPickup,
  ShiprocketError,
  showOrder,
  trackAwb,
  trackingUrl,
  type Scan,
} from "./shiprocket";
import { db } from "./supabase";

// Shipping an order with Shiprocket, step by step from the admin panel:
// book it (create the Shiprocket order), assign the courier (AWB), schedule
// the pickup, print the label. Status updates come back by webhook
// (app/api/webhooks/courier) or by syncShipment.

const COLUMNS =
  "id, order_number, created_at, customer_name, phone, email, address, landmark, city, state, pincode, items, subtotal, discount, delivery_fee, total, payment_method, payment_status, status, courier_name, awb_code, shiprocket_order_id, shiprocket_shipment_id, shipment_status";

type Row = {
  id: string;
  order_number: string;
  created_at: string;
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  items: { slug: string; name: string; size: string; qty: number; price: number }[];
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  payment_method: "COD" | "Online";
  payment_status: string;
  status: OrderStatus;
  courier_name: string | null;
  awb_code: string | null;
  shiprocket_order_id: string | null;
  shiprocket_shipment_id: string | null;
  shipment_status: string | null;
};

async function load(orderId: string): Promise<Row> {
  const { data, error } = await db().from("orders").select(COLUMNS).eq("id", orderId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new ShiprocketError("Order not found.");
  return data as unknown as Row;
}

async function save(orderId: string, update: Record<string, unknown>) {
  const { error } = await db().from("orders").update(update).eq("id", orderId);
  if (error) throw new Error(error.message);
}

async function setStatus(orderId: string, status: OrderStatus) {
  const { error } = await db().rpc("set_order_status", { p_order: orderId, p_status: status });
  if (error) throw new Error(error.message);
  sendStatusEmail(orderId, status);
}

const bookingCancelled = (s: string | null) => /cancel/i.test(s ?? "");

/** "2026-12-15 14:05" in India time, as Shiprocket wants it. */
function istStamp(iso: string) {
  const d = new Date(new Date(iso).getTime() + 5.5 * 60 * 60 * 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
}

function validParcel(p: Parcel) {
  const ok = (n: unknown, max: number) => typeof n === "number" && Number.isFinite(n) && n > 0 && n <= max;
  if (!ok(p.length, 200) || !ok(p.breadth, 200) || !ok(p.height, 200) || !ok(p.weight, 100)) {
    throw new ShiprocketError("Enter the parcel's length, breadth and height (cm) and weight (kg), all above 0.");
  }
  return { length: +p.length.toFixed(1), breadth: +p.breadth.toFixed(1), height: +p.height.toFixed(1), weight: +p.weight.toFixed(2) };
}

async function payload(o: Row, parcel: Parcel, reference: string) {
  const cod = o.payment_method === "COD";
  const { store } = await getSettings();
  return {
    order_id: reference,
    order_date: istStamp(o.created_at),
    pickup_location: env.shiprocketPickupLocation,
    ...(env.shiprocketChannelId ? { channel_id: env.shiprocketChannelId } : {}),
    billing_customer_name: o.customer_name,
    billing_last_name: "",
    billing_address: o.address,
    billing_address_2: o.landmark,
    billing_city: o.city,
    billing_pincode: o.pincode,
    billing_state: o.state,
    billing_country: "India",
    billing_email: o.email || store.email,
    billing_phone: o.phone,
    shipping_is_billing: true,
    order_items: o.items.map((it) => ({
      name: `${it.name} ${it.size}`.slice(0, 200),
      sku: it.slug,
      units: it.qty,
      selling_price: it.price,
      discount: 0,
      tax: 0,
      hsn: "",
    })),
    payment_method: cod ? "COD" : "Prepaid",
    // For COD the courier collects sub_total: it must be exactly what the
    // customer owes (coupon and delivery fee included).
    sub_total: cod ? o.total : o.subtotal,
    shipping_charges: cod ? 0 : o.delivery_fee,
    total_discount: cod ? 0 : o.discount,
    giftwrap_charges: 0,
    transaction_charges: 0,
    ...validParcel(parcel),
  };
}

// ---------------------------------------------------------------- steps

/** Step 1: creates the Shiprocket order. Also books again after a cancelled booking. */
export async function bookShipment(orderId: string, parcel: Parcel) {
  const o = await load(orderId);
  if (o.status === "Cancelled") throw new ShiprocketError("This order is cancelled.");
  if (o.status === "Delivered") throw new ShiprocketError("This order is already delivered.");
  if (o.payment_method === "Online" && o.payment_status !== "Paid") throw new ShiprocketError("This online order is not paid yet.");

  let reference = o.order_number;
  if (o.shiprocket_order_id) {
    // only a cancelled booking may be replaced: ask Shiprocket itself
    const live = await showOrder(o.shiprocket_order_id);
    if (!bookingCancelled(live.status)) {
      throw new ShiprocketError(`This order is already booked with Shiprocket (${live.status ?? "status unknown"}).`);
    }
    // Shiprocket won't take a cancelled order's number again
    reference = `${o.order_number}-R${Date.now().toString(36).slice(-4).toUpperCase()}`;
  }

  const res = await createOrder(await payload(o, parcel, reference));
  if (!res.order_id || !res.shipment_id) throw new ShiprocketError(res.message || "Shiprocket did not return the shipment.");

  await save(o.id, {
    shiprocket_order_id: String(res.order_id),
    shiprocket_shipment_id: String(res.shipment_id),
    shipment_status: res.status ?? "NEW",
    courier_name: null,
    awb_code: null,
    tracking_url: null,
    shiprocket_pickup_date: null,
    shipment_synced_at: new Date().toISOString(),
  });
  if (o.status === "Confirmed") await setStatus(o.id, "Processing");
}

/** Step 2: Shiprocket picks the recommended courier and gives the AWB number. */
export async function assignCourier(orderId: string) {
  const o = await load(orderId);
  if (!o.shiprocket_shipment_id || bookingCancelled(o.shipment_status)) throw new ShiprocketError("Book the shipment first.");
  if (o.awb_code) return;
  const res = await assignAwb(Number(o.shiprocket_shipment_id));
  const d = res.response?.data;
  if (!d?.awb_code) throw new ShiprocketError(res.message || "Shiprocket did not assign a courier. Check your Shiprocket wallet balance.");
  await save(o.id, {
    awb_code: String(d.awb_code),
    courier_name: d.courier_name ?? "Shiprocket",
    tracking_url: trackingUrl(String(d.awb_code)),
    shipment_status: "AWB ASSIGNED",
  });
}

/** Step 3: asks the courier to collect the parcel. */
export async function schedulePickup(orderId: string) {
  const o = await load(orderId);
  if (!o.shiprocket_shipment_id || !o.awb_code) throw new ShiprocketError("Assign the courier first.");
  try {
    const res = await requestPickup(Number(o.shiprocket_shipment_id));
    const date = res.response?.pickup_scheduled_date ?? null;
    if (res.pickup_status !== 1 && !date) throw new ShiprocketError(res.message || "Shiprocket did not schedule the pickup.");
    await save(o.id, { shiprocket_pickup_date: date, shipment_status: "PICKUP SCHEDULED" });
  } catch (e) {
    // asking twice is harmless: Shiprocket says it is already queued
    if (e instanceof ShiprocketError && /already/i.test(e.message)) {
      await save(o.id, { shipment_status: "PICKUP SCHEDULED" });
      return;
    }
    throw e;
  }
}

/** The shipping label (PDF) to print and stick on the parcel. */
export async function shippingLabel(orderId: string) {
  const o = await load(orderId);
  if (!o.shiprocket_shipment_id || !o.awb_code) throw new ShiprocketError("Assign the courier first.");
  const res = await generateLabel(Number(o.shiprocket_shipment_id));
  if (!res.label_url) throw new ShiprocketError(res.response || "Shiprocket did not make the label.");
  return res.label_url;
}

/** Cancels the Shiprocket booking (before pickup). The order itself stays open. */
export async function cancelBooking(orderId: string) {
  const o = await load(orderId);
  if (!o.shiprocket_order_id) throw new ShiprocketError("This order is not booked with Shiprocket.");
  await cancelOrder(Number(o.shiprocket_order_id));
  await save(o.id, {
    shipment_status: "CANCELED",
    courier_name: null,
    awb_code: null,
    tracking_url: null,
    shiprocket_pickup_date: null,
  });
}

// ---------------------------------------------------------------- status

/**
 * Shiprocket's status in our terms. Only moves forward: Shipped, Delivered.
 * RTO, lost, undelivered and cancelled bookings are left for the admin to
 * decide (cancelling an order gives its stock back), so they return null.
 */
export function orderStatusFor(shiprocketStatus: string | null): "Shipped" | "Delivered" | null {
  const s = (shiprocketStatus ?? "").toLowerCase();
  if (!s) return null;
  if (/\brto\b|undelivered|return|lost|damage|destroy|cancel/.test(s)) return null;
  if (s.includes("delivered")) return "Delivered";
  if (/picked up|in transit|shipped|out for delivery|reached|misrouted/.test(s)) return "Shipped";
  return null;
}

/** Saves a Shiprocket status (and AWB/courier if new) to the order. Returns whether anything changed. */
export async function applyShipment(
  o: Pick<Row, "id" | "status" | "awb_code" | "courier_name" | "shipment_status">,
  found: { status: string | null; awb?: string | null; courier?: string | null },
) {
  const update: Record<string, unknown> = { shipment_synced_at: new Date().toISOString() };
  let changed = false;
  if (found.status && found.status !== o.shipment_status) {
    update.shipment_status = found.status;
    changed = true;
  }
  if (found.awb && found.awb !== o.awb_code) {
    update.awb_code = found.awb;
    update.tracking_url = trackingUrl(found.awb);
    changed = true;
  }
  if (found.courier && found.courier !== o.courier_name) {
    update.courier_name = found.courier;
    changed = true;
  }
  await save(o.id, update);

  const next = orderStatusFor(found.status);
  if (o.status === "Cancelled" || !next) return changed;
  if (next === "Delivered" && o.status !== "Delivered") {
    await setStatus(o.id, "Delivered");
    return true;
  }
  if (next === "Shipped" && (o.status === "Confirmed" || o.status === "Processing")) {
    await setStatus(o.id, "Shipped");
    return true;
  }
  return changed;
}

/** Pulls the live status from Shiprocket (for when a webhook was missed) and saves it. */
export async function syncShipment(orderId: string): Promise<{ changed: boolean; status: string | null; scans: Scan[] }> {
  const o = await load(orderId);
  if (!o.shiprocket_order_id) throw new ShiprocketError("This order is not booked with Shiprocket.");
  let status: string | null = null;
  let awb = o.awb_code;
  let courier: string | null = null;
  let scans: Scan[] = [];
  if (!awb) {
    // the courier may have been picked in Shiprocket's own dashboard
    const live = await showOrder(o.shiprocket_order_id);
    status = live.status;
    awb = live.awb;
    courier = live.courier;
  }
  if (awb && !bookingCancelled(status ?? o.shipment_status)) {
    const t = await trackAwb(awb);
    status = t.status ?? status;
    courier = t.courier ?? courier;
    scans = t.scans;
  }
  const changed = await applyShipment(o, { status, awb, courier });
  return { changed, status: status ?? o.shipment_status, scans };
}

const SYNC_GAP_MS = 10 * 60 * 1000;
const SYNC_BUDGET_MS = 8000;

/**
 * Refreshes shipments still on their way that weren't checked in the last 10
 * minutes. Runs when the admin's order list or a customer's account opens.
 */
export async function syncOpenShipments(customerId?: string) {
  let q = db()
    .from("orders")
    .select("id")
    .not("shiprocket_order_id", "is", null)
    .not("status", "in", "(Delivered,Cancelled)")
    .not("shipment_status", "ilike", "%cancel%")
    .or(`shipment_synced_at.is.null,shipment_synced_at.lt.${new Date(Date.now() - SYNC_GAP_MS).toISOString()}`)
    .order("shipment_synced_at", { ascending: true, nullsFirst: true })
    .limit(customerId ? 10 : 25);
  if (customerId) q = q.eq("customer_id", customerId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);

  const started = Date.now();
  let changed = 0;
  for (const { id } of data ?? []) {
    if (Date.now() - started > SYNC_BUDGET_MS) break;
    try {
      if ((await syncShipment(id)).changed) changed++;
    } catch (e) {
      console.error("[shiprocket] sync failed", id, e instanceof Error ? e.message : e);
      await save(id, { shipment_synced_at: new Date().toISOString() }); // don't retry it on every page view
    }
  }
  return changed;
}
