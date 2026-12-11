import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";
import { CONTACT } from "@/lib/content";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy-policy" } };

export default function PrivacyPolicy() {
  return (
    <PolicyPage title="Privacy Policy" path="/privacy-policy">
      <p>
        Velora Farms respects your privacy. This policy explains what information we collect when you use this website
        and how we use it.
      </p>
      <h2>Information we collect</h2>
      <ul>
        <li>
          <strong>Order details:</strong> your name, mobile number, email (if you give it), delivery address and the
          products you order.
        </li>
        <li>
          <strong>Messages:</strong> anything you send us by phone, email or the contact form.
        </li>
        <li>
          <strong>Cart and wishlist:</strong> saved only in your own browser so they are there when you come back. We do
          not see them unless you place an order.
        </li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To confirm, pack and deliver your order and to contact you about it.</li>
        <li>To answer your questions and resolve any problem with an order.</li>
        <li>To meet legal, tax and accounting requirements.</li>
      </ul>
      <p>We do not sell or rent your personal information to anyone.</p>
      <h2>Who we share it with</h2>
      <p>
        We share your name, phone number and address with our courier partners only to deliver your order, and with
        service providers that help us run the business, only as needed.
      </p>
      <h2>Your choices</h2>
      <p>
        You can ask us to see, correct or delete the personal information we hold about you by contacting us. You can
        clear your saved cart and wishlist at any time by clearing your browser data.
      </p>
      <h2>Contact</h2>
      <p>
        For any privacy question, email <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or call{" "}
        <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>.
      </p>
    </PolicyPage>
  );
}
