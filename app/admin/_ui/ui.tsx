import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

// Small building blocks for the admin pages. Same palette and fonts as the
// storefront (globals.css), tuned for a work tool.

export const inputCls =
  "block min-h-11 w-full min-w-0 rounded-lg border border-cream-200 bg-white px-3 text-base text-ink outline-none placeholder:text-ink-muted/70 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20 aria-[invalid=true]:border-red-600 disabled:bg-cream-100";

export const textareaCls = `${inputCls} min-h-24 py-2 leading-relaxed`;

const btnBase =
  "inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-[0.95rem] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 disabled:pointer-events-none disabled:opacity-50";

export const btn = {
  primary: `${btnBase} bg-forest-800 text-cream-50 hover:bg-forest-700`,
  gold: `${btnBase} bg-gold-400 text-forest-950 hover:bg-gold-300`,
  secondary: `${btnBase} border border-cream-200 bg-white text-ink hover:border-forest-700 hover:text-forest-800`,
  danger: `${btnBase} border border-red-200 bg-white text-red-700 hover:bg-red-50`,
  ghost: `${btnBase} text-ink hover:bg-cream-100`,
};

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 lg:mb-7">
      <div className="min-w-0">
        <h1 className="font-serif text-[clamp(1.5rem,1.2rem+1vw,2.25rem)] font-bold leading-tight text-forest-900">{title}</h1>
        {description && <p className="mt-1 max-w-[65ch] text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ className = "", children, ...rest }: ComponentProps<"div">) {
  return (
    <div className={`rounded-xl border border-cream-200 bg-white ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function CardTitle({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-semibold text-forest-900">{children}</h2>
      {hint && <p className="mt-0.5 text-sm text-ink-muted">{hint}</p>}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  children,
  className = "",
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-semibold text-forest-900">
        {label} {optional && <span className="font-normal text-ink-muted">(optional)</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-sm text-ink-muted">{hint}</p>}
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  );
}

/** On/off switch. A real checkbox underneath, so it works with the keyboard. */
export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label className={`flex min-h-11 cursor-pointer items-center gap-3 ${disabled ? "opacity-50" : ""}`}>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative h-6 w-11 shrink-0 rounded-full bg-cream-200 transition-colors peer-checked:bg-forest-700 peer-focus-visible:ring-2 peer-focus-visible:ring-gold-500 peer-focus-visible:ring-offset-2 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
      />
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-forest-900">{label}</span>
        {description && <span className="block text-sm text-ink-muted">{description}</span>}
      </span>
    </label>
  );
}

const badgeTones = {
  green: "bg-forest-800/10 text-forest-800",
  amber: "bg-gold-300/40 text-[#6b4a00]",
  blue: "bg-[#dde8f5] text-[#1f4b80]",
  red: "bg-red-50 text-red-800",
  grey: "bg-cream-100 text-ink-muted",
  dark: "bg-forest-800 text-cream-50",
};

export type BadgeTone = keyof typeof badgeTones;

export function Badge({ tone = "grey", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${badgeTones[tone]}`}>
      {children}
    </span>
  );
}

export const orderStatusTone: Record<string, BadgeTone> = {
  Confirmed: "amber",
  Processing: "blue",
  Shipped: "green",
  Delivered: "dark",
  Cancelled: "red",
};

export function StockBadge({ stock, lowAt }: { stock: number; lowAt: number }) {
  if (stock <= 0) return <Badge tone="red">Out of stock</Badge>;
  if (stock <= lowAt) return <Badge tone="amber">Low: {stock}</Badge>;
  return <Badge tone="green">{stock} in stock</Badge>;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-cream-200 bg-white px-6 py-12 text-center">
      <p className="mx-auto font-semibold text-forest-900">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-ink-muted">{children}</div>}
    </div>
  );
}

export function FilterTabs({ items, label }: { items: { href: string; label: string; count?: number; active: boolean }[]; label: string }) {
  return (
    <nav aria-label={label} className="no-scrollbar -mx-1 mb-4 flex gap-1 overflow-x-auto px-1 pb-1">
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={t.active ? "page" : undefined}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-cream-200 bg-white px-4 text-sm font-semibold text-ink-muted hover:text-forest-900 aria-[current=page]:border-forest-800 aria-[current=page]:bg-forest-800 aria-[current=page]:text-cream-50"
        >
          {t.label}
          {t.count !== undefined && <span className="tabular-nums opacity-80">{t.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

export const formatDate = (iso: string, withTime = false) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
    timeZone: "Asia/Kolkata",
  });

/** ₹1.2L / ₹45.6K so big numbers never overflow a stat card. */
export const compactINR = (n: number) =>
  n >= 1_00_000 ? `₹${(n / 1_00_000).toFixed(1)}L` : n >= 10_000 ? `₹${(n / 1000).toFixed(1)}K` : `₹${n.toLocaleString("en-IN")}`;

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-xl bg-cream-100" />
      ))}
    </div>
  );
}
