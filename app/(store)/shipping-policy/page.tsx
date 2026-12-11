import type { Metadata } from "next";
import { PolicyView } from "@/components/policy-page";
import { richVars } from "@/lib/pages";
import { getPage, getSettings } from "@/lib/server/catalog";

// Text comes from Admin > Pages > Policies.
export async function generateMetadata(): Promise<Metadata> {
  const policies = await getPage("policies");
  return { title: policies.shipping.title, alternates: { canonical: "/shipping-policy" } };
}

export default async function ShippingPolicy() {
  const [policies, settings] = await Promise.all([getPage("policies"), getSettings()]);
  return <PolicyView policies={policies} which="shipping" vars={richVars(settings)} />;
}
