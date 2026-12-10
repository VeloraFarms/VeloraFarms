import Link from "next/link";
import type { ReactNode } from "react";
import { POLICY_LINKS } from "./nav-links";
import { PageHeader } from "./ui";

// TODO: these policies are drafts written for the site. Have them reviewed (and the
// dispatch / delivery times and return window confirmed) before launch.
export const POLICY_UPDATED = "10 December 2026";

export function PolicyPage({ title, path, children }: { title: string; path: string; children: ReactNode }) {
  return (
    <main className="flex-1">
      <PageHeader
        crumbs={[{ href: "/", label: "Home" }, { label: title }]}
        title={title}
        sub={`Last updated: ${POLICY_UPDATED}`}
      />
      <div className="container-main section-y grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Policies" className="lg:sticky lg:top-[calc(clamp(72px,6vw,104px)+1.5rem)]">
          <ul className="no-scrollbar -mx-[4vw] flex gap-2 overflow-x-auto px-[4vw] lg:mx-0 lg:flex-col lg:gap-1 lg:px-0">
            {POLICY_LINKS.map((l) => (
              <li key={l.href} className="shrink-0">
                <Link
                  href={l.href}
                  aria-current={l.href === path ? "page" : undefined}
                  className="flex min-h-11 items-center whitespace-nowrap rounded-full border border-cream-200 bg-white px-4 font-medium text-forest-900 transition-colors hover:border-forest-700 aria-[current=page]:border-forest-800 aria-[current=page]:bg-forest-800 aria-[current=page]:text-cream-50 lg:rounded-xl"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <article className="prose-velora min-w-0 text-(length:--text-fluid-base)">{children}</article>
      </div>
    </main>
  );
}
