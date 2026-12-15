"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { PlacedOrder } from "@/app/(store)/checkout/actions";
import { formatINR } from "@/lib/products";
import { phoneHref } from "@/lib/settings";
import { useSiteData } from "./site-data";
import { CheckIcon } from "./icons";
import { LAST_ORDER_KEY } from "./checkout-form";
import { btnGold, btnOutline } from "./ui";

const noop = () => () => {};
const readRaw = () => {
  try {
    return sessionStorage.getItem(LAST_ORDER_KEY);
  } catch {
    return null;
  }
};

function parse(raw: string | null): PlacedOrder | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as PlacedOrder;
  } catch {
    return null;
  }
}

export function OrderConfirmation() {
  const { store } = useSiteData().settings;
  const CONTACT = { phone: store.phone, phoneHref: phoneHref(store.phone) };
  // undefined = still on the server / hydrating
  const raw = useSyncExternalStore(noop, readRaw, () => undefined);
  if (raw === undefined) return <div aria-busy="true" className="mx-auto min-h-[50vh] max-w-3xl animate-pulse rounded-2xl bg-cream-100" />;

  const order = parse(raw);

  if (!order) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-cream-200 bg-white px-6 py-14 text-center shadow-sm">
        <h1 className="font-serif text-(length:--text-fluid-h2) font-bold text-forest-900">No recent order found</h1>
        <p className="mx-auto mt-3 max-w-[44ch] text-ink-muted">
          If you placed an order and need help, call us at{" "}
          <a href={CONTACT.phoneHref} className="font-semibold text-forest-700 underline">
            {CONTACT.phone}
          </a>
          .
        </p>
        <Link href="/shop" className={`${btnGold} mt-6`}>
          Shop Ghee
        </Link>
      </div>
    );
  }

  const c = order.customer;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-2xl border border-cream-200 bg-white p-6 text-center shadow-sm sm:p-10">
        <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-forest-800 text-cream-50">
          <CheckIcon className="h-8 w-8" strokeWidth={2.4} />
        </span>
        <h1 className="mt-5 font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900">
          Thank you, {c.name.split(" ")[0]}!
        </h1>
        <p className="mx-auto mt-3 max-w-[50ch] text-(length:--text-fluid-base) text-ink">
          Your order has been placed. We will call you on <strong className="whitespace-nowrap font-semibold">+91 {c.phone}</strong> to
          confirm it before dispatch.
        </p>
        <p className="mt-4 inline-block rounded-full bg-cream-100 px-4 py-1.5 font-semibold tabular-nums text-forest-900">
          Order ID: {order.id}
        </p>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <section aria-labelledby="oc-items" className="rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 id="oc-items" className="font-semibold text-forest-900">
            Order Summary
          </h2>
          <ul className="mt-3 divide-y divide-cream-200">
            {order.lines.map((l) => (
              <li key={l.slug} className="flex justify-between gap-3 py-2.5">
                <span className="text-ink">
                  {l.name} {l.size} <span className="text-ink-muted">× {l.qty}</span>
                </span>
                <span className="whitespace-nowrap font-semibold tabular-nums">{formatINR(l.total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-2 flex flex-col gap-1 border-t border-cream-200 pt-3">
            {order.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-ink-muted">Coupon {order.couponCode}</dt>
                <dd className="font-semibold tabular-nums text-forest-700">-{formatINR(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-ink-muted">Shipping</dt>
              <dd className={`font-semibold tabular-nums ${order.deliveryFee ? "" : "text-forest-700"}`}>
                {order.deliveryFee ? formatINR(order.deliveryFee) : "Free"}
              </dd>
            </div>
            <div className="flex justify-between text-lg">
              <dt className="font-semibold text-forest-900">
                Total ({order.payment === "Online" ? "Paid online" : "Cash on Delivery"})
              </dt>
              <dd className="font-bold tabular-nums text-forest-900">{formatINR(order.total)}</dd>
            </div>
            {order.payment === "Online" && order.paymentId && (
              <p className="text-sm text-ink-muted">
                Payment ID <span className="select-all font-mono">{order.paymentId}</span>
              </p>
            )}
          </dl>
        </section>

        <section aria-labelledby="oc-address" className="rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 id="oc-address" className="font-semibold text-forest-900">
            Delivering To
          </h2>
          <address className="mt-3 not-italic leading-relaxed text-ink">
            {c.name}
            <br />
            {c.address}
            {c.landmark && (
              <>
                <br />
                Near {c.landmark}
              </>
            )}
            <br />
            {c.city}, {c.state} {c.pincode}
          </address>
          <p className="mt-4 text-sm text-ink-muted">
            Questions about your order? Call{" "}
            <a href={CONTACT.phoneHref} className="whitespace-nowrap font-semibold text-forest-700 underline">
              {CONTACT.phone}
            </a>
          </p>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className={btnGold}>
          Continue Shopping
        </Link>
        <Link href="/" className={btnOutline}>
          Back to Home
        </Link>
      </div>
    </div>
  );
}
