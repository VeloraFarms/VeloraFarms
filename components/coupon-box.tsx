"use client";

import { useState, useTransition } from "react";
import { couponDiscount, couponLabel, formatINR } from "@/lib/products";
import type { CheckoutCoupon } from "@/lib/types";
import { CheckIcon } from "./icons";

/**
 * Coupon code field plus the coupons the admin chose to suggest at checkout.
 * Suggestions the cart does not qualify for yet say how much more to add.
 */
export function CouponBox({
  coupons,
  subtotal,
  applied,
  message,
  onApply,
  onRemove,
}: {
  coupons: CheckoutCoupon[];
  subtotal: number;
  applied: { code: string; discount: number } | null;
  message: string;
  onApply: (code: string) => Promise<boolean>;
  onRemove: () => void;
}) {
  const [code, setCode] = useState("");
  const [pending, start] = useTransition();
  const [busyCode, setBusyCode] = useState("");

  const apply = (c: string) => {
    setBusyCode(c);
    start(async () => {
      if (await onApply(c)) setCode("");
      setBusyCode("");
    });
  };

  // best saving first; ones the cart can use before ones it can't
  const suggestions = coupons
    .filter((c) => c.code !== applied?.code)
    .map((c) => ({ c, saves: couponDiscount(c, subtotal), short: Math.max(0, c.minOrder - subtotal) }))
    .sort((a, b) => Number(a.short > 0) - Number(b.short > 0) || b.saves - a.saves || a.short - b.short);

  return (
    <div className="mt-4 border-t border-cream-200 pt-4">
      {applied ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-forest-700/30 bg-forest-800/5 px-3 py-2.5">
          <p className="flex min-w-0 items-center gap-2 text-sm">
            <CheckIcon className="h-5 w-5 shrink-0 text-forest-700" strokeWidth={2.2} />
            <span className="min-w-0">
              <span className="font-bold tracking-wide text-forest-900">{applied.code}</span>
              <span className="block text-forest-700">You save {formatINR(applied.discount)}</span>
            </span>
          </p>
          <button
            type="button"
            onClick={onRemove}
            className="min-h-11 shrink-0 px-2 text-sm font-semibold text-ink-muted hover:text-red-700 hover:underline"
          >
            Remove
          </button>
        </div>
      ) : (
        <div>
          <label htmlFor="co-coupon" className="block text-[length:var(--field-label)] font-semibold text-forest-900">
            Coupon code
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="co-coupon"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (code.trim()) apply(code.trim());
                }
              }}
              autoComplete="off"
              autoCapitalize="characters"
              placeholder="Enter code"
              maxLength={30}
              className="block min-h-[var(--field-h)] min-w-0 flex-1 rounded-[clamp(0.75rem,0.7rem+0.2vw,1rem)] border border-cream-200 bg-white px-[clamp(0.75rem,0.65rem+0.3vw,1.125rem)] text-[length:var(--field-text)] uppercase text-ink outline-none placeholder:normal-case placeholder:text-ink-muted/70 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
            />
            <button
              type="button"
              disabled={pending || !code.trim()}
              onClick={() => apply(code.trim())}
              className="inline-flex min-h-[var(--field-h)] shrink-0 items-center rounded-[clamp(0.75rem,0.7rem+0.2vw,1rem)] bg-forest-800 px-[clamp(1rem,0.85rem+0.4vw,1.5rem)] text-[length:var(--field-hint)] font-semibold text-cream-50 hover:bg-forest-700 disabled:opacity-50"
            >
              {pending && busyCode === code.trim() ? "Checking..." : "Apply"}
            </button>
          </div>
        </div>
      )}

      {message && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-700">
          {message}
        </p>
      )}

      {suggestions.length > 0 && (
        <div className="mt-3">
          <p className="text-sm font-semibold text-forest-900">{applied ? "Other offers" : "Offers for you"}</p>
          <ul className="mt-2 flex flex-col gap-2">
            {suggestions.map(({ c, saves, short }) => (
              <li
                key={c.code}
                className={`flex items-center justify-between gap-3 rounded-xl border border-dashed px-3 py-2 ${
                  short > 0 ? "border-cream-200 bg-cream-50/60" : "border-gold-500/70 bg-white"
                }`}
              >
                <span className="min-w-0 text-sm leading-snug">
                  <span className="font-bold tracking-wide text-forest-900">{c.code}</span>
                  <span className="text-ink"> · {couponLabel(c)}</span>
                  {c.description && <span className="block text-ink-muted">{c.description}</span>}
                  <span className={`block font-medium ${short > 0 ? "text-ink-muted" : "text-forest-700"}`}>
                    {short > 0 ? `Add ${formatINR(short)} more to unlock` : `You save ${formatINR(saves)}`}
                  </span>
                </span>
                {short === 0 && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => apply(c.code)}
                    className="inline-flex min-h-11 shrink-0 items-center rounded-full border-2 border-forest-800 px-4 text-sm font-semibold text-forest-900 hover:bg-forest-800 hover:text-cream-50 disabled:opacity-50"
                  >
                    {pending && busyCode === c.code ? "Applying..." : "Apply"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
