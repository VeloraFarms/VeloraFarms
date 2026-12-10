import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";
import { CONTACT } from "@/lib/content";

export const metadata: Metadata = { title: "Returns & Refunds", alternates: { canonical: "/refund-policy" } };

export default function RefundPolicy() {
  return (
    <PolicyPage title="Returns & Refunds" path="/refund-policy">
      <p>
        Ghee is a food product, so for hygiene and safety reasons we cannot accept returns of opened jars. We will always
        make it right if something goes wrong with your order.
      </p>
      <h2>When we offer a replacement or refund</h2>
      <ul>
        <li>The jar arrived broken, leaking or damaged.</li>
        <li>You received the wrong product or size.</li>
        <li>An item from your order is missing.</li>
        <li>The seal was broken when the parcel arrived.</li>
      </ul>
      <h2>How to raise a request</h2>
      <ul>
        <li>Contact us within 48 hours of delivery.</li>
        <li>Share your order ID and clear photos or an unboxing video of the parcel and the jar.</li>
        <li>Please keep the jar and packaging until your request is resolved.</li>
      </ul>
      <h2>Refunds</h2>
      <p>
        Once your request is approved, we will send a replacement, or refund the amount you paid to your UPI ID or bank
        account. Refunds are usually processed within 5 to 7 working days of approval.
      </p>
      <h2>Cancellations</h2>
      <p>
        You can cancel your order at any time before it is dispatched by calling or emailing us. Orders that have already
        been dispatched cannot be cancelled.
      </p>
      <h2>Contact</h2>
      <p>
        Call <a href={CONTACT.phoneHref}>{CONTACT.phone}</a> or email <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
      </p>
    </PolicyPage>
  );
}
