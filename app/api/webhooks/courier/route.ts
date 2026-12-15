import { timingSafeEqual } from "node:crypto";
import { applyShipment } from "@/lib/server/shipping";
import { db } from "@/lib/server/supabase";

// Shiprocket shipment updates (picked up, in transit, delivered, RTO...).
// In Shiprocket > Settings > API > Webhooks:
//   URL:    https://<your-domain>/api/webhooks/courier
//   Token:  the same value as SHIPROCKET_WEBHOOK_SECRET (sent back in x-api-key)
// The path must not contain "shiprocket", "sr" or "kr": Shiprocket refuses such URLs.
//
// Payload ids: sr_order_id = Shiprocket's order id (our shiprocket_order_id),
// order_id = the reference we sent (our order number), awb = the AWB.

type Payload = {
  sr_order_id?: number | string;
  order_id?: string;
  awb?: string | number;
  courier_name?: string;
  current_status?: string;
  shipment_status?: string;
};

function keyValid(received: string) {
  const secret = process.env.SHIPROCKET_WEBHOOK_SECRET?.trim();
  if (!secret) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

const COLUMNS = "id, status, awb_code, courier_name, shipment_status";

export async function POST(request: Request) {
  if (!process.env.SHIPROCKET_WEBHOOK_SECRET?.trim()) {
    console.error("[courier webhook] SHIPROCKET_WEBHOOK_SECRET is not set");
    return Response.json({ ok: false, error: "Webhook not configured" }, { status: 500 });
  }
  if (!keyValid(request.headers.get("x-api-key") ?? "")) {
    return Response.json({ ok: false, error: "Invalid token" }, { status: 401 });
  }

  const p = (await request.json().catch(() => null)) as Payload | null;
  if (!p || typeof p !== "object") return Response.json({ ok: true, ignored: true }); // e.g. Shiprocket's test call

  const srId = p.sr_order_id ? String(p.sr_order_id) : null;
  const awb = p.awb ? String(p.awb) : null;
  const ref = p.order_id ? String(p.order_id) : null;
  const status = p.current_status || p.shipment_status || null;

  try {
    // Shiprocket's own id first, then the AWB; the order number only when the
    // update names no booking (a rebooked order has a new Shiprocket id).
    const lookups: [string, string | null][] = [
      ["shiprocket_order_id", srId],
      ["awb_code", awb],
      ["order_number", srId ? null : ref],
    ];
    let order = null;
    for (const [col, val] of lookups) {
      if (!val) continue;
      const { data, error } = await db().from("orders").select(COLUMNS).eq(col, val).limit(1).maybeSingle();
      if (error) throw new Error(error.message);
      if (data) {
        order = data;
        break;
      }
    }
    if (!order) {
      console.warn("[courier webhook] no matching order", { srId, awb, ref });
      return Response.json({ ok: true, ignored: true });
    }
    await applyShipment(order, { status, awb, courier: p.courier_name ?? null });
  } catch (e) {
    console.error("[courier webhook] failed", e);
    return Response.json({ ok: false }, { status: 500 }); // Shiprocket retries
  }
  return Response.json({ ok: true });
}
