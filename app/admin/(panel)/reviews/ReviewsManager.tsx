"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { AdminReview } from "@/lib/server/admin";
import { deleteReview, setReviewFeatured, setReviewStatus } from "../../_actions/content";
import { useRunAction } from "../../_ui/Toast";
import { Badge, btn, EmptyState, formatDate, Toggle } from "../../_ui/ui";

const TONE = { pending: "amber", approved: "green", rejected: "red" } as const;

export default function ReviewsManager({ reviews }: { reviews: AdminReview[] }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) =>
    start(async () => {
      if (await run(fn, msg)) router.refresh();
    });

  if (reviews.length === 0) return <EmptyState title="No reviews here" />;
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {reviews.map((r) => (
        <li key={r.id} className="flex flex-col rounded-xl border border-cream-200 bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <span className="min-w-0">
              <span className="block font-semibold text-forest-900">{r.productName}</span>
              <span className="block text-sm text-ink-muted">
                {r.name}
                {r.email && ` · ${r.email}`} · {formatDate(r.createdAt)}
              </span>
            </span>
            <Badge tone={TONE[r.status]}>{r.status === "pending" ? "To check" : r.status === "approved" ? "Approved" : "Rejected"}</Badge>
          </div>
          <p className="mt-2 text-gold-600" aria-label={`${r.rating} out of 5 stars`}>
            {"★".repeat(r.rating)}
            <span className="text-cream-200">{"★".repeat(5 - r.rating)}</span>
          </p>
          {r.title && <p className="mt-1 font-semibold">{r.title}</p>}
          <p className="mt-1 max-w-[65ch] whitespace-pre-line leading-relaxed">{r.body}</p>
          {r.status === "approved" && (
            <div className="mt-2">
              <Toggle checked={r.isFeatured} disabled={pending} onChange={(v) => act(() => setReviewFeatured(r.id, v), v ? "Shown on the home page" : "Removed from the home page")} label="On home page" />
            </div>
          )}
          <div className="mt-auto flex flex-wrap gap-2 pt-3">
            {r.status !== "approved" && (
              <button type="button" disabled={pending} onClick={() => act(() => setReviewStatus(r.id, "approved"), "Review approved")} className={btn.primary}>
                Approve
              </button>
            )}
            {r.status !== "rejected" && (
              <button type="button" disabled={pending} onClick={() => act(() => setReviewStatus(r.id, "rejected"), "Review rejected")} className={btn.secondary}>
                Reject
              </button>
            )}
            <button
              type="button"
              disabled={pending}
              onClick={() => confirm("Delete this review for good?") && act(() => deleteReview(r.id), "Review deleted")}
              className={btn.danger}
            >
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
