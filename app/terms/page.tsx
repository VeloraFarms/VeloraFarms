import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/policy-page";
import { CONTACT } from "@/lib/content";

export const metadata: Metadata = { title: "Terms & Conditions", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <PolicyPage title="Terms & Conditions" path="/terms">
      <p>
        These terms apply when you use this website or buy from Velora Farms, Kemthal, Aligarh, Uttar Pradesh, India. By
        placing an order you agree to them.
      </p>
      <h2>Products</h2>
      <p>
        Our ghee is a natural product made in small batches, so colour, texture and aroma can vary slightly between
        batches and seasons. Product photos are for illustration.
      </p>
      <h2>Prices and payment</h2>
      <ul>
        <li>All prices are in Indian Rupees (₹) and include all taxes.</li>
        <li>Shipping is free on all orders within India.</li>
        <li>We currently accept Cash on Delivery. You can pay the delivery partner by cash or UPI.</li>
        <li>We may change prices at any time, but the price shown when you place your order is the price you pay.</li>
      </ul>
      <h2>Orders</h2>
      <p>
        An order is confirmed once we call or message you to confirm it. We may cancel an order if the address is not
        serviceable, the product is out of stock, or we cannot reach you to confirm it.
      </p>
      <h2>Shipping, returns and privacy</h2>
      <p>
        Please read our <Link href="/shipping-policy">Shipping Policy</Link>,{" "}
        <Link href="/refund-policy">Returns &amp; Refunds</Link> and <Link href="/privacy-policy">Privacy Policy</Link>,
        which are part of these terms.
      </p>
      <h2>Health information</h2>
      <p>
        Information on this website is general and is not medical advice. If you have a health condition or dietary
        restriction, please speak to your doctor.
      </p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India. Any dispute is subject to the courts of Aligarh, Uttar Pradesh.</p>
      <h2>Contact</h2>
      <p>
        Call <a href={CONTACT.phoneHref}>{CONTACT.phone}</a> or email <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
      </p>
    </PolicyPage>
  );
}
