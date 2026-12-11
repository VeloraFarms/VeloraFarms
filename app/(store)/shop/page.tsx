import type { Metadata } from "next";
import { ShopView } from "@/components/views/shop-view";
import { getPage, getSettings } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Shop Ghee",
  description:
    "Shop A2 Desi Cow Ghee and Pure Buffalo Ghee made by the traditional Bilona method. 500 g, 1 kg and 5 kg jars, Cash on Delivery across India.",
};

// Words come from Admin > Pages > Shop; the products from the catalogue.
export default async function ShopPage() {
  const [shop, { content }] = await Promise.all([getPage("shop"), getSettings()]);
  return <ShopView shop={shop} trust={content.trust} />;
}
