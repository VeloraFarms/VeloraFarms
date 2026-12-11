"use client";

import { useEffect, useId, type ReactNode } from "react";
import { isPageHref } from "@/lib/pages";
import { ICON_KEYS } from "@/lib/settings";
import type { Cta, IconKey } from "@/lib/types";
import ImageUploader from "./ImageUploader";
import { btn, Field, inputCls, textareaCls, Toggle } from "./ui";

/* Building blocks for the page editors (Admin > Pages, Site Settings). */

/**
 * One section of a page, as a card that opens and closes. Opening it, or typing
 * in it, scrolls the live preview to that section.
 */
export function Section({
  id,
  title,
  hint,
  show,
  onShow,
  onFocusSection,
  defaultOpen = false,
  children,
}: {
  id: string;
  title: string;
  hint?: ReactNode;
  /** with onShow: a "Show this section" switch */
  show?: boolean;
  onShow?: (v: boolean) => void;
  onFocusSection?: (id: string) => void;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      open={defaultOpen}
      onToggle={(e) => e.currentTarget.open && onFocusSection?.(id)}
      onFocusCapture={() => onFocusSection?.(id)}
      className="group rounded-xl border border-cream-200 bg-white open:shadow-sm"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block font-semibold text-forest-900">{title}</span>
          {hint && <span className="block text-sm text-ink-muted">{hint}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {show === false && <span className="rounded-full bg-cream-100 px-2 py-0.5 text-xs font-semibold text-ink-muted">Hidden</span>}
          <span aria-hidden="true" className="text-xl leading-none text-forest-700 transition-transform group-open:rotate-45">
            +
          </span>
        </span>
      </summary>
      <div className="flex flex-col gap-4 border-t border-cream-200 px-4 py-4 sm:px-5">
        {onShow && <Toggle checked={!!show} onChange={onShow} label="Show this section" />}
        {children}
      </div>
    </details>
  );
}

export function Text({
  label,
  value,
  onChange,
  max = 200,
  rows,
  hint,
  optional,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  max?: number;
  /** 2 or more: a multi-line box */
  rows?: number;
  hint?: ReactNode;
  optional?: boolean;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint} optional={optional}>
      {rows ? (
        <textarea id={id} value={value} maxLength={max} rows={rows} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={textareaCls} />
      ) : (
        <input id={id} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls} />
      )}
    </Field>
  );
}

/** A single picture. Removing it puts the original picture back. */
export function Picture({
  label,
  value,
  fallback,
  onChange,
  aspect = "aspect-[4/3]",
  hint,
}: {
  label: string;
  value: string;
  fallback: string;
  onChange: (v: string) => void;
  aspect?: string;
  hint?: string;
}) {
  return (
    <ImageUploader
      value={value ? [value] : []}
      onChange={(urls) => onChange(urls[0] ?? fallback)}
      folder="pages"
      max={1}
      label={label}
      aspect={aspect}
      hint={hint ?? (value === fallback ? "This is the original photo. Upload one to replace it." : "Remove it to go back to the original photo.")}
    />
  );
}

/** A button: its words and where it goes. Empty words hide the button. */
export function CtaInput({ label, value, onChange }: { label: string; value: Cta; onChange: (v: Cta) => void }) {
  const id = useId();
  const bad = !!value.href && !isPageHref(value.href);
  return (
    <fieldset className="grid gap-3 rounded-lg border border-cream-200 bg-cream-50 p-3 sm:grid-cols-2">
      <legend className="px-1 text-sm font-semibold text-forest-900">{label}</legend>
      <Field label="Button text" htmlFor={`${id}-l`} hint="Leave empty to hide the button.">
        <input id={`${id}-l`} value={value.label} maxLength={40} onChange={(e) => onChange({ ...value, label: e.target.value })} className={inputCls} />
      </Field>
      <Field label="Goes to" htmlFor={`${id}-h`} error={bad ? "Start with / for a page here, # for a section, or https://" : undefined} hint={bad ? undefined : "e.g. /shop, /about or #our-farm"}>
        <input id={`${id}-h`} value={value.href} maxLength={300} aria-invalid={bad} onChange={(e) => onChange({ ...value, href: e.target.value.trim() })} className={inputCls} />
      </Field>
    </fieldset>
  );
}

