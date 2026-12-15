"use server";

import { sendStatusEmail } from "@/lib/server/email";
import { requireAdmin } from "@/lib/server/session";
import { db, must } from "@/lib/server/supabase";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";
import { attempt, fail, int, refreshShop, text, UUID_RE, type ActionResult } from "./shared";

// ---------------- orders ----------------

export async function setOrderStatus(id: string, status: OrderStatus): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (!UUID_RE.test(id)) return fail("Order not found.");
    if (!ORDER_STATUSES.includes(status)) return fail("Unknown status.");
    const { error } = await db().rpc("set_order_status", { p_order: id, p_status: status });
    if (error) throw new Error(error.message);
    sendStatusEmail(id, status);
    // cancelling or reopening changes stock (and maybe a coupon's uses)
    refreshShop("catalog", "coupons");
    return { ok: true };
  });
}

export async function saveShipping(id: string, input: { courierName: string; awbCode: string; trackingUrl: string; markShipped: boolean }): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const courier = text(input.courierName, 60);
    const awb = text(input.awbCode, 60);
    const url = text(input.trackingUrl, 500);
    if (url && !/^https?:\/\/\S+$/.test(url)) return fail("The tracking link must start with https://");
    must(
      await db()
        .from("orders")
        .update({ courier_name: courier || null, awb_code: awb || null, tracking_url: url || null })
        .eq("id", id)
        .select("id")
        .single(),
    );
    if (input.markShipped) {
      const { data } = await db().from("orders").select("status").eq("id", id).single();
      if (data && (data.status === "Confirmed" || data.status === "Processing")) {
        const { error } = await db().rpc("set_order_status", { p_order: id, p_status: "Shipped" });
        if (error) throw new Error(error.message);
        sendStatusEmail(id, "Shipped");
      }
    }
    return { ok: true };
  });
}

export async function saveOrderNote(id: string, note: string): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    must(await db().from("orders").update({ admin_note: text(note, 2000) }).eq("id", id).select("id").single());
    return { ok: true };
  });
}

export async function setPaymentStatus(id: string, status: "Pending" | "Paid" | "Refunded"): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (!["Pending", "Paid", "Refunded"].includes(status)) return fail("Unknown payment status.");
    must(await db().from("orders").update({ payment_status: status }).eq("id", id).select("id").single());
    return { ok: true };
  });
}

/**
 * Deletes an order for good. An order that is not cancelled is cancelled first, so its
 * jars go back into stock and its coupon use is given back. Its stock history rows stay,
 * with the order number kept in their note.
 */
export async function deleteOrder(id: string): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (!UUID_RE.test(id)) return fail("Order not found.");
    const { data: o } = await db().from("orders").select("id, order_number, status").eq("id", id).maybeSingle();
    if (!o) return fail("Order not found.");
    if (o.status !== "Cancelled") {
      const { error } = await db().rpc("set_order_status", { p_order: id, p_status: "Cancelled" });
      if (error) throw new Error(error.message);
    }
    const label = `Order ${o.order_number} (deleted)`;
    const { data: moves } = await db().from("stock_movements").select("id, note").eq("order_id", id);
    for (const m of moves ?? []) {
      must(await db().from("stock_movements").update({ note: m.note ? `${label}. ${m.note}` : label }).eq("id", m.id).select("id").single());
    }
    must(await db().from("orders").delete().eq("id", id).select("id").single());
    refreshShop("catalog", "coupons");
    return { ok: true };
  });
}

// ---------------- coupons ----------------

export type CouponInput = {
  id?: string;
  code: string;
  description: string;
  kind: "percent" | "flat";
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  startsAt: string;
  expiresAt: string;
  usageLimit: number | null;
  isActive: boolean;
  showAtCheckout: boolean;
};

/** "2026-12-31" (a date in India) -> start or end of that day as an ISO time */
const istDate = (v: string, end: boolean) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T${end ? "23:59:59" : "00:00:00"}+05:30`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

export async function saveCoupon(input: CouponInput): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const code = text(input.code, 30).toUpperCase();
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return fail("Code: 3 to 30 capital letters, numbers, - or _.");
    if (input.kind !== "percent" && input.kind !== "flat") return fail("Choose percent or flat.");
    const value = int(input.value, 1, input.kind === "percent" ? 100 : 1_000_000);
    if (value === null) return fail(input.kind === "percent" ? "Percent off must be 1 to 100." : "Enter the rupees off.");
    const minOrder = int(input.minOrder ?? 0, 0, 10_000_000);
    if (minOrder === null) return fail("Minimum order must be a whole number.");
    const maxDiscount = input.maxDiscount ? int(input.maxDiscount, 1, 10_000_000) : null;
    if (input.maxDiscount && maxDiscount === null) return fail("Maximum discount must be a whole number.");
    const usageLimit = input.usageLimit ? int(input.usageLimit, 1, 10_000_000) : null;
    if (input.usageLimit && usageLimit === null) return fail("Usage limit must be a whole number.");
    const startsAt = input.startsAt ? istDate(input.startsAt, false) : null;
    const expiresAt = input.expiresAt ? istDate(input.expiresAt, true) : null;
    if (input.startsAt && !startsAt) return fail("Start date is not valid.");
    if (input.expiresAt && !expiresAt) return fail("End date is not valid.");
    if (startsAt && expiresAt && expiresAt <= startsAt) return fail("The end date must be after the start date.");

    const row = {
      code,
      description: text(input.description, 120),
      kind: input.kind,
      value,
      min_order: minOrder,
      max_discount: input.kind === "percent" ? maxDiscount : null,
      starts_at: startsAt,
      expires_at: expiresAt,
      usage_limit: usageLimit,
      is_active: !!input.isActive,
      show_at_checkout: !!input.showAtCheckout,
    };
    if (input.id) must(await db().from("coupons").update(row).eq("id", input.id).select("id").single());
    else must(await db().from("coupons").insert(row).select("id").single());
    refreshShop("coupons");
    return { ok: true };
  });
}

export async function setCouponFlag(id: string, flag: "isActive" | "showAtCheckout", value: boolean): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const col = flag === "isActive" ? "is_active" : "show_at_checkout";
    must(await db().from("coupons").update({ [col]: value }).eq("id", id).select("id").single());
    refreshShop("coupons");
    return { ok: true };
  });
}

export async function deleteCoupon(id: string): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    must(await db().from("coupons").delete().eq("id", id).select("id").single());
    refreshShop("coupons");
    return { ok: true };
  });
}
