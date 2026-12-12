import type { Metadata } from "next";
import { ContactView } from "@/components/views/contact-view";
import { getPage, getSettings } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Call, email or write to Farmly Farms in Kemthal, Aligarh for orders, bulk enquiries and questions about our ghee.",
  alternates: { canonical: "/contact" },
};

// Words come from Admin > Pages > Contact; phone, email and address from Site Settings.
export default async function ContactPage() {
  const [contact, { store, content }] = await Promise.all([getPage("contact"), getSettings()]);
  return <ContactView contact={contact} store={store} faqs={content.faqs} />;
}
