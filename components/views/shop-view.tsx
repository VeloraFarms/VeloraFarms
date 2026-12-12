import { ICONS } from "@/components/icon-map";
import { CheckIcon } from "@/components/icons";
import { ShopBrowser } from "@/components/shop-browser";
import { PageHeader, SectionHeading } from "@/components/ui";
import type { ContentSettings, ShopContent } from "@/lib/types";

/** The Shop page, built only from its props (storefront and admin preview). Products come from site data. */
export function ShopView({ shop, trust }: { shop: ShopContent; trust: ContentSettings["trust"] }) {
  const { header, compare } = shop;
  return (
    <main className="flex-1">
      <PageHeader
        crumbs={[{ href: "/", label: "Home" }, { label: "Shop" }]}
        eyebrow={header.eyebrow || undefined}
        title={header.title}
        sub={header.sub || undefined}
      />

      <section data-section="products" aria-label="Products" className="section-y w-full">
        <div className="container-main">
          <ShopBrowser />
        </div>
      </section>

      {shop.showTrust && trust.length > 0 && (
        <section data-section="trust" aria-label="Why Farmly Farms" className="w-full border-y border-cream-200 bg-cream-100">
          <ul className="container-main grid grid-cols-2 gap-x-3 gap-y-6 py-8 lg:grid-cols-4">
            {trust.map(({ icon, title, sub }, i) => {
              const I = ICONS[icon];
              return (
                <li key={i} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:gap-3 sm:text-left lg:justify-center">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cream-50 text-forest-800">
                    <I className="h-6 w-6" />
                  </span>
                  <span>
                    <span className="block font-semibold leading-snug text-forest-900">{title}</span>
                    <span className="block text-[clamp(0.85rem,0.82rem+0.15vw,0.975rem)] leading-snug text-ink-muted">{sub}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {compare.show && compare.columns.length > 0 && (
        <section data-section="compare" aria-labelledby="compare-title" className="section-y w-full">
          <div className="container-main">
            <SectionHeading id="compare-title" eyebrow={compare.eyebrow} title={compare.title} sub={compare.sub || undefined} />
            <div
              className={`mx-auto mt-[clamp(2rem,4vw,3rem)] grid gap-4 lg:gap-6 ${
                compare.columns.length === 3 ? "max-w-7xl sm:grid-cols-2 lg:grid-cols-3" : compare.columns.length === 2 ? "max-w-5xl sm:grid-cols-2" : "max-w-2xl"
              }`}
            >
              {compare.columns.map((c, i) => (
                <div key={i} className="rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
                  <h3 className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">{c.title}</h3>
                  <ul className="mt-4 flex flex-col gap-3">
                    {c.points.filter(Boolean).map((pt, j) => (
                      <li key={j} className="flex items-start gap-3 leading-snug text-ink">
                        <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-forest-700" strokeWidth={2.2} />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
