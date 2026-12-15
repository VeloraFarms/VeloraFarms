"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Order, OrderStatus } from "@/lib/types";
import { deleteOrder, saveOrderNote, saveShipping, setOrderStatus, setPaymentStatus } from "../../../_actions/sales";
import { useRunAction } from "../../../_ui/Toast";
import { btn, Card, CardTitle, Field, formatDate, inputCls, textareaCls, Toggle } from "../../../_ui/ui";
import ShiprocketPanel from "./ShiprocketPanel";

// The usual next step for each status.
const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  Confirmed: { to: "Processing", label: "Mark as Processing" },
  Processing: { to: "Shipped", label: "Mark as Shipped" },
  Shipped: { to: "Delivered", label: "Mark as Delivered" },
};

export default function OrderPanel({ order: o, shiprocket = false }: { order: Order; shiprocket?: boolean }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const [courier, setCourier] = useState(o.courierName);
  const [awb, setAwb] = useState(o.awbCode);
  const [url, setUrl] = useState(o.trackingUrl);
  const [markShipped, setMarkShipped] = useState(o.status === "Confirmed" || o.status === "Processing");
  const [note, setNote] = useState(o.adminNote);

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) =>
    start(async () => {
      if (await run(fn, msg)) router.refresh();
    });

  const changeStatus = (to: OrderStatus) => {
    if (to === "Cancelled" && !confirm("Cancel this order? Its jars go back into stock.")) return;
    if (o.status === "Cancelled" && !confirm("Reopen this cancelled order? Its jars are taken out of stock again.")) return;
    act(() => setOrderStatus(o.id, to), `Order marked ${to}`);
  };

  const next = NEXT[o.status];

  return (
    <div className="flex flex-col gap-6 lg:sticky lg:top-6">
      <Card className="p-4 sm:p-5">
        <CardTitle hint={o.status === "Cancelled" ? "This order was cancelled and its stock put back." : undefined}>Status</CardTitle>
        <div className="flex flex-col gap-2">
          {next && (
            <button type="button" disabled={pending} onClick={() => changeStatus(next.to)} className={`${btn.primary} w-full`}>
              {next.label}
            </button>
          )}
          <label htmlFor="status-any" className="mt-1 text-sm font-semibold text-forest-900">
            Or set any status
          </label>
          <select
            id="status-any"
            value={o.status}
            disabled={pending}
            onChange={(e) => changeStatus(e.target.value as OrderStatus)}
            className={inputCls}
          >
            {(["Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"] as OrderStatus[]).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <p className="text-sm text-ink-muted">
            {o.shippedAt && <>Shipped {formatDate(o.shippedAt, true)}. </>}
            {o.deliveredAt && <>Delivered {formatDate(o.deliveredAt, true)}.</>}
          </p>
        </div>
      </Card>

      {shiprocket && <ShiprocketPanel order={o} />}

      <Card className="p-4 sm:p-5">
        <CardTitle
          hint={
            shiprocket
              ? "The customer sees these on their account page. Shiprocket fills them in; type them here only for a parcel sent another way."
              : "The customer sees these on their account page."
          }
        >
          Delivery tracking
        </CardTitle>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            act(() => saveShipping(o.id, { courierName: courier, awbCode: awb, trackingUrl: url, markShipped }), "Tracking saved");
          }}
        >
          <Field label="Courier" htmlFor="sh-courier" optional>
            <input id="sh-courier" value={courier} onChange={(e) => setCourier(e.target.value)} placeholder="e.g. Delhivery, India Post" maxLength={60} className={inputCls} />
          </Field>
          <Field label="AWB / tracking number" htmlFor="sh-awb" optional>
            <input id="sh-awb" value={awb} onChange={(e) => setAwb(e.target.value)} maxLength={60} className={inputCls} />
          </Field>
          <Field label="Tracking link" htmlFor="sh-url" optional>
            <input id="sh-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" maxLength={500} className={inputCls} />
          </Field>
          {(o.status === "Confirmed" || o.status === "Processing") && (
            <Toggle checked={markShipped} onChange={setMarkShipped} label="Also mark the order as Shipped" />
          )}
          <button type="submit" disabled={pending} className={btn.primary}>
            Save Tracking
          </button>
        </form>
      </Card>

      <Card className="p-4 sm:p-5">
        <CardTitle>Payment</CardTitle>
        <label htmlFor="pay-status" className="sr-only">
          Payment status
        </label>
        <select
          id="pay-status"
          value={o.paymentStatus}
          disabled={pending}
          onChange={(e) => act(() => setPaymentStatus(o.id, e.target.value as Order["paymentStatus"]), "Payment status saved")}
          className={inputCls}
        >
          <option value="Pending">Pending</option>
          <option value="Paid">Paid</option>
          <option value="Refunded">Refunded</option>
        </select>
        <p className="mt-2 text-sm text-ink-muted">Cash on Delivery orders are marked Paid automatically when delivered.</p>
      </Card>

      <Card className="p-4 sm:p-5">
        <CardTitle hint="Only you can see this.">Private note</CardTitle>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            act(() => saveOrderNote(o.id, note), "Note saved");
          }}
        >
          <label htmlFor="order-note" className="sr-only">
            Private note
          </label>
          <textarea id="order-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} rows={3} className={textareaCls} />
          <button type="submit" disabled={pending} className={btn.secondary}>
            Save Note
          </button>
        </form>
      </Card>

      <Card className="p-4 sm:p-5">
        <CardTitle hint={o.status === "Cancelled" ? "Removes this order for good." : "Removes this order for good. Its jars go back into stock first."}>Delete order</CardTitle>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            const stock = o.status === "Cancelled" ? "" : " Its jars go back into stock.";
            if (!confirm(`Delete order ${o.orderNumber}? This cannot be undone.${stock}`)) return;
            start(async () => {
              if (await run(() => deleteOrder(o.id), "Order deleted")) {
                router.push("/admin/orders");
                router.refresh();
              }
            });
          }}
          className={`${btn.danger} w-full`}
        >
          Delete Order
        </button>
      </Card>
    </div>
  );
}
