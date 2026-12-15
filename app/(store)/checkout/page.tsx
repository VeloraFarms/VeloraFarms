import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CheckoutForm, type CheckoutPrefill } from "@/components/checkout-form";
import { PageHeader } from "@/components/ui";
import { getCheckoutCoupons, getSettings } from "@/lib/server/catalog";
import { razorpayEnabled } from "@/lib/server/razorpay";
import { currentCustomer } from "@/lib/server/session";
import { shippingText } from "@/lib/products";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const { delivery } = await getSettings();
  return (
    <main className="flex-1">
      <PageHeader
        crumbs={[{ href: "/", label: "Home" }, { href: "/shop", label: "Shop" }, { label: "Checkout" }]}
        title="Checkout"
        sub={`${shippingText(delivery)}. ${razorpayEnabled() ? "Pay online, or by cash or UPI when your ghee arrives." : "Pay by cash or UPI when your ghee arrives."}`}
      />
      <div className="container-main section-y">
        <Suspense fallback={<div aria-busy="true" className="min-h-[60vh] animate-pulse rounded-2xl bg-cream-100" />}>
          <Checkout />
        </Suspense>
      </div>
    </main>
  );
}

/** Ordering needs an account: sends guests to log in, then back here. Fills in their details. */
async function Checkout() {
  const [customer, coupons] = await Promise.all([currentCustomer(), getCheckoutCoupons()]);
  if (!customer) redirect("/login?next=/checkout");
  const a = customer.address ?? {};
  const prefill: CheckoutPrefill = {
    name: customer.name,
    email: customer.email,
    phone: a.phone || customer.phone,
    address: a.address,
    landmark: a.landmark,
    city: a.city,
    state: a.state,
    pincode: a.pincode,
  };
  return <CheckoutForm prefill={prefill} coupons={coupons} onlinePayment={razorpayEnabled()} />;
}
