import Link from "next/link";
import { StarIcon } from "./icons";
import { btnForest } from "./ui";

// TODO: reviews need customer accounts + a database. Until then this shows the honest
// empty state (no made-up reviews or ratings) and a "Login to Write a Review" entry point.
export function ProductReviews({ productName }: { productName: string }) {
  const reviews: { stars: number }[] = []; // replace with real, verified reviews
  const count = reviews.length;
  const avg = count ? reviews.reduce((a, r) => a + r.stars, 0) / count : 0;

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
              <div className="flex gap-0.5" aria-label={`${avg.toFixed(1)} out of 5 stars`} role="img">
                {[1, 2, 3, 4, 5].map((n) => (
                  <StarIcon key={n} className={`h-6 w-6 ${n <= Math.round(avg) ? "text-gold-500" : "text-cream-200"}`} />
                ))}
              </div>
              <p className="mt-1 text-ink-muted">
                {count ? `Based on ${count} ${count === 1 ? "review" : "reviews"}` : "No reviews yet"}
              </p>
            </div>
          </div>

          <ul className="mt-6 flex max-w-md flex-col gap-2" aria-label="Rating breakdown">
            {[5, 4, 3, 2, 1].map((star) => {
              const n = reviews.filter((r) => r.stars === star).length;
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

        <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-forest-800/25 bg-cream-100/60 px-6 py-12 text-center sm:px-10">
          <div className="flex gap-1" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => (
              <StarIcon key={n} className="h-8 w-8 text-gold-400" />
            ))}
          </div>
          <h3 className="mt-5 max-w-[26ch] text-balance font-serif text-(length:--text-fluid-h3) font-bold leading-snug text-forest-900">
            Be the first to review {productName}
          </h3>
          <p className="mt-2 max-w-[44ch] text-(length:--text-fluid-base) leading-relaxed text-ink-muted">
            Bought our ghee? Tell other families about its taste, aroma and quality.
          </p>
          <Link href="/login" className={`${btnForest} mt-6`}>
            Login to Write a Review
          </Link>
        </div>
      </div>
    </section>
  );
}