export function IconPick({ value, onChange, label = "Icon" }: { value: IconKey; onChange: (v: IconKey) => void; label?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-forest-900">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as IconKey)} className={inputCls}>
        {ICON_KEYS.map((k) => (
          <option key={k.key} value={k.key}>
            {k.label}
          </option>
        ))}
      </select>
    </div>
  );
}

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
};

/** An editable list: each row can move up or down or be removed. */
export function ListEditor<T>({
  items,
  onChange,
  max,
  make,
  addLabel,
  render,
  className = "flex flex-col gap-2",
}: {
  items: T[];
  onChange: (items: T[]) => void;
  max: number;
  make: () => T;
  addLabel: string;
  render: (item: T, set: (v: T) => void, i: number) => ReactNode;
  className?: string;
}) {
  const small = "inline-flex min-h-11 items-center px-2 text-sm font-semibold text-forest-700 hover:underline disabled:opacity-40";
  return (
    <div>
      <ul className={className}>
        {items.map((item, i) => (
          <li key={i} className="rounded-lg border border-cream-200 bg-cream-50 p-3">
            {render(item, (v) => onChange(items.map((x, j) => (j === i ? v : x))), i)}
            <div className="mt-1 flex flex-wrap justify-end">
              <button type="button" disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))} className={small}>
                Move up
              </button>
              <button type="button" disabled={i === items.length - 1} onClick={() => onChange(move(items, i, i + 1))} className={small}>
                Move down
              </button>
              <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className={`${small} text-red-700`}>
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      {items.length < max && (
        <button type="button" onClick={() => onChange([...items, make()])} className={`${btn.secondary} mt-2`}>
          {addLabel}
        </button>
      )}
    </div>
  );
}

/** Icon + title + text rows (steps, points, facts, values). */
export function IconItems({
  items,
  onChange,
  max,
  addLabel,
  textRows = 2,
}: {
  items: { icon: IconKey; title: string; text: string }[];
  onChange: (v: { icon: IconKey; title: string; text: string }[]) => void;
  max: number;
  addLabel: string;
  textRows?: number;
}) {
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      max={max}
      addLabel={addLabel}
      make={() => ({ icon: "leaf" as const, title: "", text: "" })}
      render={(it, set) => (
        <div className="grid gap-2 sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)]">
          <IconPick value={it.icon} onChange={(icon) => set({ ...it, icon })} />
          <Text label="Title" value={it.title} max={80} onChange={(title) => set({ ...it, title })} />
          <div className="sm:col-span-2">
            <Text label="Text" value={it.text} max={300} rows={textRows} onChange={(text) => set({ ...it, text })} />
          </div>
        </div>
      )}
    />
  );
}

/** Save / undo bar that stays at the bottom of the editor while there are changes. */
export function SaveBar({ dirty, pending, onSave, onReset, label = "Save Changes" }: { dirty: boolean; pending: boolean; onSave: () => void; onReset: () => void; label?: string }) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <div className="sticky bottom-0 z-20 -mx-1 mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cream-200 bg-white/95 p-3 shadow-[0_-4px_16px_rgba(15,42,23,0.08)] backdrop-blur">
      <p className="text-sm font-medium text-ink-muted" aria-live="polite">
        {dirty ? "You have unsaved changes. The preview shows them already." : "All changes saved."}
      </p>
      <div className="flex gap-2">
        <button type="button" disabled={!dirty || pending} onClick={onReset} className={btn.secondary}>
          Undo Changes
        </button>
        <button type="button" disabled={!dirty || pending} onClick={onSave} className={btn.primary}>
          {pending ? "Saving..." : label}
        </button>
      </div>
    </div>
  );
}
