import type { Metadata } from "next";
import { BenefitsView } from "@/components/views/benefits-view";
import { getPage } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Benefits of Bilona Ghee",
  description:
    "Why pure, hand-churned A2 Bilona ghee is good for you: digestion, healthy fats, immunity, everyday cooking, and how it differs from regular market ghee.",
  alternates: { canonical: "/benefits" },
};

// Words and pictures come from Admin > Pages > Benefits.
export default async function BenefitsPage() {
  const page = await getPage("benefits");
  return <BenefitsView page={page} />;
}
