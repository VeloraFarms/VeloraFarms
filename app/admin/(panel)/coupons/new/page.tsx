import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "../../../_ui/ui";
import CouponForm from "../CouponForm";

export const metadata: Metadata = { title: "New coupon" };

export default function NewCouponPage() {
  return (
    <>
      <div className="mb-3">
        <Link href="/admin/coupons" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-700 hover:underline">
          All coupons
        </Link>
      </div>
      <PageHeader title="New coupon" description="Customers type the code at checkout to get the discount." />
      <div className="max-w-3xl">
        <CouponForm coupon={null} />
      </div>
    </>
  );
}
