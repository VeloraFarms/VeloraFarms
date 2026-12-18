"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { btnGold } from "@/components/ui";
import type { ChooserItem } from "@/lib/types";

/** A chooser card, with what the shop knows about it: its sizes and lowest price per litre. */
export type ChooserCard = ChooserItem & { sizes: string[]; from: string };

const FACTS = [
  ["colour", "Colour"],
  ["texture", "Texture"],
  ["taste", "Taste"],
  ["bestFor", "Best for"],
] as const;

/**
 * "Which ghee is for you": side by side from laptop up; on phones and tablets
 * one ghee at a time, picked with tabs.
 */
export function GheeChooser({ items }: { items: ChooserCard[] }) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();

  const onKey = (e: KeyboardEvent) => {
    const n = items.length;
    const next =
      e.key === "ArrowRight" ? (active + 1) % n : e.key === "ArrowLeft" ? (active - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="mt-[clamp(2rem,4vw,3.5rem)]">
      {/* phones and tablets: tabs */}
      <div role="tablist" aria-label="Choose a ghee" onKeyDown={onKey} className="mx-auto mb-5 flex max-w-xl rounded-full border border-cream-200 bg-cream-100 p-1 lg:hidden">
        {items.map((it, i) => (
          <button
            key={i}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={i === active}
            aria-controls={`${id}-card-${i}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            className={`min-h-11 flex-1 rounded-full px-2 text-[clamp(0.875rem,0.84rem+0.2vw,1rem)] font-semibold transition-colors ${
              i === active ? "bg-forest-800 text-cream-50 shadow" : "text-forest-900 hover:bg-cream-200"
            }`}
          >
            {it.short || it.title}
          </button>
        ))}
      </div>

      <div className="grid gap-[clamp(1rem,2vw,2rem)] lg:grid-cols-3">
        {items.map((it, i) => (
          <article
            key={i}
            id={`${id}-card-${i}`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${i}`}
            className={`relative h-full flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow lg:flex [@media(hover:hover)]:hover:shadow-xl ${
              it.badge ? "border-gold-400 ring-1 ring-gold-400" : "border-cream-200"
            } ${i === active ? "flex" : "hidden"}`}
          >
            {it.badge && (
              <span className="absolute right-3 top-3 z-10 rounded-full bg-gold-400 px-3 py-1 text-xs font-bold uppercase tracking-wider text-forest-950">
                {it.badge}
              </span>
            )}
            <div className="relative aspect-square w-full bg-cream-100">
              <Image
                src={it.image || "/images/jar-cream-bg.png"}
                alt={it.imageAlt}
                fill
                sizes="(max-width: 1024px) 92vw, 30vw"
                className="object-cover object-center"
              />
            </div>
            <div className="flex flex-1 flex-col p-[clamp(1rem,2vw,1.75rem)]">
              <h3 className="font-serif text-(length:--text-fluid-h3) font-bold leading-snug text-forest-900">{it.title}</h3>
              {it.tagline && <p className="mt-1 font-serif text-[clamp(1rem,0.95rem+0.25vw,1.2rem)] italic text-forest-700">{it.tagline}</p>}
              <dl className="mt-4 flex flex-col divide-y divide-cream-200 border-y border-cream-200">
                {FACTS.filter(([k]) => it[k]).map(([k, label]) => (
                  <div key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2.5">
                    <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted sm:text-sm sm:normal-case sm:tracking-normal">{label}</dt>
                    <dd className="text-[clamp(0.95rem,0.9rem+0.2vw,1.1rem)] font-medium leading-snug text-ink">{it[k]}</dd>
                  </div>
                ))}
              </dl>
              {(it.sizes.length > 0 || it.from) && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {it.sizes.map((s) => (
                    <span key={s} className="rounded-full border border-cream-200 bg-cream-50 px-3 py-1 text-sm font-semibold text-forest-900">
                      {s}
                    </span>
                  ))}
                  {it.from && <span className="ml-auto text-sm font-semibold text-forest-800">from {it.from}</span>}
                </div>
              )}
              {it.buttonLabel && it.href && (
                <div className="mt-auto pt-5">
                  <Link href={it.href} className={`${btnGold} w-full justify-center`}>
                    {it.buttonLabel}
                  </Link>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
