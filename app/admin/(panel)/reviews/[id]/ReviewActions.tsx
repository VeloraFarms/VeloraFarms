"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteReview, setReviewFeatured, setReviewStatus } from "../../../_actions/content";
import { useRunAction } from "../../../_ui/Toast";
import { btn, Toggle } from "../../../_ui/ui";

/** Approve / Reject / Delete, and "On home page" once approved, for one review. */
export default function ReviewActions({ id, status, isFeatured }: { id: string; status: "pending" | "approved" | "rejected"; isFeatured: boolean }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) =>
    start(async () => {
      if (await run(fn, msg)) router.refresh();
    });

  return (
    <div className="flex flex-col gap-3">
      {status === "approved" && (
        <Toggle
          checked={isFeatured}
          disabled={pending}
          onChange={(v) => act(() => setReviewFeatured(id, v), v ? "Shown on the home page" : "Removed from the home page")}
          label="On home page"
          description="Shown with the testimonials on the home page."
        />
      )}
      <div className="flex flex-wrap gap-2">
        {status !== "approved" && (
          <button type="button" disabled={pending} onClick={() => act(() => setReviewStatus(id, "approved"), "Review approved")} className={btn.primary}>
            Approve
          </button>
        )}
        {status !== "rejected" && (
          <button type="button" disabled={pending} onClick={() => act(() => setReviewStatus(id, "rejected"), "Review rejected")} className={btn.secondary}>
            Reject
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!confirm("Delete this review for good?")) return;
            start(async () => {
              if (await run(() => deleteReview(id), "Review deleted")) router.push("/admin/reviews");
            });
          }}
          className={btn.danger}
        >
          Delete
        </button>
      </div>
    </div>
  );
}
