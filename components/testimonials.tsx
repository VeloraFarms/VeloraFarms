"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { StarIcon } from "./icons";

export type Testimonial = { name: string; place?: string; text: string };

const INTERVAL_MS = 5000;

/**
 * Auto-advancing testimonial slider.
 * 1 card on mobile, 2 on tablet, 3 on laptop+. Native scroll-snap, so swipe works.
 * Pauses on hover / focus / touch, when the tab is hidden, and never auto-plays
 * for users who prefer reduced motion. Dots only (no arrow buttons).
 */
export function TestimonialSlider({ items }: { items: Testimonial[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [pages, setPages] = useState(items.length);
  const [paused, setPaused] = useState(false);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const metrics = useCallback(() => {
    const track = trackRef.current;
    const first = track?.firstElementChild as HTMLElement | null;
    if (!track || !first) return null;
    const step = first.offsetWidth;
    const perView = Math.max(1, Math.round(track.clientWidth / step));
    return { track, step, pageCount: Math.max(1, items.length - perView + 1) };
  }, [items.length]);

  const goTo = useCallback(
    (i: number) => {
      const m = metrics();
      if (!m) return;
      const target = ((i % m.pageCount) + m.pageCount) % m.pageCount;
      // set it now: autoplay must not depend on scroll events arriving (smooth scroll can lag)
      setActive(target);
      m.track.scrollTo({ left: target * m.step, behavior: "smooth" });
    },
    [metrics],
  );

  // keep active dot + page count in sync with scroll position and resizes
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const sync = () => {
      const m = metrics();
      if (!m) return;
      setPages(m.pageCount);
      setActive(Math.min(m.pageCount - 1, Math.round(track.scrollLeft / m.step)));
    };
    sync();
    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      track.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [metrics]);

  // autoplay
  useEffect(() => {
    if (paused || pages <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") goTo(active + 1);
    }, INTERVAL_MS);
    return () => clearInterval(id);
  }, [paused, pages, active, goTo]);

  // after a swipe, wait a bit before auto-playing again
  const pauseBriefly = () => {
    setPaused(true);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => setPaused(false), INTERVAL_MS * 2);
  };
  useEffect(() => () => {
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
  }, []);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Customer testimonials"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={pauseBriefly}
    >
      <ul
        ref={trackRef}
        className="no-scrollbar -mx-2 flex snap-x snap-mandatory overflow-x-auto scroll-smooth pb-2"
      >
        {items.map((t, i) => (
          <li
            key={t.name}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${items.length}`}
            className="flex shrink-0 basis-full snap-start px-2 md:basis-1/2 lg:basis-1/3"
          >
            <figure className="flex w-full flex-col rounded-2xl border border-cream-200 bg-cream-50 p-5 shadow-sm sm:p-6 lg:p-7">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest-800 font-serif text-lg font-bold text-gold-300"
                >
                  {t.name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")}
                </span>
                <div className="min-w-0">
                  <figcaption className="font-semibold leading-snug text-forest-900">
                    {t.name}
                    {t.place && <span className="block text-sm font-normal text-ink-muted">{t.place}</span>}
                  </figcaption>
                  <div className="mt-0.5 flex text-gold-500" role="img" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, s) => (
                      <StarIcon key={s} className="h-4 w-4" />
                    ))}
                  </div>
                </div>
              </div>
              <blockquote className="mt-4 text-[clamp(0.95rem,0.9rem+0.2vw,1.125rem)] leading-relaxed text-ink">
                &ldquo;{t.text}&rdquo;
              </blockquote>
            </figure>
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <div className="mt-4 flex justify-center">
          {Array.from({ length: pages }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show testimonials ${i + 1}`}
              aria-current={i === active ? "true" : undefined}
              className="group inline-flex h-11 w-7 items-center justify-center"
            >
              <span
                className={`block h-2.5 rounded-full transition-all duration-300 ${
                  i === active ? "w-6 bg-forest-800" : "w-2.5 bg-forest-800/25 group-hover:bg-forest-800/50"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
