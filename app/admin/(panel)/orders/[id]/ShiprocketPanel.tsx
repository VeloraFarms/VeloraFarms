"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { estimateParcel, type Parcel } from "@/lib/parcel";
import type { Order } from "@/lib/types";
import {
  shipAssignCourier,
  shipBook,
  shipCancelBooking,
  shipLabel,
  shipSchedulePickup,
  shipSync,
} from "../../../_actions/shipping";
import { useRunAction } from "../../../_ui/Toast";
import { btn, Card, CardTitle, inputCls } from "../../../_ui/ui";

type Scan = { date: string; status: string; activity: string; location: string };

const DIMS: [keyof Parcel, string][] = [
  ["length", "Length (cm)"],
  ["breadth", "Breadth (cm)"],
  ["height", "Height (cm)"],
  ["weight", "Weight (kg)"],
];

/**
 * Shiprocket, step by step: book the shipment, assign the courier, schedule
 * the pickup and print the label. Status updates arrive by webhook; Refresh
 * pulls them by hand.
 */
export default function ShiprocketPanel({ order: o }: { order: Order }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const [parcel, setParcel] = useState<Record<keyof Parcel, string>>(() => {
    const p = estimateParcel(o.items.map((i) => ({ size: i.size, qty: i.qty })));
    return { length: String(p.length), breadth: String(p.breadth), height: String(p.height), weight: String(p.weight) };
  });
  const [scans, setScans] = useState<Scan[]>([]);

  const cancelled = /cancel/i.test(o.shipmentStatus ?? "");
  const booked = !!o.shiprocketOrderId && !cancelled;
  const pickupDone = !!o.pickupDate || /pickup scheduled|picked|transit|delivered|out for delivery|shipped/i.test(o.shipmentStatus ?? "");
  const unpaidOnline = o.paymentMethod === "Online" && o.paymentStatus !== "Paid";
  const closed = o.status === "Cancelled" || o.status === "Delivered";

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) =>
    start(async () => {
      if (await run(fn, msg)) router.refresh();
    });

  const refresh = (silent: boolean) =>
    start(async () => {
      const res = await shipSync(o.id).catch(() => null);
      if (!res?.ok) {
        if (!silent) await run(async () => res ?? { ok: false, error: "Could not reach the server." });
        return;
      }
      setScans(res.data?.scans ?? []);
      if (res.data?.changed) router.refresh();
      else if (!silent) await run(async () => ({ ok: true }), "Status is up to date");
    });

  // pull the live status and the scan history once, when the page opens
  const synced = useRef(false);
  useEffect(() => {
    if (synced.current || !o.shiprocketOrderId || cancelled) return;
    synced.current = true;
    refresh(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [o.shiprocketOrderId, cancelled]);

  const book = () => {
    const p = Object.fromEntries(DIMS.map(([k]) => [k, parseFloat(parcel[k])])) as Parcel;
    act(() => shipBook(o.id, p), "Shipment booked with Shiprocket");
  };

  const label = () => {
    // open the tab now, while the click still counts, then point it at the label
    const tab = window.open("about:blank", "_blank");
    start(async () => {
      const res = await shipLabel(o.id).catch(() => null);
      if (res?.ok && res.data) {
        if (tab) tab.location.href = res.data;
        else window.location.href = res.data;
      } else {
        tab?.close();
        await run(async () => res ?? { ok: false, error: "Could not reach the server." });
      }
    });
  };

  if (closed && !o.shiprocketOrderId) return null;

  return (
    <Card className="p-4 sm:p-5">
      <CardTitle hint="Book the courier here. Tracking and status then update by themselves.">Ship with Shiprocket</CardTitle>

      {booked || (cancelled && closed) ? (
        <div className="flex flex-col gap-3">
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
            <dt className="text-ink-muted">Status</dt>
            <dd className="font-semibold text-forest-900">{o.shipmentStatus || "Booked"}</dd>
            {o.courierName && (
              <>
                <dt className="text-ink-muted">Courier</dt>
                <dd>{o.courierName}</dd>
              </>
            )}
            {o.awbCode && (
              <>
                <dt className="text-ink-muted">AWB</dt>
                <dd className="select-all break-all font-mono">{o.awbCode}</dd>
              </>
            )}
            {o.pickupDate && (
              <>
                <dt className="text-ink-muted">Pickup</dt>
                <dd>{o.pickupDate}</dd>
              </>
            )}
            <dt className="text-ink-muted">Shiprocket ID</dt>
            <dd className="select-all font-mono">{o.shiprocketOrderId}</dd>
          </dl>

          {!closed && !o.awbCode && (
            <>
              <button type="button" disabled={pending} onClick={() => act(() => shipAssignCourier(o.id), "Courier assigned")} className={`${btn.primary} w-full`}>
                Assign Courier
              </button>
              <p className="text-sm text-ink-muted">
                Shiprocket picks its recommended courier. To choose one yourself, do it in the Shiprocket dashboard, then press Refresh.
              </p>
            </>
          )}
          {!closed && o.awbCode && !pickupDone && (
            <button type="button" disabled={pending} onClick={() => act(() => shipSchedulePickup(o.id), "Pickup scheduled")} className={`${btn.primary} w-full`}>
              Schedule Pickup
            </button>
          )}
          {o.awbCode && (
            <button type="button" disabled={pending} onClick={label} className={`${btn.secondary} w-full`}>
              Download Label
            </button>
          )}
          <button type="button" disabled={pending} onClick={() => refresh(false)} className={`${btn.secondary} w-full`}>
            {pending ? "Working..." : "Refresh Status"}
          </button>

          {scans.length > 0 && (
            <ol className="mt-1 flex max-h-72 flex-col gap-2 overflow-y-auto border-l-2 border-cream-200 pl-3 text-sm">
              {scans.map((s, i) => (
                <li key={`${s.date}-${i}`}>
                  <p className="font-semibold text-forest-900">{s.activity || s.status}</p>
                  <p className="text-ink-muted">
                    {[s.location, s.date].filter(Boolean).join(" · ")}
                  </p>
                </li>
              ))}
            </ol>
          )}

          {!closed && !pickupDone && (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (!confirm("Cancel this Shiprocket booking? The order stays open, and you can book it again.")) return;
                act(() => shipCancelBooking(o.id), "Shiprocket booking cancelled");
              }}
              className={`${btn.danger} w-full`}
            >
              Cancel Booking
            </button>
          )}
        </div>
      ) : unpaidOnline ? (
        <p className="text-sm text-ink-muted">This online order is not paid yet, so it can&apos;t be shipped.</p>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            book();
          }}
        >
          {cancelled && <p className="rounded-lg bg-gold-300/30 px-3 py-2 text-sm text-forest-950">The last booking was cancelled. You can book it again.</p>}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-forest-900">Packed parcel</legend>
            <div className="grid grid-cols-2 gap-3">
              {DIMS.map(([k, labelText]) => (
                <label key={k} className="text-sm">
                  <span className="mb-1 block text-ink-muted">{labelText}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0.1"
                    step="0.1"
                    required
                    value={parcel[k]}
                    onChange={(e) => setParcel((p) => ({ ...p, [k]: e.target.value }))}
                    className={inputCls}
                  />
                </label>
              ))}
            </div>
            <p className="mt-2 text-sm text-ink-muted">A guess from the jar sizes. Check it after packing: the courier charges on the real weight.</p>
          </fieldset>
          <p className="text-sm text-ink-muted">
            {o.paymentMethod === "COD" ? "Cash on Delivery: the courier collects the order total." : "Prepaid: nothing to collect on delivery."}
          </p>
          <button type="submit" disabled={pending} className={`${btn.primary} w-full`}>
            {pending ? "Booking..." : cancelled ? "Book Again" : "Book Shipment"}
          </button>
        </form>
      )}
    </Card>
  );
}
