import type { Metadata } from "next";
import { Suspense } from "react";
import { adminCoupons } from "@/lib/server/admin";
import { PageHeader, Skeleton } from "../../_ui/ui";
import CouponsManager from "./CouponsManager";

export const metadata: Metadata = { title: "Coupons" };

export default function CouponsPage() {
  return (
    <>
      <PageHeader
        title="Coupons"
        description="Discount codes for checkout. Turn on “Suggest at checkout” to show a coupon to every customer as an offer they can apply with one tap."
      />
      <Suspense fallback={<Skeleton rows={4} />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  return <CouponsManager coupons={await adminCoupons()} />;
}
