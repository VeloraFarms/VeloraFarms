import { revalidateTag } from "next/cache";
import { TAGS } from "@/lib/server/catalog";
import { sendOrderEmail, sendUnmatchedPaymentAlert } from "@/lib/server/email";
import { applyPayment, webhookSignatureValid } from "@/lib/server/razorpay";
import { db } from "@/lib/server/supabase";

// Razorpay webhook. In Razorpay Dashboard > Settings > Webhooks:
//   URL:     https://<your-domain>/api/webhooks/razorpay   (RAZORPAY_WEBHOOK_PATH)
//   Secret:  the same value as RAZORPAY_WEBHOOK_SECRET
//   Events:  payment.captured, order.paid, payment.failed
// It confirms a payment even when the customer closed the browser before the
// checkout page could. Razorpay retries anything that is not a 2xx.

type Entity = {
  id?: string;
  order_id?: string;
  amount?: number;
  amount_paid?: number;
  status?: string;
  email?: string;
  contact?: string;
  notes?: { order_number?: string };
};
type Payload = { event?: string; payload?: { payment?: { entity?: Entity }; order?: { entity?: Entity } } };

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!process.env.RAZORPAY_WEBHOOK_SECRET?.trim()) {
    console.error("[razorpay webhook] RAZORPAY_WEBHOOK_SECRET is not set");
    return Response.json({ ok: false, error: "Webhook not configured" }, { status: 500 });
  }
  if (!signature || !webhookSignatureValid(raw, signature)) {
    return Response.json({ ok: false, error: "Invalid signature" }, { status: 400 });
  }

  let body: Payload;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const payment = body.payload?.payment?.entity;
  const order = body.payload?.order?.entity;

  try {
    switch (body.event) {
      case "payment.captured":
        if (payment?.id && payment.order_id && typeof payment.amount === "number") {
          const result = await settle(payment.order_id, payment.id, payment.amount);
          // the checkout was closed or expired and its order removed before the money came
          if (result === "not_found") {
            sendUnmatchedPaymentAlert({
              paymentId: payment.id,
              amountPaise: payment.amount,
              email: payment.email,
              contact: payment.contact,
              orderNumber: payment.notes?.order_number,
            });
          }
        }
        break;
      case "order.paid":
        if (order?.id && payment?.id && typeof order.amount_paid === "number") {
          await settle(order.id, payment.id, order.amount_paid);
        }
        break;
      case "payment.failed":
        // The customer can retry inside the same checkout, so the order stays
        // open; if no payment comes, it expires after 30 minutes.
        console.info("[razorpay webhook] payment failed", payment?.id, payment?.order_id);
        break;
    }
  } catch (e) {
    console.error("[razorpay webhook] failed", e);
    return Response.json({ ok: false }, { status: 500 }); // Razorpay will retry
  }

  return Response.json({ ok: true });
}

async function settle(rzpOrderId: string, paymentId: string, amountPaise: number) {
  const result = await applyPayment(rzpOrderId, paymentId, amountPaise);
  if (result === "paid") revalidateTag(TAGS.catalog, "max"); // a reopened order takes stock again
  if (result === "paid" || result === "already_paid") {
    const { data } = await db().from("orders").select("id").eq("razorpay_order_id", rzpOrderId).maybeSingle();
    if (data) sendOrderEmail(data.id, "placed"); // sent once, whichever path got here first
  }
  if (result === "not_found" || result === "amount_mismatch") {
    console.error(`[razorpay webhook] ${result}: order ${rzpOrderId}, payment ${paymentId}`);
  }
  return result;
}
