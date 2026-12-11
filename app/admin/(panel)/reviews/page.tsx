import type { Metadata } from "next";
import { Suspense } from "react";
import { adminReviews } from "@/lib/server/admin";
import { FilterTabs, PageHeader, Skeleton } from "../../_ui/ui";
import ReviewsManager from "./ReviewsManager";

export const metadata: Metadata = { title: "Reviews" };

export default function ReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  return (
    <>
      <PageHeader
        title="Reviews"
        description="Customers' reviews wait here until you approve them. Approved reviews marked “On home page” replace the sample testimonials on the home page."
      />
      <Suspense fallback={<Skeleton rows={4} />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: Pick<PageProps<"/admin/reviews">, "searchParams">) {
  const sp = await searchParams;
  const status = (Array.isArray(sp.status) ? sp.status[0] : sp.status) || "pending";
  const reviews = await adminReviews(status);
  return (
    <>
      <FilterTabs
        label="Review status"
        items={[
          { key: "pending", label: "To check" },
          { key: "approved", label: "Approved" },
          { key: "rejected", label: "Rejected" },
          { key: "all", label: "All" },
        ].map((t) => ({ href: `/admin/reviews?status=${t.key}`, label: t.label, active: status === t.key }))}
      />
      <ReviewsManager reviews={reviews} />
    </>
  );
}
