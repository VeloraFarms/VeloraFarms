"use server";

import type { Parcel } from "@/lib/parcel";
import { requireAdmin } from "@/lib/server/session";
import { ShiprocketError, shiprocketEnabled, type Scan } from "@/lib/server/shiprocket";
import {
  assignCourier,
  bookShipment,
  cancelBooking,
  schedulePickup,
  shippingLabel,
  syncOpenShipments,
  syncShipment,
} from "@/lib/server/shipping";
import { fail, UUID_RE, type ActionResult } from "./shared";

// Shiprocket steps for the admin's order page. Shiprocket's own messages
// (wallet balance, pincode not serviceable...) are shown to the admin as is.

async function run<T>(id: string | null, fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    await requireAdmin();
    if (!shiprocketEnabled()) return fail("Shiprocket is not set up. Add the SHIPROCKET_* values to the environment.");
    if (id !== null && !UUID_RE.test(id)) return fail("Order not found.");
    return { ok: true, data: await fn() };
  } catch (e) {
    if (e instanceof ShiprocketError) return fail(e.message);
    if (e instanceof Error && e.message.startsWith("Please log in")) return fail(e.message);
    const i = e instanceof Error ? e.message.indexOf("ORDER: ") : -1;
    if (i >= 0) return fail((e as Error).message.slice(i + 7));
    console.error("[shiprocket] admin action failed", e);
    return fail(e instanceof Error && e.message.startsWith("Shiprocket") ? e.message : "Something went wrong with Shiprocket. Please try again.");
  }
}

export async function shipBook(id: string, parcel: Parcel) {
  return run(id, () => bookShipment(id, { length: +parcel.length, breadth: +parcel.breadth, height: +parcel.height, weight: +parcel.weight }));
}

export async function shipAssignCourier(id: string) {
  return run(id, () => assignCourier(id));
}

export async function shipSchedulePickup(id: string) {
  return run(id, () => schedulePickup(id));
}

export async function shipLabel(id: string) {
  return run(id, () => shippingLabel(id));
}

export async function shipCancelBooking(id: string) {
  return run(id, () => cancelBooking(id));
}

export async function shipSync(id: string): Promise<ActionResult<{ changed: boolean; status: string | null; scans: Scan[] }>> {
  return run(id, () => syncShipment(id));
}

/** Refreshes every shipment still on its way (the order list's background sync and its button). */
export async function shipSyncAll(): Promise<ActionResult<number>> {
  return run(null, () => syncOpenShipments());
}
