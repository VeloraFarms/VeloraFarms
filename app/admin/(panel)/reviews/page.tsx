import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { adminReviews } from "@/lib/server/admin";
import { RowLink } from "../../_ui/RowLink";
import { Badge, EmptyState, FilterTabs, formatDate, PageHeader, Skeleton } from "../../_ui/ui";
import Stars from "./Stars";

export const metadata: Metadata = { title: "Reviews" };

export default function ReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  return (
    <>
      <PageHeader
        title="Reviews"
        description="Customers' reviews wait here until you approve them. Open one to read it and approve or reject it. Approved reviews marked “On home page” replace the sample testimonials on the home page."
      />
      <Suspense fallback={<Skeleton rows={4} />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const TONE = { pending: "amber", approved: "green", rejected: "red" } as const;
const LABEL = { pending: "To check", approved: "Approved", rejected: "Rejected" } as const;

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

      {reviews.length === 0 ? (
        <EmptyState title={status === "pending" ? "No reviews to check" : "No reviews here"}>
          {status === "pending" ? "New reviews from customers show up here." : undefined}
        </EmptyState>
      ) : (
        <>
          {/* phones: one card per review */}
          <ul className="flex flex-col gap-3 md:hidden">
            {reviews.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/reviews/${r.id}`} className="block rounded-xl border border-cream-200 bg-white p-4 hover:border-forest-700">
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-forest-900">{r.productName}</span>
                      <span className="block text-sm text-ink-muted">
                        {r.name} · {formatDate(r.createdAt)}
                      </span>
                    </span>
                    <Badge tone={TONE[r.status]}>{LABEL[r.status]}</Badge>
                  </div>
                  <Stars rating={r.rating} className="mt-1 block" />
                </Link>
              </li>
            ))}
          </ul>

          {/* tablet and up: table, the whole row opens the review */}
          <div className="hidden overflow-x-auto rounded-xl border border-cream-200 bg-white md:block">
            <table className="w-full text-left">
              <thead className="border-b border-cream-200 bg-cream-50 text-sm text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Product</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Rating</th>
                  <th className="hidden px-4 py-3 font-semibold lg:table-cell">Received</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {reviews.map((r) => (
                  <RowLink key={r.id} href={`/admin/reviews/${r.id}`} className="transition-colors hover:bg-cream-100/70">
                    <td className="px-4 py-3">
                      <Link href={`/admin/reviews/${r.id}`} className="font-semibold text-forest-800 underline-offset-2 hover:underline">
                        {r.productName}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-medium">{r.name}</span>
                      {r.email && <span className="block text-sm text-ink-muted">{r.email}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Stars rating={r.rating} />
                    </td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-sm text-ink-muted lg:table-cell">{formatDate(r.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap gap-1.5">
                        <Badge tone={TONE[r.status]}>{LABEL[r.status]}</Badge>
                        {r.isFeatured && <Badge tone="dark">On home page</Badge>}
                      </span>
                    </td>
                  </RowLink>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
