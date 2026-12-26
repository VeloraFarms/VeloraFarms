import Link from "next/link";
import { POLICY_PATHS } from "@/lib/pages";
import type { PoliciesContent, PolicyKey } from "@/lib/types";
import { RichText, type RichVars } from "./rich-text";
import { PageHeader } from "./ui";

// Policy text is edited in Admin > Pages > Policies.
// TODO: have the policies reviewed (and the dispatch / delivery times and return window confirmed) before launch.

/** One policy page, built only from its props (storefront and admin preview). */
export function PolicyView({ policies, which, vars }: { policies: PoliciesContent; which: PolicyKey; vars: RichVars }) {
  const doc = policies[which];
  const path = POLICY_PATHS[which];
  return (
    <main className="flex-1">
      <PageHeader
        crumbs={[{ href: "/", label: "Home" }, { label: doc.title }]}
        title={doc.title}
        sub={policies.updated ? `Last updated: ${policies.updated}` : undefined}
      />
      <div data-section="body" className="container-main section-y grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Policies" className="lg:sticky lg:top-[calc(clamp(80px,6.5vw,116px)+1.5rem)]">
          <ul className="no-scrollbar -mx-[4vw] flex gap-2 overflow-x-auto px-[4vw] lg:mx-0 lg:flex-col lg:gap-1 lg:px-0">
            {(Object.keys(POLICY_PATHS) as PolicyKey[]).map((k) => (
              <li key={k} className="shrink-0">
                <Link
                  href={POLICY_PATHS[k]}
                  aria-current={POLICY_PATHS[k] === path ? "page" : undefined}
                  className="flex min-h-11 items-center whitespace-nowrap rounded-full border border-cream-200 bg-white px-4 font-medium text-forest-900 transition-colors hover:border-forest-700 aria-[current=page]:border-forest-800 aria-[current=page]:bg-forest-800 aria-[current=page]:text-cream-50 lg:rounded-xl"
                >
                  {policies[k].title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <article className="prose-velora min-w-0 text-(length:--text-fluid-base)">
          <RichText text={doc.body} vars={vars} />
        </article>
      </div>
    </main>
  );
}
