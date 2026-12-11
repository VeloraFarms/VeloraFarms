import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/policy-page";
import { CONTACT } from "@/lib/content";

export const metadata: Metadata = { title: "Shipping Policy", alternates: { canonical: "/shipping-policy" } };

export default function ShippingPolicy() {
  return (
    <PolicyPage title="Shipping Policy" path="/shipping-policy">
      <p>
        We ship our ghee from our farm in Kemthal, Aligarh to customers across India. This page explains how shipping
        works.
      </p>
      <h2>Shipping charges</h2>
      <p>Shipping is free on every order, to every serviceable pincode in India. There is no minimum order value.</p>
      <h2>Dispatch and delivery time</h2>
      <ul>
        <li>We call to confirm Cash on Delivery orders before dispatch.</li>
        <li>Orders are usually dispatched within 1 to 2 working days after confirmation.</li>
        <li>Delivery usually takes 3 to 7 working days, depending on your location.</li>
        <li>Remote areas, holidays and weather can sometimes cause delays.</li>
      </ul>
      <h2>Packaging</h2>
      <p>
        Our ghee is packed in glass jars and wrapped with protective packing to keep it safe in transit. Ghee is
        naturally solid in cold weather and liquid in warm weather; this change does not affect its quality.
      </p>
      <h2>Damaged or missing parcels</h2>
      <p>
        If your parcel arrives damaged, please take photos or an unboxing video and contact us within 48 hours of
        delivery. See our <Link href="/refund-policy">Returns &amp; Refunds policy</Link> for details.
      </p>
      <h2>Contact</h2>
      <p>
        For any shipping question, call us at <a href={CONTACT.phoneHref}>{CONTACT.phone}</a> or email{" "}
        <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
      </p>
    </PolicyPage>
  );
}
