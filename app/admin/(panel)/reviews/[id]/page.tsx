import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { adminReview } from "@/lib/server/admin";
import { Badge, Card, CardTitle, formatDate, PageHeader, Skeleton } from "../../../_ui/ui";
import Stars from "../Stars";
import ReviewActions from "./ReviewActions";

export const metadata: Metadata = { title: "Review" };

const TONE = { pending: "amber", approved: "green", rejected: "red" } as const;
const LABEL = { pending: "To check", approved: "Approved", rejected: "Rejected" } as const;

export default function ReviewPage({ params }: PageProps<"/admin/reviews/[id]">) {
  return (
    <Suspense fallback={<Skeleton rows={5} />}>
      <ReviewView params={params} />
    </Suspense>
  );
}

async function ReviewView({ params }: Pick<PageProps<"/admin/reviews/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await adminReview(id);
  if (!r) notFound();

  return (
    <>
      <div className="mb-3">
        <Link href="/admin/reviews" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-700 hover:underline">
          All reviews
        </Link>
      </div>
      <PageHeader
        title={r.productName}
        description={`Review by ${r.name} · ${formatDate(r.createdAt, true)}`}
        actions={
          <span className="flex flex-wrap gap-1.5">
            <Badge tone={TONE[r.status]}>{LABEL[r.status]}</Badge>
            {r.isFeatured && <Badge tone="dark">On home page</Badge>}
          </span>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-8">
        <Card className="p-4 sm:p-5 lg:p-6">
          <CardTitle>Review</CardTitle>
          <Stars rating={r.rating} className="text-xl" />
          {r.title && <p className="mt-2 text-lg font-semibold text-forest-900">{r.title}</p>}
          <p className="mt-2 max-w-[65ch] whitespace-pre-line text-[1.05rem] leading-relaxed text-ink">{r.body}</p>
          <div className="mt-6 border-t border-cream-200 pt-4">
            <ReviewActions id={r.id} status={r.status} isFeatured={r.isFeatured} />
          </div>
        </Card>

        <Card className="p-4 sm:p-5">
          <CardTitle>Details</CardTitle>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
            <dt className="text-ink-muted">Product</dt>
            <dd>
              {r.productSlug ? (
                <a href={`/products/${r.productSlug}`} target="_blank" rel="noopener noreferrer" className="text-forest-700 underline">
                  {r.productName}
                </a>
              ) : (
                r.productName
              )}
            </dd>
            <dt className="text-ink-muted">Name</dt>
            <dd className="font-semibold text-forest-900">{r.name}</dd>
            <dt className="text-ink-muted">Email</dt>
            <dd className="break-all">
              {r.email ? (
                <a href={`mailto:${r.email}`} className="text-forest-700 underline">
                  {r.email}
                </a>
              ) : (
                "-"
              )}
            </dd>
            <dt className="text-ink-muted">Rating</dt>
            <dd>{r.rating} out of 5</dd>
          </dl>
        </Card>
      </div>
    </>
  );
}
