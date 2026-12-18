"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { JourneyStep } from "@/lib/types";

const FALLBACK = "/images/bilona-churning.png";
const num = (i: number) => String(i + 1).padStart(2, "0");

/**
 * "Milk to ghee" story. Phones and tablets: a swipeable row of step cards.
 * Laptop up: the photo stays put on the left and changes as each step scrolls
 * past the middle of the screen on the right.
 */
export function JourneyStory({ steps }: { steps: JourneyStep[] }) {
  return (
    <div className="mt-[clamp(2rem,4vw,3.5rem)]">
      <StepCards steps={steps} />
      <StickyStory steps={steps} />
    </div>
  );
}

/** Below laptop: one card per step, swiped sideways, with dots to jump. */
function StepCards({ steps }: { steps: JourneyStep[] }) {
  const track = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);

  const onScroll = () => {
    const t = track.current;
    const first = t?.firstElementChild as HTMLElement | null;
    if (!t || !first) return;
    const step = first.offsetWidth + parseFloat(getComputedStyle(t).columnGap || "0");
    setActive(Math.min(steps.length - 1, Math.round(t.scrollLeft / step)));
  };

  const goTo = (i: number) => {
    const el = track.current?.children[i] as HTMLElement | undefined;
    if (!el || !track.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.current.scrollTo({ left: el.offsetLeft - track.current.offsetLeft, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className="lg:hidden">
      <ol
        ref={track}
        onScroll={onScroll}
        aria-label="Steps from milk to ghee"
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden"
      >
        {steps.map((s, i) => (
          <li
            key={i}
            className="flex w-full shrink-0 snap-start flex-col overflow-hidden rounded-2xl bg-forest-800 ring-1 ring-gold-400/20 sm:w-[calc(50%-0.5rem)]"
          >
            <div className="relative aspect-[4/3] w-full">
              <Image src={s.image || FALLBACK} alt={s.imageAlt} fill sizes="(max-width: 640px) 92vw, 46vw" className="object-cover object-center" />
              <span className="absolute left-3 top-3 rounded-full bg-gold-400 px-3 py-1 text-xs font-bold tracking-wider text-forest-950">
                Step {num(i)}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-[clamp(1rem,4vw,1.5rem)]">
              <h3 className="text-balance font-serif text-(length:--text-fluid-h3) font-bold leading-snug text-gold-300">{s.title}</h3>
              {s.text && <p className="mt-2 text-(length:--text-fluid-base) leading-relaxed text-cream-100">{s.text}</p>}
            </div>
          </li>
        ))}
      </ol>
      {steps.length > 1 && (
        <div className="mt-3 flex justify-center">
          {steps.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Go to step ${i + 1}`}
              aria-current={i === active ? "step" : undefined}
              className="inline-flex h-11 w-7 items-center justify-center"
            >
              <span className={`block h-2 rounded-full transition-all motion-reduce:transition-none ${i === active ? "w-6 bg-gold-400" : "w-2 bg-cream-50/35"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Laptop up: sticky photo on the left, steps on the right. */
function StickyStory({ steps }: { steps: JourneyStep[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const els = refs.current.filter((el): el is HTMLLIElement => !!el);
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    // a step is "current" while it crosses the middle band of the screen
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [steps.length]);

  const progress = steps.length > 1 ? active / (steps.length - 1) : 1;

  return (
    <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-[clamp(2.5rem,5vw,6rem)]">
      <div aria-hidden="true">
        <div className="sticky top-[clamp(96px,12vh,150px)]">
          <div className="relative aspect-[4/5] max-h-[70vh] w-full overflow-hidden rounded-3xl shadow-2xl shadow-black/40 ring-1 ring-gold-400/25">
            {steps.map((s, i) => (
              <Image
                key={i}
                src={s.image || FALLBACK}
                alt=""
                fill
                sizes="(max-width: 1920px) 45vw, 860px"
                className={`object-cover object-center transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${
                  i === active ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"
                }`}
              />
            ))}
            <span className="absolute left-5 top-5 rounded-full bg-gold-400 px-4 py-1.5 text-sm font-bold tracking-wider text-forest-950">
              Step {num(active)} / {num(steps.length - 1)}
            </span>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest-950/80 to-transparent p-6 pt-16">
              <div className="h-1 w-full overflow-hidden rounded-full bg-cream-50/25">
                <div
                  className="h-full origin-left rounded-full bg-gold-400 transition-transform duration-500 motion-reduce:transition-none"
                  style={{ transform: `scaleX(${Math.max(0.04, progress)})` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <ol className="relative">
        {/* the gold thread joining the steps */}
        <span aria-hidden="true" className="absolute bottom-[20vh] left-7 top-[20vh] w-px bg-gold-400/30" />
        {steps.map((s, i) => {
          const on = i === active;
          return (
            <li
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              data-step={i}
              className="relative flex min-h-[46vh] items-center gap-6 first:min-h-[40vh] last:min-h-[50vh]"
            >
              <span
                aria-hidden="true"
                className={`relative inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full font-serif text-xl font-bold transition-colors duration-500 motion-reduce:transition-none ${
                  on ? "bg-gold-400 text-forest-950 shadow-lg shadow-gold-400/30" : "bg-forest-800 text-gold-300 ring-1 ring-gold-400/40"
                }`}
              >
                {i + 1}
              </span>
              <div
                className={`flex-1 rounded-2xl border p-[clamp(1.25rem,2vw,2rem)] transition-[opacity,background-color,border-color] duration-500 motion-reduce:transition-none ${
                  on ? "border-gold-400/40 bg-forest-800 opacity-100" : "border-transparent opacity-50"
                }`}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">Step {num(i)}</p>
                <h3 className="mt-1 text-balance font-serif text-[clamp(1.5rem,1.1rem+1vw,2.4rem)] font-bold leading-snug text-cream-50">{s.title}</h3>
                {s.text && <p className="mt-2 max-w-[48ch] text-(length:--text-fluid-base) leading-relaxed text-cream-100">{s.text}</p>}
                {s.imageAlt && <span className="sr-only">Photo: {s.imageAlt}</span>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
