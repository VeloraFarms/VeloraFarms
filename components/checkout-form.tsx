"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent, type InputHTMLAttributes } from "react";
import {
  applyCoupon,
  closePayment,
  placeOrder,
  verifyPayment,
  type CheckoutInput,
  type PaymentMethod,
  type PaymentRequest,
  type PlacedOrder,
} from "@/app/(store)/checkout/actions";
import { INDIAN_STATES } from "@/lib/content";
import { deliveryFee, formatINR, maxQty, shippingText } from "@/lib/products";
import type { CheckoutCoupon } from "@/lib/types";
import { CouponBox } from "./coupon-box";
import { useSiteData } from "./site-data";
import { BagIcon, CardIcon, PinIcon, ShieldIcon, TruckIcon, WalletIcon } from "./icons";
import { QtyStepper } from "./product-controls";
import { PickField } from "./pick-field";
import { useHydrated, useStore } from "./store";
import { btnGold, fieldInput, fieldLabel } from "./ui";

export const LAST_ORDER_KEY = "velora-last-order";

type Errors = Partial<Record<keyof CheckoutInput | "form", string>>;
type Field = Exclude<keyof CheckoutInput, "items" | "coupon" | "payment">;
export type CheckoutPrefill = Partial<Record<Field, string>>;
type Applied = { code: string; discount: number };

// Razorpay Checkout (https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/)
type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type RazorpayCheckout = { open: () => void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckout;
  }
}
const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    let tag = document.querySelector<HTMLScriptElement>(`script[src="${RAZORPAY_SRC}"]`);
    if (!tag) {
      tag = document.createElement("script");
      tag.src = RAZORPAY_SRC;
      tag.async = true;
      document.body.appendChild(tag);
    }
    tag.addEventListener("load", () => resolve(!!window.Razorpay), { once: true });
    tag.addEventListener("error", () => resolve(false), { once: true });
  });
}

