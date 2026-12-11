import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicReview } from "@/lib/types";
import { StarIcon } from "./icons";
import { btnForest } from "./ui";

function Stars({ value, className = "h-5 w-5" }: { value: number; className?: string }) {
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} className={`${className} ${n <= Math.round(value) ? "text-gold-500" : "text-cream-200"}`} />
      ))}
    </span>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/** Approved reviews for a product, with the rating summary. `children` is the write-a-review box. */
export function ProductReviews({
  productName,
  reviews,
  children,
}: {
  productName: string;
  reviews: PublicReview[];
  children: ReactNode;
}) {
  const count = reviews.length;
  const avg = count ? reviews.reduce((a, r) => a + r.rating, 0) / count : 0;

  return (
    <section aria-labelledby="reviews-title" className="w-full border-t border-cream-200">
      <div className="container-main section-y grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-14 3xl:gap-20">
        <div>
          <p className="text-[clamp(0.75rem,0.7rem+0.2vw,0.95rem)] font-semibold uppercase tracking-[0.25em] text-gold-600">
            Reviews
          </p>
          <h2
            id="reviews-title"
            className="mt-2 font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900"
          >
            Customer Reviews
          </h2>

          <div className="mt-5 flex items-center gap-4">
            <span className="font-serif text-[clamp(2.75rem,2rem+2vw,4rem)] font-bold leading-none text-forest-900">
              {avg.toFixed(1)}
            </span>
            <div>
              <Stars value={avg} className="h-6 w-6" />
              <p className="mt-1 text-ink-muted">
                {count ? `Based on ${count} ${count === 1 ? "review" : "reviews"}` : "No reviews yet"}
              </p>
            </div>
          </div>

          <ul className="mt-6 flex max-w-md flex-col gap-2" aria-label="Rating breakdown">
            {[5, 4, 3, 2, 1].map((star) => {
              const n = reviews.filter((r) => r.rating === star).length;
              const pct = count ? Math.round((n / count) * 100) : 0;
              return (
                <li key={star} className="flex items-center gap-3 text-[0.95rem] text-ink">
                  <span className="flex w-9 shrink-0 items-center gap-1 tabular-nums">
                    {star} <StarIcon className="h-4 w-4 text-gold-500" />
                  </span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-cream-200">
                    <span className="block h-full rounded-full bg-gold-500" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="w-8 shrink-0 text-right tabular-nums text-ink-muted">{n}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex flex-col gap-6">
          {children}

          {count === 0 ? (
            <p className="text-center text-ink-muted">Be the first to review {productName}.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-cream-200 rounded-2xl border border-cream-200 bg-white px-5 sm:px-6">
              {reviews.map((r) => (
                <li key={r.id} className="py-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Stars value={r.rating} />
                    <time dateTime={r.createdAt} className="text-sm text-ink-muted">
                      {dateFmt.format(new Date(r.createdAt))}
                    </time>
                  </div>
                  {r.title && <p className="mt-2 font-semibold text-forest-900">{r.title}</p>}
                  <p className="mt-1 max-w-[65ch] leading-relaxed text-ink">{r.body}</p>
                  <p className="mt-2 text-sm font-medium text-ink-muted">{r.name}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

/** Shown while the login check for the review box loads. */
export function ReviewComposerFallback() {
  return <div aria-busy="true" className="h-40 animate-pulse rounded-2xl bg-cream-100" />;
}

export function ReviewLoginPrompt({ slug }: { slug: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-forest-800/25 bg-cream-100/60 px-6 py-10 text-center sm:px-10">
      <h3 className="max-w-[30ch] text-balance font-serif text-(length:--text-fluid-h3) font-bold leading-snug text-forest-900">
        Bought our ghee? Share your experience
      </h3>
      <p className="mt-2 max-w-[44ch] text-ink-muted">Tell other families about its taste, aroma and quality.</p>
      <Link href={`/login?next=${encodeURIComponent(`/products/${slug}#reviews-title`)}`} className={`${btnForest} mt-6`}>
        Login to Write a Review
      </Link>
    </div>
  );
}
