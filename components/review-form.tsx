"use client";

import { useState, useTransition, type FormEvent } from "react";
import { submitReview } from "@/app/(store)/products/actions";
import { StarIcon } from "./icons";
import { btnForest, fieldInput, fieldLabel } from "./ui";

export function ReviewForm({ productId, productName, defaultName }: { productId: string; productName: string; defaultName: string }) {
  const [rating, setRating] = useState(0);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  if (done) {
    return (
      <p role="status" className="rounded-2xl border border-cream-200 bg-cream-100 px-5 py-4 text-ink">
        Thank you for your review. It will appear here once we have checked it.
      </p>
    );
  }

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (rating < 1) return setError("Please choose a star rating.");
    setError("");
    start(async () => {
      const res = await submitReview({
        productId,
        rating,
        name: String(fd.get("name") ?? ""),
        title: String(fd.get("title") ?? ""),
        body: String(fd.get("body") ?? ""),
      });
      if (res.ok) setDone(true);
      else setError(res.error);
    });
  };

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">Review {productName}</h3>
      <fieldset className="mt-4">
        <legend className={fieldLabel}>Your rating</legend>
        <div className="mt-1 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-pressed={rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-cream-100 focus-visible:outline-2 focus-visible:outline-gold-500"
            >
              <StarIcon className={`h-8 w-8 ${n <= rating ? "text-gold-500" : "text-cream-200"}`} />
            </button>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rv-name" className={fieldLabel}>
            Name shown with the review
          </label>
          <input id="rv-name" name="name" required minLength={2} maxLength={60} defaultValue={defaultName} className={fieldInput} />
        </div>
        <div>
          <label htmlFor="rv-title" className={fieldLabel}>
            Title <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <input id="rv-title" name="title" maxLength={80} className={fieldInput} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="rv-body" className={fieldLabel}>
            Your review
          </label>
          <textarea id="rv-body" name="body" required minLength={10} maxLength={1500} rows={4} className={`${fieldInput} min-h-28 resize-y`} />
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-[length:var(--field-hint)] font-medium text-red-700">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={`${btnForest} mt-5`}>
        {pending ? "Sending..." : "Submit Review"}
      </button>
    </form>
  );
}
