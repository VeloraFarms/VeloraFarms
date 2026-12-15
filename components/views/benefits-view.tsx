import Image from "next/image";
import Link from "next/link";
import { ICONS } from "@/components/icon-map";
import { CheckIcon } from "@/components/icons";
import { Breadcrumbs, Eyebrow, SectionHeading, btnGold, btnOutlineLight } from "@/components/ui";
import type { BenefitsContent, IconItem } from "@/lib/types";

/** Icon cards: 2 columns on phones, `cols` from laptop up; an odd last card spans the row on phones. */
function IconCards({ items, cols }: { items: IconItem[]; cols: 3 | 4 }) {
  return (
    <ul
      className={`mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-2 gap-3 sm:gap-4 lg:gap-6 ${
        cols === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
      }`}
    >
      {items.map(({ icon, title, text }, i) => {
        const I = ICONS[icon];
        return (
          <li
            key={i}
            className={`flex h-full flex-col rounded-2xl border border-cream-200 bg-white p-4 shadow-sm sm:p-5 lg:p-7 ${
              items.length % 2 === 1 && i === items.length - 1 ? "col-span-2 lg:col-span-1" : ""
            }`}
          >
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-cream-100 text-forest-800 lg:h-14 lg:w-14">
              <I className="h-6 w-6 lg:h-7 lg:w-7" />
            </span>
            <h3 className="mt-4 text-(length:--text-fluid-lg) font-semibold leading-snug text-forest-900">{title}</h3>
            {text && <p className="mt-1.5 text-[clamp(0.9rem,0.86rem+0.2vw,1.05rem)] leading-relaxed text-ink-muted">{text}</p>}
          </li>
        );
      })}
    </ul>
  );
}

/** The Benefits page, built only from its props (storefront and admin preview). */
export function BenefitsView({ page }: { page: BenefitsContent }) {
  const { hero, benefits, compare, uses, note, cta } = page;
  const bilonaPoints = compare.bilona.points.filter(Boolean);
  const regularPoints = compare.regular.points.filter(Boolean);

  return (
    <main className="flex-1">
      <section data-section="hero" aria-labelledby="benefits-page-title" className="relative w-full overflow-hidden bg-forest-900 text-cream-50">
        <div className="container-main grid items-center gap-8 py-[clamp(2rem,4.5vw,4.5rem)] lg:grid-cols-2 lg:gap-16">
          <div>
            <Breadcrumbs light items={[{ href: "/", label: "Home" }, { label: "Benefits" }]} />
            {hero.eyebrow && (
              <div className="mt-5">
                <Eyebrow light>{hero.eyebrow}</Eyebrow>
              </div>
            )}
            <h1
              id="benefits-page-title"
              className="mt-2 max-w-[18ch] text-balance font-serif text-(length:--text-fluid-h1) font-semibold italic leading-[1.08] text-gold-300"
            >
              {hero.title}
            </h1>
            {hero.text && <p className="mt-5 max-w-[58ch] text-(length:--text-fluid-base) leading-relaxed text-cream-100">{hero.text}</p>}
          </div>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-2xl shadow-black/30">
            <Image src={hero.image} alt={hero.imageAlt} fill preload sizes="(max-width: 1024px) 92vw, 46vw" className="object-cover object-[center_45%]" />
          </div>
        </div>
      </section>

      {benefits.show && benefits.items.length > 0 && (
        <section data-section="benefits" aria-labelledby="benefits-list-title" className="section-y w-full">
          <div className="container-main">
            <SectionHeading id="benefits-list-title" eyebrow={benefits.eyebrow} title={benefits.title} sub={benefits.sub || undefined} />
            <IconCards items={benefits.items} cols={3} />
          </div>
        </section>
      )}

      {compare.show && (bilonaPoints.length > 0 || regularPoints.length > 0) && (
        <section data-section="compare" aria-labelledby="compare-title" className="section-y w-full bg-cream-100">
          <div className="container-main">
            <SectionHeading id="compare-title" eyebrow={compare.eyebrow} title={compare.title} sub={compare.sub || undefined} />
            <div className="mx-auto mt-[clamp(2rem,4vw,3rem)] grid max-w-5xl gap-4 sm:grid-cols-2 lg:gap-6">
              {bilonaPoints.length > 0 && (
                <div className="rounded-2xl bg-forest-800 p-5 text-cream-50 shadow-xl shadow-forest-950/20 sm:p-6 lg:p-8">
                  <h3 className="font-serif text-(length:--text-fluid-h3) font-bold text-gold-300">{compare.bilona.title}</h3>
                  <ul className="mt-4 flex flex-col gap-3">
                    {bilonaPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-3 leading-snug">
                        <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold-300" strokeWidth={2.2} />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {regularPoints.length > 0 && (
                <div className="rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
                  <h3 className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">{compare.regular.title}</h3>
                  <ul className="mt-4 flex flex-col gap-3">
                    {regularPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-3 leading-snug text-ink">
                        <span aria-hidden="true" className="mt-[0.45em] h-2 w-2 shrink-0 rounded-full bg-ink-muted/60" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {uses.show && uses.items.length > 0 && (
        <section data-section="uses" aria-labelledby="uses-title" className="section-y w-full">
          <div className="container-main">
            <SectionHeading id="uses-title" eyebrow={uses.eyebrow} title={uses.title} sub={uses.sub || undefined} />
            <IconCards items={uses.items} cols={4} />
          </div>
        </section>
      )}

      {note && (
        <section data-section="note" aria-label="Please note" className="w-full pb-[clamp(2rem,4vw,3.5rem)]">
          <div className="container-main">
            <p className="mx-auto max-w-[70ch] rounded-xl border border-cream-200 bg-cream-100/70 px-4 py-3 text-center text-[clamp(0.875rem,0.84rem+0.15vw,1rem)] leading-relaxed text-ink-muted">
              {note}
            </p>
          </div>
        </section>
      )}

      {cta.show && (
        <section data-section="cta" aria-labelledby="benefits-cta" className="w-full bg-forest-800 text-cream-50">
          <div className="container-main flex flex-col items-center gap-5 py-[clamp(2.5rem,5vw,4.5rem)] text-center">
            <h2 id="benefits-cta" className="max-w-[22ch] text-balance font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-gold-300">
              {cta.title}
            </h2>
            {cta.text && <p className="max-w-[50ch] text-(length:--text-fluid-base) text-cream-100">{cta.text}</p>}
            <div className="flex flex-wrap justify-center gap-3">
              {cta.primary.label && (
                <Link href={cta.primary.href || "/"} className={btnGold}>
                  {cta.primary.label}
                </Link>
              )}
              {cta.secondary.label && (
                <Link href={cta.secondary.href || "/"} className={btnOutlineLight}>
                  {cta.secondary.label}
                </Link>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
