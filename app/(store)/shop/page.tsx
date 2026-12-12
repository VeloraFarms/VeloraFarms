import type { Metadata } from "next";
import { ShopView } from "@/components/views/shop-view";
import { getPage, getSettings } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Shop Ghee",
  description:
    "Shop Buffalo, A2 Cow and A2 Gir Cow Ghee made by the traditional Bilona method. 0.5 L, 1 L and 5 L jars, Cash on Delivery across India.",
};

// Words come from Admin > Pages > Shop; the products from the catalogue.
export default async function ShopPage() {
  const [shop, { content }] = await Promise.all([getPage("shop"), getSettings()]);
  return <ShopView shop={shop} trust={content.trust} />;
}
