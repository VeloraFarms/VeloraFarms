"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CheckIcon, SortIcon } from "./icons";

export type SortOption<T extends string> = { value: T; label: string };

/** Brand-styled dropdown (listbox pattern) instead of the OS-native <select> popup. */
export function SortMenu<T extends string>({
  value,
  options,
  onChange,
  label = "Sort by",
}: {
  value: T;
  options: SortOption<T>[];
  onChange: (v: T) => void;
  label?: string;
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
        className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-full border bg-white pl-5 pr-4 text-left text-base shadow-sm outline-none transition-colors focus-visible:border-forest-700 focus-visible:ring-2 focus-visible:ring-forest-700/20 sm:min-w-[15rem] ${
          open ? "border-forest-700 ring-2 ring-forest-700/20" : "border-cream-200 hover:border-forest-700/50"
        }`}
      >
        <span className="min-w-0 truncate">
          <span className="text-ink-muted">Sort: </span>
          <span className="font-semibold text-forest-900">{options[selectedIndex].label}</span>
        </span>
        <SortIcon className="h-5 w-5 shrink-0 text-forest-700" />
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
          className="absolute right-0 top-[calc(100%+0.5rem)] z-30 w-full min-w-[15rem] overflow-hidden rounded-2xl border border-cream-200 bg-white p-1.5 shadow-xl shadow-forest-950/10 outline-none"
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
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 text-base transition-colors ${
                  i === active ? "bg-cream-100" : ""
                } ${selected ? "font-semibold text-forest-900" : "text-ink"}`}
              >
                {o.label}
                {selected && <CheckIcon className="h-5 w-5 shrink-0 text-forest-700" strokeWidth={2.2} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
