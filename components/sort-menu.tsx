"use client";

import { useEffect, useId, useRef, useState, type ComponentType, type KeyboardEvent, type SVGProps } from "react";
import { CheckIcon, SortIcon } from "./icons";

export type SortOption<T extends string> = { value: T; label: string };

/**
 * Brand-styled dropdown (listbox pattern) instead of the OS-native <select> popup.
 * Used for sorting and for the ghee-type filter on the shop.
 */
export function SortMenu<T extends string>({
  value,
  options,
  onChange,
  label = "Sort by",
  prefix = "Sort",
  icon: Icon = SortIcon,
  align = "right",
}: {
  value: T;
  options: SortOption<T>[];
  onChange: (v: T) => void;
  label?: string;
  /** shown before the chosen option on the button, e.g. "Sort" */
  prefix?: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  /** which edge the open list lines up with */
  align?: "left" | "right";
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );

  // close on outside click
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    listRef.current?.focus();
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const openMenu = () => {
    setActive(selectedIndex);
    setOpen(true);
  };
  const choose = (i: number) => {
    onChange(options[i].value);
    setOpen(false);
    btnRef.current?.focus();
  };

  const onButtonKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      openMenu();
    }
  };

  const onListKey = (e: KeyboardEvent) => {
    const last = options.length - 1;
    if (e.key === "ArrowDown") setActive((a) => (a >= last ? 0 : a + 1));
    else if (e.key === "ArrowUp") setActive((a) => (a <= 0 ? last : a - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else if (e.key === "Enter" || e.key === " ") choose(active);
    else if (e.key === "Escape") {
      setOpen(false);
      btnRef.current?.focus();
    } else if (e.key === "Tab") setOpen(false);
    else return;
    if (e.key !== "Tab") e.preventDefault();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={`${label}: ${options[selectedIndex].label}`}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onButtonKey}
        className={`flex min-h-[var(--control-h)] w-full items-center justify-between gap-[clamp(0.5rem,0.4rem+0.4vw,1rem)] rounded-full border bg-white px-[clamp(0.875rem,0.7rem+0.6vw,1.5rem)] text-left text-[length:var(--control-text)] shadow-sm outline-none transition-colors focus-visible:border-forest-700 focus-visible:ring-2 focus-visible:ring-forest-700/20 ${
          open ? "border-forest-700 ring-2 ring-forest-700/20" : "border-cream-200 hover:border-forest-700/50"
        }`}
      >
        <span className="min-w-0 truncate">
          <span className="hidden text-ink-muted sm:inline">{prefix}: </span>
          <span className="font-semibold text-forest-900">{options[selectedIndex].label}</span>
        </span>
        <Icon className="size-[var(--control-icon)] shrink-0 text-forest-700" />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={`${id}-opt-${active}`}
          onKeyDown={onListKey}
          className={`absolute ${align === "left" ? "left-0" : "right-0"} top-[calc(100%+0.5rem)] z-30 max-h-[min(70vh,30rem)] w-full min-w-[min(17rem,calc(100vw-2.5rem))] overflow-y-auto overscroll-contain rounded-[clamp(1rem,0.9rem+0.4vw,1.5rem)] border border-cream-200 bg-white p-[clamp(0.375rem,0.3rem+0.25vw,0.625rem)] shadow-xl shadow-forest-950/10 outline-none`}
        >
          {options.map((o, i) => {
            const selected = o.value === value;
            return (
              <li
                key={o.value}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={selected}
                onPointerEnter={() => setActive(i)}
                onClick={() => choose(i)}
                className={`flex min-h-[clamp(2.75rem,2.5rem+0.6vw,3.5rem)] cursor-pointer items-center justify-between gap-3 rounded-[clamp(0.75rem,0.65rem+0.3vw,1.125rem)] px-[clamp(0.75rem,0.6rem+0.45vw,1.25rem)] py-1.5 text-[length:var(--control-text)] leading-snug transition-colors ${
                  i === active ? "bg-cream-100" : ""
                } ${selected ? "font-semibold text-forest-900" : "text-ink"}`}
              >
                {o.label}
                {selected && <CheckIcon className="size-[var(--control-icon)] shrink-0 text-forest-700" strokeWidth={2.2} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
