"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Horizontal product row: 2 cards on mobile, 3 on tablet, 4 from laptop up
 * (same columns as PRODUCT_GRID). Native scroll-snap, so swipe works; dots
 * below jump a page. No autoplay and no arrow buttons.
 */
export function ProductSlider({ label, children }: { label: string; children: ReactNode }) {
  const items = Children.toArray(children);
  const trackRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [pages, setPages] = useState(1);

  const metrics = useCallback(() => {
    const track = trackRef.current;
    const first = track?.firstElementChild as HTMLElement | null;
    if (!track || !first) return null;
    const step = first.offsetWidth;
    const perView = Math.max(1, Math.round(track.clientWidth / step));
    // one dot per screenful; the last one shows the final cards
    const pageCount = Math.max(1, Math.ceil(items.length / perView));
    return { track, step, perView, pageCount };
  }, [items.length]);

  const goTo = useCallback(
    (i: number) => {
      const m = metrics();
      if (!m) return;
      const target = Math.max(0, Math.min(m.pageCount - 1, i));
      setActive(target);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      m.track.scrollTo({ left: target * m.perView * m.step, behavior: reduce ? "auto" : "smooth" });
    },
    [metrics],
  );

  // keep the active dot and page count in step with scrolling and resizes
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const sync = () => {
      const m = metrics();
      if (!m) return;
      setPages(m.pageCount);
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      setActive(atEnd ? m.pageCount - 1 : Math.min(m.pageCount - 1, Math.round(track.scrollLeft / (m.perView * m.step))));
    };
    sync();
    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      track.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [metrics]);

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <ul
        ref={trackRef}
        className="no-scrollbar -mx-1.5 flex snap-x snap-mandatory overflow-x-auto pb-2 sm:-mx-2 lg:-mx-[clamp(0.5rem,0.75vw,1rem)]"
      >
        {items.map((child, i) => (
          <li
            key={i}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${items.length}`}
            className="flex min-w-0 shrink-0 basis-1/2 snap-start px-1.5 sm:basis-1/3 sm:px-2 lg:basis-1/4 lg:px-[clamp(0.5rem,0.75vw,1rem)]"
          >
            <div className="w-full">{child}</div>
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <div className="mt-3 flex justify-center">
          {Array.from({ length: pages }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show products, page ${i + 1} of ${pages}`}
              aria-current={i === active ? "true" : undefined}
              className="group inline-flex h-11 w-7 items-center justify-center"
            >
              <span
                className={`block h-2.5 rounded-full transition-all duration-300 motion-reduce:transition-none ${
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