export function CheckoutForm({
  prefill = {},
  coupons = [],
  onlinePayment = false,
  guest = false,
}: {
  prefill?: CheckoutPrefill;
  coupons?: CheckoutCoupon[];
  onlinePayment?: boolean;
  /** not logged in: offer the login, but don't ask for it */
  guest?: boolean;
}) {
  const router = useRouter();
  const { lines, subtotal, count, soldOut, setQty, removeFromCart, clearCart } = useStore();
  const { delivery, store } = useSiteData().settings;
  const [method, setMethod] = useState<PaymentMethod>("COD");
  // "pay": Razorpay is open; "verify": checking the payment with the server
  const [payStage, setPayStage] = useState<"pay" | "verify" | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const hydrated = useHydrated();
  const [applied, setApplied] = useState<Applied | null>(null);
  const [couponMsg, setCouponMsg] = useState("");

  // The cart changed: check the applied coupon again (it may no longer qualify).
  const checkedFor = useRef(subtotal);
  useEffect(() => {
    if (!applied || checkedFor.current === subtotal) return;
    checkedFor.current = subtotal;
    let live = true;
    applyCoupon(applied.code, lines.map((l) => ({ slug: l.product.slug, qty: l.qty }))).then((res) => {
      if (!live) return;
      if (res.ok) setApplied({ code: res.code, discount: res.discount });
      else {
        setApplied(null);
        setCouponMsg(res.error);
      }
    });
    return () => {
      live = false;
    };
  }, [subtotal, applied, lines]);

  // fetch Razorpay's script early, so the payment window opens without a wait
  useEffect(() => {
    if (onlinePayment) loadRazorpay();
  }, [onlinePayment]);

  const discount = applied?.discount ?? 0;
  const fee = deliveryFee(delivery, subtotal - discount);
  const total = subtotal - discount + fee;

  // the saved cart only exists in the browser: don't flash "empty" before it loads
  if (!hydrated) {
    return <div aria-busy="true" className="min-h-[60vh] animate-pulse rounded-2xl bg-cream-100" />;
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-cream-200 bg-white px-6 py-14 text-center shadow-sm">
        <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-cream-100 text-forest-700">
          <BagIcon className="h-9 w-9" />
        </span>
        <h2 className="mt-5 font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">Your cart is empty</h2>
        <p className="mx-auto mt-2 max-w-[40ch] text-ink-muted">Add some pure Bilona ghee to your cart to check out.</p>
        <Link href="/shop" className={`${btnGold} mt-6`}>
          Shop Ghee
        </Link>
      </div>
    );
  }

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const get = (k: Field) => String(fd.get(k) ?? "");
    const input: CheckoutInput = {
      name: get("name"),
      phone: get("phone"),
      email: get("email"),
      address: get("address"),
      landmark: get("landmark"),
      city: get("city"),
      state: get("state"),
      pincode: get("pincode"),
      notes: get("notes"),
      coupon: applied?.code ?? "",
      payment: onlinePayment ? method : "COD",
      items: lines.map((l) => ({ slug: l.product.slug, qty: l.qty })),
    };
    setErrors({});
    startTransition(async () => {
      try {
        if (input.payment === "Online" && !(await loadRazorpay())) {
          setErrors({ form: "The payment window could not load. Check your connection and try again, or choose Cash on Delivery." });
          return;
        }
        const res = await placeOrder(input);
        if (!res.ok) {
          setErrors(res.errors);
          const first = Object.keys(res.errors).find((k) => k !== "form");
          if (first) document.getElementById(`co-${first}`)?.focus();
          return;
        }
        if ("pay" in res) openPayment(res.pay);
        else finish(res.order);
      } catch {
        setErrors({ form: "Something went wrong. Please check your connection and try again." });
      }
    });
  };

  const finish = (order: PlacedOrder) => {
    sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order));
    clearCart();
    router.push("/order-confirmed");
  };

  const openPayment = (pay: PaymentRequest) => {
    const Razorpay = window.Razorpay;
    if (!Razorpay) {
      closePayment(pay.orderId).catch(() => {});
      setErrors({ form: "The payment window could not load. Please try again, or choose Cash on Delivery." });
      return;
    }
    setPayStage("pay");
    const rzp = new Razorpay({
      key: pay.keyId,
      order_id: pay.razorpayOrderId,
      amount: pay.amount,
      currency: "INR",
      name: store.name,
      description: `Order ${pay.orderNumber}`,
      prefill: pay.prefill,
      notes: { order_number: pay.orderNumber },
      theme: { color: "#1e4a28" },
      timeout: 900, // seconds; unpaid orders expire after 30 minutes
      modal: {
        confirm_close: true,
        ondismiss: async () => {
          // nothing is kept for an unpaid order, unless a payment went through after all
          setPayStage("verify");
          const res = await closePayment(pay.orderId).catch(() => null);
          if (res?.ok) return finish(res.order);
          setPayStage(null);
          setErrors({
            form: res?.error
              ? `${res.error} Order number: ${pay.orderNumber}.`
              : "Payment was not completed, so no order was placed. You can try again.",
          });
        },
      },
      handler: async (r: RazorpayResponse) => {
        setPayStage("verify");
        try {
          const res = await verifyPayment({
            orderId: pay.orderId,
            razorpayOrderId: r.razorpay_order_id,
            razorpayPaymentId: r.razorpay_payment_id,
            razorpaySignature: r.razorpay_signature,
          });
          if (res.ok) return finish(res.order);
          setErrors({ form: `${res.error} Order number: ${pay.orderNumber}.` });
        } catch {
          setErrors({
            form: `We could not reach our server to confirm your payment. If money was taken, your order ${pay.orderNumber} will be confirmed shortly.`,
          });
        }
        setPayStage(null);
      },
    });
    rzp.open();
  };

  const busy = pending || payStage !== null;
  const busyText =
    payStage === "verify" ? "Confirming Payment..." : payStage === "pay" || method === "Online" ? "Opening Payment..." : "Placing Order...";

  const field = (name: Field, label: string, props: InputHTMLAttributes<HTMLInputElement> = {}, optional = false) => (
    <div>
      <label htmlFor={`co-${name}`} className={fieldLabel}>
        {label}
        {optional && <span className="font-normal text-ink-muted"> (optional)</span>}
      </label>
      <input
        id={`co-${name}`}
        name={name}
        required={!optional}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `co-${name}-err` : undefined}
        onInput={() => errors[name] && setErrors((e) => ({ ...e, [name]: undefined }))}
        defaultValue={prefill[name]}
        className={fieldInput}
        {...props}
      />
      {errors[name] && (
        <p id={`co-${name}-err`} className="mt-1 text-[length:var(--field-hint)] font-medium text-red-700">
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-12">
      <div className="flex flex-col gap-6">
        <fieldset className="rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <legend className="sr-only">Contact details</legend>
          <h2 className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">Contact Details</h2>
          {guest && (
            <p className="mt-2 text-ink-muted">
              No account needed. Have one?{" "}
              <Link href="/login?next=/checkout" className="inline-block py-2 font-semibold text-forest-700 underline">
                Log in
              </Link>{" "}
              to fill in your details.
            </p>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{field("name", "Full name", { autoComplete: "name" })}</div>
            {field("phone", "Mobile number", {
              type: "tel",
              inputMode: "numeric",
              autoComplete: "tel-national",
              maxLength: 14,
              placeholder: "10-digit mobile number",
            })}
            {field("email", guest ? "Email for order updates" : "Email", { type: "email", autoComplete: "email" }, true)}
          </div>
        </fieldset>

        <fieldset className="rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <legend className="sr-only">Delivery address</legend>
          <h2 className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">Delivery Address</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              {field("address", "House no., street, area", { autoComplete: "street-address" })}
            </div>
            <div className="sm:col-span-2">{field("landmark", "Landmark", {}, true)}</div>
            {field("city", "City / Town", { autoComplete: "address-level2" })}
            {field("pincode", "Pincode", {
              inputMode: "numeric",
              autoComplete: "postal-code",
              maxLength: 6,
              pattern: "[0-9]{6}",
            })}
            <div className="sm:col-span-2">
              <label htmlFor="co-state" className={fieldLabel}>
                State
              </label>
              <PickField
                id="co-state"
                name="state"
                options={INDIAN_STATES}
                defaultValue={prefill.state}
                icon={PinIcon}
                searchable
                required
                placeholder="Select or type your state"
                autoComplete="address-level1"
                listLabel="States"
                invalid={!!errors.state}
                describedBy={errors.state ? "co-state-err" : undefined}
                onPick={() => errors.state && setErrors((e) => ({ ...e, state: undefined }))}
              />
              {errors.state && (
                <p id="co-state-err" className="mt-1 text-[length:var(--field-hint)] font-medium text-red-700">
                  {errors.state}
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="co-notes" className={fieldLabel}>
                Order notes <span className="font-normal text-ink-muted">(optional)</span>
              </label>
              <textarea
                id="co-notes"
                name="notes"
                rows={3}
                maxLength={500}
                placeholder="Anything we should know about the delivery"
                className={`${fieldInput} min-h-24 resize-y`}
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
          <legend className="sr-only">Payment</legend>
          <h2 className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">Payment</h2>
          <div className="mt-5 flex flex-col gap-3">
            {onlinePayment && (
              <label className={payOption(method === "Online")}>
                <input
                  type="radio"
                  name="payment"
                  value="Online"
                  checked={method === "Online"}
                  onChange={() => setMethod("Online")}
                  className="mt-1 h-5 w-5 accent-forest-800"
                />
                <span>
                  <span className="flex items-center gap-2 font-semibold text-forest-900">
                    <CardIcon className="h-5 w-5" /> Pay Online
                  </span>
                  <span className="mt-0.5 block text-[0.95rem] text-ink-muted">
                    UPI, cards, net banking or wallets, securely through Razorpay.
                  </span>
                </span>
              </label>
            )}
            <label className={payOption(method === "COD" || !onlinePayment)}>
              <input
                type="radio"
                name="payment"
                value="COD"
                checked={method === "COD" || !onlinePayment}
                onChange={() => setMethod("COD")}
                className="mt-1 h-5 w-5 accent-forest-800"
              />
              <span>
                <span className="flex items-center gap-2 font-semibold text-forest-900">
                  <WalletIcon className="h-5 w-5" /> Cash on Delivery
                </span>
                <span className="mt-0.5 block text-[0.95rem] text-ink-muted">
                  Pay by cash or UPI when your order arrives. No advance payment needed.
                </span>
              </span>
            </label>
          </div>
        </fieldset>
      </div>

      <aside aria-labelledby="summary-title" className="lg:sticky lg:top-[calc(clamp(80px,6.5vw,116px)+1.5rem)]">
        <div className="rounded-2xl border border-cream-200 bg-cream-100 p-5 sm:p-6 lg:p-7">
          <h2 id="summary-title" className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">
            Order Summary <span className="font-sans text-base font-medium text-ink-muted">({count} {count === 1 ? "item" : "items"})</span>
          </h2>
          <ul className="mt-4 divide-y divide-cream-200">
            {lines.map(({ product: p, qty, total }) => (
              <li key={p.slug} className="flex gap-3 py-3">
                <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-cream-200 bg-white">
                  <Image src={p.image} alt="" fill sizes="64px" className="object-cover" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2">
                    <p className="font-semibold leading-snug text-forest-900">
                      {p.name}
                      <span className="block text-sm font-medium text-ink-muted">{p.sizeLabel}</span>
                    </p>
                    <span className="whitespace-nowrap font-semibold tabular-nums">{formatINR(total)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <QtyStepper size="sm" value={qty} max={maxQty(p)} onChange={(n) => setQty(p.slug, n)} label={`${p.name} ${p.sizeLabel}`} />
                    <button
                      type="button"
                      onClick={() => removeFromCart(p.slug)}
                      className="min-h-11 px-1 text-sm font-medium text-ink-muted hover:text-red-700 hover:underline"
                      aria-label={`Remove ${p.name} ${p.sizeLabel}`}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {soldOut.length > 0 && (
            <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
              Sold out and removed from this order: {soldOut.map((p) => `${p.name} ${p.sizeLabel}`).join(", ")}
            </p>
          )}

          <CouponBox
            coupons={coupons}
            subtotal={subtotal}
            applied={applied}
            message={couponMsg}
            onApply={async (code) => {
              setCouponMsg("");
              const res = await applyCoupon(code, lines.map((l) => ({ slug: l.product.slug, qty: l.qty })));
              if (res.ok) {
                checkedFor.current = subtotal;
                setApplied({ code: res.code, discount: res.discount });
                return true;
              }
              setCouponMsg(res.error);
              return false;
            }}
            onRemove={() => {
              setApplied(null);
              setCouponMsg("");
            }}
          />

          <dl className="mt-4 flex flex-col gap-1.5 border-t border-cream-200 pt-4">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Subtotal</dt>
              <dd className="font-semibold tabular-nums">{formatINR(subtotal)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-ink-muted">Coupon {applied?.code}</dt>
                <dd className="font-semibold tabular-nums text-forest-700">-{formatINR(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-ink-muted">Shipping</dt>
              <dd className={`font-semibold tabular-nums ${fee === 0 ? "text-forest-700" : ""}`}>{fee === 0 ? "Free" : formatINR(fee)}</dd>
            </div>
            {fee > 0 && delivery.freeAbove > 0 && (
              <p className="text-sm text-forest-700">
                Add {formatINR(delivery.freeAbove - (subtotal - discount))} more for free shipping
              </p>
            )}
            <div className="mt-1 flex justify-between border-t border-cream-200 pt-2 text-lg">
              <dt className="font-semibold text-forest-900">Total</dt>
              <dd className="font-bold tabular-nums text-forest-900">{formatINR(total)}</dd>
            </div>
          </dl>

          {errors.form && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">
              {errors.form}
            </p>
          )}

          <button type="submit" disabled={busy} className={`${btnGold} mt-5 w-full lg:min-h-14`}>
            {busy ? busyText : `${method === "Online" && onlinePayment ? "Pay" : "Place Order"} · ${formatINR(total)}`}
          </button>
          <ul className="mt-4 flex flex-col gap-2 text-sm text-ink-muted">
            <li className="flex items-center gap-2">
              <TruckIcon className="h-4 w-4 shrink-0 text-forest-700" /> {delivery.estimate || shippingText(delivery)}
            </li>
            <li className="flex items-center gap-2">
              <ShieldIcon className="h-4 w-4 shrink-0 text-forest-700" /> Your details are only used to deliver your order
            </li>
          </ul>
        </div>
      </aside>
    </form>
  );
}

const payOption = (on: boolean) =>
  `flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border-2 p-4 ${on ? "border-forest-800 bg-cream-50" : "border-cream-200 bg-white"}`;
