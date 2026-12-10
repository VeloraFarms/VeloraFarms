import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout-form";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <main className="flex-1">
      <PageHeader
        crumbs={[{ href: "/", label: "Home" }, { href: "/shop", label: "Shop" }, { label: "Checkout" }]}
        title="Checkout"
        sub="Free shipping across India. Pay by cash or UPI when your ghee arrives."
      />
      <div className="container-main section-y">
        <CheckoutForm />
      </div>
    </main>
  );
}
