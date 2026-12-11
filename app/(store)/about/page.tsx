import type { Metadata } from "next";
import { AboutView } from "@/components/views/about-view";
import { getPage } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "About Us & Our Farm",
  description:
    "Velora Farms is a family-owned farm in Kemthal, Aligarh, raising indigenous cows and buffaloes and making pure ghee by the traditional Bilona method.",
  alternates: { canonical: "/about" },
};

// Words and pictures come from Admin > Pages > About; the steps are shared with the home page.
export default async function AboutPage() {
  const [about, home] = await Promise.all([getPage("about"), getPage("home")]);
  return <AboutView about={about} steps={home.process.steps} />;
}
