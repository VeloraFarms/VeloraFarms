"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { shippingText } from "@/lib/products";
import type { DeliverySettings } from "@/lib/types";
import { saveDeliverySettings } from "../../_actions/content";
import { useRunAction } from "../../_ui/Toast";
import { btn, Card, CardTitle, Field, inputCls } from "../../_ui/ui";

export default function DeliveryForm({ initial }: { initial: DeliverySettings }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const [flatFee, setFlatFee] = useState(String(initial.flatFee));
  const [freeAbove, setFreeAbove] = useState(String(initial.freeAbove));
  const [estimate, setEstimate] = useState(initial.estimate);

  const preview: DeliverySettings = { flatFee: Number(flatFee) || 0, freeAbove: Number(freeAbove) || 0, estimate };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <Card className="p-4 sm:p-5 lg:p-6">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              if (await run(() => saveDeliverySettings(preview), "Delivery settings saved")) router.refresh();
            });
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Delivery charge per order (₹)" htmlFor="d-fee" hint="0 means delivery is always free.">
              <input id="d-fee" type="number" inputMode="numeric" min={0} step={1} value={flatFee} onChange={(e) => setFlatFee(e.target.value)} className={inputCls} />
            </Field>
            <Field label="Free delivery from (₹)" htmlFor="d-free" hint="Order value after coupons. 0 means never free.">
              <input
                id="d-free"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={freeAbove}
                disabled={preview.flatFee === 0}
                onChange={(e) => setFreeAbove(e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Delivery time" htmlFor="d-est" hint="Shown on the product page and at checkout." optional>
            <input id="d-est" value={estimate} onChange={(e) => setEstimate(e.target.value)} maxLength={160} placeholder="e.g. Delivered in 4 to 7 working days across India." className={inputCls} />
          </Field>
          <div>
            <button type="submit" disabled={pending} className={btn.primary}>
              Save Delivery Settings
            </button>
          </div>
        </form>
      </Card>

      <Card className="p-4 sm:p-5 lg:p-6">
        <CardTitle>What customers see</CardTitle>
        <p className="text-lg font-semibold text-forest-900">{shippingText(preview)}</p>
        {estimate && <p className="mt-1 text-ink">{estimate}</p>}
        <p className="mt-4 text-sm text-ink-muted">
          Also check the wording in your announcement bar and trust badges (Site Settings), and in the Shipping Policy page, so they match.
        </p>
        <p className="mt-3 text-sm text-ink-muted">Shiprocket (automatic courier booking and tracking) will be added here later.</p>
      </Card>
    </div>
  );
}
