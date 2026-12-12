import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { formatINR } from "@/lib/products";
import { LeafIcon } from "./icons";

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <p
      className={`text-[clamp(0.75rem,0.7rem+0.2vw,0.95rem)] font-semibold uppercase tracking-[0.25em] ${
        light ? "text-gold-300" : "text-gold-600"
      }`}
    >
      {children}
    </p>
  );
}

export function SectionHeading({
  id,
  eyebrow,
  title,
  sub,
  as: H = "h2",
}: {
  id: string;
  eyebrow: string;
  title: string;
  sub?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className="mx-auto flex max-w-[56rem] flex-col items-center text-center">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <div className="mt-2 flex items-center gap-3 sm:gap-4">
        <LeafIcon className="hidden h-6 w-6 -scale-x-100 text-forest-600 sm:block" />
        <H id={id} className="text-balance font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900">
          {title}
        </H>
        <LeafIcon className="hidden h-6 w-6 text-forest-600 sm:block" />
      </div>
      {sub && <p className="mt-3 max-w-[52ch] text-(length:--text-fluid-base) text-ink-muted">{sub}</p>}
    </div>
  );
}

export const btnBase =
  "inline-flex min-h-12 items-center justify-center rounded-full px-[1.6em] py-[0.7em] text-[clamp(0.95rem,0.9rem+0.2vw,1.125rem)] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60";
export const btnGold = `${btnBase} bg-gold-400 text-forest-950 shadow-md shadow-gold-600/20 hover:bg-gold-300 focus-visible:outline-forest-700`;
export const btnForest = `${btnBase} bg-forest-800 text-cream-50 hover:bg-forest-700 focus-visible:outline-gold-500`;
export const btnOutline = `${btnBase} border-2 border-forest-800 text-forest-900 hover:bg-forest-800 hover:text-cream-50 focus-visible:outline-gold-500`;
export const btnOutlineLight = `${btnBase} border-2 border-cream-50/80 bg-forest-950/30 text-cream-50 backdrop-blur-sm hover:bg-cream-50 hover:text-forest-900 focus-visible:outline-cream-50`;

export const fieldLabel = "block text-[length:var(--field-label)] font-semibold text-forest-900";
export const fieldInput =
  "mt-1.5 block min-h-[var(--field-h)] w-full rounded-[clamp(0.75rem,0.7rem+0.2vw,1rem)] border border-cream-200 bg-white px-[var(--field-px)] py-2.5 text-[length:var(--field-text)] text-ink shadow-sm outline-none transition-colors placeholder:text-ink-muted/70 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20 aria-[invalid=true]:border-red-600";

/** Price with a small raised ₹ (Poppins Bold, tabular figures). */
export function Price({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span
      aria-label={formatINR(value)}
      className={`inline-flex items-start whitespace-nowrap font-bold leading-none tabular-nums tracking-tight ${className}`}
    >
      <span aria-hidden="true" className="mr-[0.06em] mt-[0.12em] text-[0.62em] font-semibold">
        ₹
      </span>
      <span aria-hidden="true">{value.toLocaleString("en-IN")}</span>
    </span>
  );
}

export type Crumb = { href?: string; label: string };

export function Breadcrumbs({ items, light = false }: { items: Crumb[]; light?: boolean }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol
        className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-[clamp(0.85rem,0.82rem+0.15vw,1rem)] ${
          light ? "text-cream-100" : "text-ink-muted"
        }`}
      >
        {items.map((c, i) => (
          <Fragment key={c.label}>
            {i > 0 && (
              <li aria-hidden="true" className="opacity-60">
                /
              </li>
            )}
            <li className="min-w-0">
              {c.href ? (
                <Link
                  href={c.href}
                  className={`-my-3 inline-block py-3 transition-colors ${light ? "hover:text-gold-300" : "hover:text-forest-700"}`}
                >
                  {c.label}
                </Link>
              ) : (
                <span aria-current="page" className={`font-medium ${light ? "text-cream-50" : "text-forest-900"}`}>
                  {c.label}
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

/** Cream title band used at the top of inner pages. */
export function PageHeader({
  title,
  sub,
  crumbs,
  eyebrow,
}: {
  title: string;
  sub?: string;
  crumbs: Crumb[];
  eyebrow?: string;
}) {
  return (
    <section data-section="header" className="w-full border-b border-cream-200 bg-cream-100">
      <div className="container-main py-[clamp(1.75rem,3.5vw,3.5rem)]">
        <Breadcrumbs items={crumbs} />
        {eyebrow && (
          <div className="mt-4">
            <Eyebrow>{eyebrow}</Eyebrow>
          </div>
        )}
        <h1
          className={`${eyebrow ? "mt-2" : "mt-4"} max-w-[24ch] text-balance font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900`}
        >
          {title}
        </h1>
        {sub && <p className="mt-3 max-w-[60ch] text-(length:--text-fluid-base) leading-relaxed text-ink-muted">{sub}</p>}
      </div>
    </section>
  );
}
