"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { couponLabel, formatINR } from "@/lib/products";
import type { Coupon } from "@/lib/types";
import { deleteCoupon, saveCoupon, setCouponFlag } from "../../_actions/sales";
import { useRunAction } from "../../_ui/Toast";
import { Badge, btn, Card, CardTitle, EmptyState, Field, formatDate, inputCls, Toggle } from "../../_ui/ui";

/** ISO time -> "YYYY-MM-DD" in India time, for <input type="date"> */
const toDateInput = (iso: string | null) =>
  iso ? new Date(new Date(iso).getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10) : "";

function state(c: Coupon): { label: string; tone: "green" | "grey" | "amber" | "red" } {
  const now = Date.now();
  if (!c.isActive) return { label: "Off", tone: "grey" };
  if (c.expiresAt && new Date(c.expiresAt).getTime() < now) return { label: "Expired", tone: "red" };
  if (c.startsAt && new Date(c.startsAt).getTime() > now) return { label: "Scheduled", tone: "amber" };
  if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return { label: "Used up", tone: "red" };
  return { label: "Live", tone: "green" };
}

export default function CouponsManager({ coupons }: { coupons: Coupon[] }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState<Coupon | "new" | null>(null);

  const flag = (c: Coupon, f: "isActive" | "showAtCheckout", v: boolean) =>
    start(async () => {
      if (await run(() => setCouponFlag(c.id, f, v), "Saved")) router.refresh();
    });

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div>
        <div className="mb-3 flex justify-end">
          <button type="button" onClick={() => setEditing("new")} className={btn.gold}>
            Add Coupon
          </button>
        </div>
        {coupons.length === 0 ? (
          <EmptyState title="No coupons yet">Create one, like WELCOME10 for 10% off a first order.</EmptyState>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            {coupons.map((c) => {
              const s = state(c);
              return (
                <li key={c.id} className="flex flex-col rounded-xl border border-cream-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block font-mono text-lg font-bold tracking-wide text-forest-900">{c.code}</span>
                      <span className="block text-ink">{couponLabel(c)}</span>
                      {c.description && <span className="block text-sm text-ink-muted">{c.description}</span>}
                    </span>
                    <Badge tone={s.tone}>{s.label}</Badge>
                  </div>
                  <ul className="mt-2 flex flex-col gap-0.5 text-sm text-ink-muted">
                    {c.minOrder > 0 && <li>Orders from {formatINR(c.minOrder)}</li>}
                    <li>
                      Used {c.usedCount}
                      {c.usageLimit !== null ? ` of ${c.usageLimit}` : ""} times
                    </li>
                    {(c.startsAt || c.expiresAt) && (
                      <li>
                        {c.startsAt ? `From ${formatDate(c.startsAt)}` : ""}
                        {c.startsAt && c.expiresAt ? " " : ""}
                        {c.expiresAt ? `until ${formatDate(c.expiresAt)}` : ""}
                      </li>
                    )}
                  </ul>
                  <div className="mt-3 flex flex-col border-t border-cream-200 pt-2">
                    <Toggle checked={c.isActive} disabled={pending} onChange={(v) => flag(c, "isActive", v)} label="On" />
                    <Toggle checked={c.showAtCheckout} disabled={pending} onChange={(v) => flag(c, "showAtCheckout", v)} label="Suggest at checkout" />
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button type="button" onClick={() => setEditing(c)} className={`${btn.secondary} flex-1`}>
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        if (!confirm(`Delete the coupon ${c.code}? Past orders keep their discount.`)) return;
                        start(async () => {
                          if (await run(() => deleteCoupon(c.id), "Coupon deleted")) router.refresh();
                        });
                      }}
                      className={btn.danger}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {editing && <CouponForm key={editing === "new" ? "new" : editing.id} coupon={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
    </div>
  );
}

function CouponForm({ coupon, onDone }: { coupon: Coupon | null; onDone: () => void }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const [code, setCode] = useState(coupon?.code ?? "");
  const [description, setDescription] = useState(coupon?.description ?? "");
  const [kind, setKind] = useState<Coupon["kind"]>(coupon?.kind ?? "percent");
  const [value, setValue] = useState(String(coupon?.value ?? ""));
  const [minOrder, setMinOrder] = useState(String(coupon?.minOrder || ""));
  const [maxDiscount, setMaxDiscount] = useState(String(coupon?.maxDiscount ?? ""));
  const [startsAt, setStartsAt] = useState(toDateInput(coupon?.startsAt ?? null));
  const [expiresAt, setExpiresAt] = useState(toDateInput(coupon?.expiresAt ?? null));
  const [usageLimit, setUsageLimit] = useState(String(coupon?.usageLimit ?? ""));
  const [isActive, setActive] = useState(coupon?.isActive ?? true);
  const [showAtCheckout, setShow] = useState(coupon?.showAtCheckout ?? false);

  return (
    <Card className="p-4 sm:p-5 xl:sticky xl:top-6">
      <CardTitle>{coupon ? `Edit ${coupon.code}` : "New coupon"}</CardTitle>
      <form
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const ok = await run(
              () =>
                saveCoupon({
                  id: coupon?.id,
                  code,
                  description,
                  kind,
                  value: Number(value),
                  minOrder: Number(minOrder) || 0,
                  maxDiscount: maxDiscount ? Number(maxDiscount) : null,
                  startsAt,
                  expiresAt,
                  usageLimit: usageLimit ? Number(usageLimit) : null,
                  isActive,
                  showAtCheckout,
                }),
              "Coupon saved",
            );
            if (ok) {
              onDone();
              router.refresh();
            }
          });
        }}
      >
        <Field label="Code" htmlFor="cp-code" hint="What customers type, e.g. GHEE10" className="sm:col-span-2">
          <input
            id="cp-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))}
            required
            maxLength={30}
            className={`${inputCls} font-mono uppercase tracking-wide`}
          />
        </Field>
        <Field label="Shown to customers" htmlFor="cp-desc" hint="e.g. On your first order" optional className="sm:col-span-2">
          <input id="cp-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={120} className={inputCls} />
        </Field>
        <Field label="Discount type" htmlFor="cp-kind">
          <select id="cp-kind" value={kind} onChange={(e) => setKind(e.target.value as Coupon["kind"])} className={inputCls}>
            <option value="percent">Percent off</option>
            <option value="flat">Rupees off</option>
          </select>
        </Field>
        <Field label={kind === "percent" ? "Percent off" : "Rupees off"} htmlFor="cp-value">
          <input id="cp-value" type="number" inputMode="numeric" min={1} max={kind === "percent" ? 100 : undefined} step={1} value={value} onChange={(e) => setValue(e.target.value)} required className={inputCls} />
        </Field>
        <Field label="Minimum order (₹)" htmlFor="cp-min" optional>
          <input id="cp-min" type="number" inputMode="numeric" min={0} step={1} value={minOrder} onChange={(e) => setMinOrder(e.target.value)} className={inputCls} />
        </Field>
        {kind === "percent" ? (
          <Field label="Maximum discount (₹)" htmlFor="cp-max" optional>
            <input id="cp-max" type="number" inputMode="numeric" min={1} step={1} value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value)} className={inputCls} />
          </Field>
        ) : (
          <span className="hidden sm:block" />
        )}
        <Field label="Starts on" htmlFor="cp-start" optional>
          <input id="cp-start" type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Ends on" htmlFor="cp-end" hint="Works until the end of this day." optional>
          <input id="cp-end" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Total uses allowed" htmlFor="cp-limit" hint="Empty for no limit." optional>
          <input id="cp-limit" type="number" inputMode="numeric" min={1} step={1} value={usageLimit} onChange={(e) => setUsageLimit(e.target.value)} className={inputCls} />
        </Field>
        <div className="flex flex-col sm:col-span-2">
          <Toggle checked={isActive} onChange={setActive} label="On" description="Customers can use it (between its dates)." />
          <Toggle checked={showAtCheckout} onChange={setShow} label="Suggest at checkout" description="Shown as an offer on the checkout page." />
        </div>
        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" disabled={pending} className={`${btn.primary} flex-1`}>
            Save Coupon
          </button>
          <button type="button" onClick={onDone} className={btn.secondary}>
            Cancel
          </button>
        </div>
      </form>
    </Card>
  );
}
