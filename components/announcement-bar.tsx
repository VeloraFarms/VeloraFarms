"use client";

import { useEffect, useState } from "react";
import type { ContentSettings } from "@/lib/types";
import { ICONS } from "./icon-map";

const INTERVAL = 3500;

/** Messages come from Admin > Site Settings, in the order set there (phones see them one at a time). */
export function AnnouncementBar({ items }: { items: ContentSettings["announcements"] }) {
  const MESSAGES = items.map((m) => ({ icon: ICONS[m.icon], label: m.text }));
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || MESSAGES.length < 2) return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const id = window.setInterval(() => {
      if (mq.matches || document.hidden) return; // row layout, or tab not visible
      setIndex((i) => (i + 1) % MESSAGES.length);
    }, INTERVAL);
    return () => window.clearInterval(id);
  }, [paused, MESSAGES.length]);

  if (MESSAGES.length === 0) return null;
  const prev = (index - 1 + MESSAGES.length) % MESSAGES.length;
  const text = "text-[clamp(0.8rem,0.75rem+0.15vw,0.95rem)] font-medium 3xl:font-semibold";

  return (
    <div className="w-full bg-forest-900 text-cream-50">
      <h2 className="sr-only">Store highlights</h2>
      <ul className="sr-only">
        {MESSAGES.map((m) => (
          <li key={m.label}>{m.label}</li>
        ))}
      </ul>

      {/* phones + tablets: one message at a time, sliding up */}
      <div
        aria-hidden="true"
        onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        className={`container-main relative h-9 overflow-hidden lg:hidden ${text}`}
      >
        {MESSAGES.map(({ icon: I, label }, i) => {
          const state = i === index ? "active" : i === prev ? "prev" : "next";
          return (
            <span
              key={label}
              className={`ann-item absolute inset-0 flex items-center justify-center gap-2 whitespace-nowrap ${
                state === "active"
                  ? "translate-y-0 opacity-100"
                  : state === "prev"
                    ? "-translate-y-full opacity-0"
                    : "ann-idle translate-y-full opacity-0"
              }`}
            >
              <I className="h-4 w-4 shrink-0 text-gold-300" />
              {label}
            </span>
          );
        })}
      </div>

      {/* laptop+: all messages in one centred row */}
      <div aria-hidden="true" className={`container-main hidden items-center justify-center gap-x-10 py-2 lg:flex ${text}`}>
        {MESSAGES.map(({ icon: I, label }) => {
          return (
            <span key={label} className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap">
              <I className="h-4 w-4 text-gold-300" />
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
