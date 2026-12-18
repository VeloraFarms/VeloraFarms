import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArtPicture } from "@/components/art-picture";
import { ICONS } from "@/components/icon-map";
import { CheckIcon, CloseIcon, PlusIcon } from "@/components/icons";
import { GheeChooser, type ChooserCard } from "@/components/ghee-chooser";
import { JourneyStory } from "@/components/journey-story";
import { ProductCard } from "@/components/product-card";
import { ProductSlider } from "@/components/product-slider";
import { TestimonialSlider } from "@/components/testimonials";
import { Eyebrow, SectionHeading, btnGold, btnOutline, btnOutlineLight } from "@/components/ui";
import { formatINR, groupProducts, unitPrice } from "@/lib/products";
import type { ContentSettings, HomeContent, HomeSectionKey, Product, Testimonial } from "@/lib/types";

/**
 * The home page, built only from its props. The storefront renders it with
 * saved content; the admin preview renders it with the content being edited.
 */
export type HomeViewProps = {
  home: HomeContent;
  trust: ContentSettings["trust"];
  faqs: ContentSettings["faqs"];
  products: Product[];
  testimonials: Testimonial[];
};

// TODO: PLACEHOLDER reviews from the design mockup, shown only until the admin marks real
// reviews "Show on homepage" (Admin > Reviews). Do not launch with these.
export const PLACEHOLDER_TESTIMONIALS: Testimonial[] = [
  {
    name: "Amit Sharma",
    text: "The aroma and taste of Farmly Farms ghee is simply amazing. It feels genuine and very close to the ghee we used to have at home.",
  },
  {
    name: "Neha Verma",
    text: "I've been using their A2 cow ghee for daily cooking. The quality is excellent and the packaging is also very premium.",
  },
  {
    name: "Rohit Gupta",
    text: "Pure, rich and authentic! You can actually feel the difference in taste compared to regular market ghee. Highly recommended.",
  },
  {
    name: "Priya Singh",
    text: "The buffalo ghee is thick and creamy, exactly how my grandmother used to make it. My parathas taste so much better now.",
  },
  {
    name: "Vikram Chauhan",
    text: "Ordered the 5 L jar for the family. Delivery was quick, the jar was well packed and the ghee smells wonderful.",
  },
  {
    name: "Anjali Mishra",
    text: "You can see the grainy texture of real Bilona ghee. Cash on Delivery made it easy to try for the first time.",
  },
];

// Background of each section, so the rolling hills above "Benefits" can be painted
// in the colour of whatever section sits above them.
const CREAM_50 = "#fdfaf3";
const SECTION_BG: Record<HomeSectionKey, string> = {
  products: CREAM_50,
  trustbar: "#ebb93a",
  chooser: CREAM_50,
  journey: "#173a20",
  purity: "#f8f1e2",
  bilona: "#173a20",
  process: "#f8f1e2",
  compare: CREAM_50,
  benefits: "#1e4a28",
  farm: CREAM_50,
  testimonials: "#f8f1e2",
  faq: CREAM_50,
  cta: "#173a20",
};

/** "Line one\nLine two" -> Line one<br/>Line two */
const lines = (s: string) =>
  s.split("\n").map((l, i, a) => (
    <span key={i}>
      {l}
      {i < a.length - 1 && <br />}
    </span>
  ));

function CtaLink({ cta, className }: { cta: { label: string; href: string }; className: string }) {
  if (!cta.label) return null;
  return (
    <Link href={cta.href || "/"} className={className}>
      {cta.label}
    </Link>
  );
}

export function HomeView({ home, trust, faqs, products, testimonials }: HomeViewProps) {
  const { hero } = home;
  // one card per jar size, each kind of ghee kept together; with any marked featured, only those
  const sizes = groupProducts(products).flatMap((g) => g.variants.map((p) => ({ p, family: g.variants })));
  const featured = sizes.filter(({ p }) => p.isFeatured);
  const showcase = (featured.length ? featured : sizes).slice(0, home.products.limit);
  const visible = home.order.filter((k) => home[k].show);

  // each chooser card learns its sizes and lowest price per litre from the product it links to
  const groups = groupProducts(products);
  const chooser: ChooserCard[] = home.chooser.items
    .filter((it) => it.title)
    .map((it) => {
      const slug = /^\/products\/([^/?#]+)/.exec(it.href)?.[1];
      const g = slug ? groups.find((x) => x.variants.some((p) => p.slug === slug)) : undefined;
      const units = (g?.variants ?? []).map(unitPrice).filter((u) => !!u);
      const low = units.sort((a, b) => a.value - b.value)[0];
      return { ...it, sizes: g?.variants.map((p) => p.sizeLabel).filter(Boolean) ?? [], from: low ? `${formatINR(low.value)} / ${low.unit}` : "" };
    });

  const sections: Record<HomeSectionKey, (prevBg: string) => ReactNode> = {
    products: () => (
      <section key="products" id="ghee" data-section="products" aria-labelledby="ghee-title" className="section-y w-full">
        <div className="container-main">
          <SectionHeading id="ghee-title" eyebrow={home.products.eyebrow} title={home.products.title} sub={home.products.sub || undefined} />
          <div className="mt-[clamp(2rem,4vw,3.5rem)]">
            <ProductSlider label={home.products.title || "Our ghee"}>
              {showcase.map(({ p, family }) => (
                <ProductCard key={p.id} variants={[p]} family={family} />
              ))}
            </ProductSlider>
          </div>
          {home.products.button.label && (
            <div className="mt-[clamp(1.75rem,3vw,2.5rem)] flex justify-center">
              <CtaLink cta={home.products.button} className={btnOutline} />
            </div>
          )}
        </div>
      </section>
    ),

    trustbar: () => {
      const items = home.trustbar.items.filter((t) => t.label);
      return (
        items.length > 0 && (
          <section key="trustbar" data-section="trustbar" aria-label="Our promise" className="w-full bg-gold-400 text-forest-950">
            <div className="container-main py-[clamp(1rem,2vw,1.5rem)]">
              {/* phones: 3 even columns, icon above its words; tablet: icon beside; one row from 1280px */}
              <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:gap-x-4 xl:flex xl:flex-wrap xl:items-center xl:justify-between xl:gap-x-6">
                {items.map(({ icon, label }, i) => {
                  const I = ICONS[icon];
                  return (
                    <li key={i} className="flex min-w-0 flex-col items-center gap-1.5 text-center sm:flex-row sm:justify-center sm:gap-2 sm:text-left">
                      <I className="h-[clamp(1.25rem,1.1rem+0.5vw,1.75rem)] w-auto shrink-0 text-forest-900" strokeWidth={1.8} />
                      <span className="text-[clamp(0.875rem,0.82rem+0.25vw,1.125rem)] font-semibold leading-tight">{label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        )
      );
    },

    chooser: () =>
      chooser.length > 0 && (
        <section key="chooser" id="choose" data-section="chooser" aria-labelledby="chooser-title" className="section-y w-full">
          <div className="container-main">
            <SectionHeading id="chooser-title" eyebrow={home.chooser.eyebrow} title={home.chooser.title} sub={home.chooser.sub || undefined} />
            <GheeChooser items={chooser} />
          </div>
        </section>
      ),

    journey: () => {
      const j = home.journey;
      const steps = j.steps.filter((s) => s.title);
      if (steps.length === 0) return null;
      const stats = j.stats.filter((s) => s.value && s.label);
      return (
        <section key="journey" id="journey" data-section="journey" aria-labelledby="journey-title" className="section-y w-full bg-forest-900 text-cream-50">
          <div className="container-main">
            <div className="mx-auto flex max-w-[56rem] flex-col items-center text-center">
              {j.eyebrow && <Eyebrow light>{j.eyebrow}</Eyebrow>}
              <h2 id="journey-title" className="mt-2 text-balance font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-gold-300">
                {j.title}
              </h2>
              {j.text && <p className="mt-3 max-w-[56ch] text-(length:--text-fluid-base) leading-relaxed text-cream-100">{j.text}</p>}
            </div>
            {stats.length > 0 && (
              <dl className="mx-auto mt-[clamp(1.75rem,3vw,2.5rem)] grid max-w-5xl grid-cols-2 gap-3 lg:grid-cols-4">
                {stats.map((s, i) => (
                  <div
                    key={i}
                    className={`rounded-2xl border border-gold-400/25 bg-forest-800/60 p-[clamp(0.75rem,1.5vw,1.25rem)] text-center ${
                      i === stats.length - 1 && stats.length % 2 === 1 ? "col-span-2 lg:col-span-1" : ""
                    }`}
                  >
                    <dd className="truncate font-serif text-[clamp(1.5rem,1.1rem+1.5vw,2.5rem)] font-bold tabular-nums text-gold-300">{s.value}</dd>
                    <dt className="mt-1 text-[clamp(0.85rem,0.8rem+0.2vw,1rem)] text-cream-100">{s.label}</dt>
                  </div>
                ))}
              </dl>
            )}
            <JourneyStory steps={steps} />
          </div>
        </section>
      );
    },

    purity: () => {
      const u = home.purity;
      const checks = u.checks.filter((c) => c.title);
      return (
        <section key="purity" id="purity" data-section="purity" aria-labelledby="purity-title" className="section-y w-full bg-cream-100">
          <div className="container-main grid items-center gap-[clamp(2rem,5vw,5rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
              <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-cream-50 shadow-xl shadow-forest-950/10 ring-1 ring-cream-200">
                <Image src={u.image} alt={u.imageAlt} fill sizes="(max-width: 1024px) 90vw, 40vw" className="object-contain object-center" />
              </div>
              <Seal className="absolute -bottom-5 -left-3 h-[clamp(6.5rem,12vw,9.5rem)] w-auto sm:-left-6" />
            </div>
            <div>
              {u.eyebrow && <Eyebrow>{u.eyebrow}</Eyebrow>}
              <h2 id="purity-title" className="mt-2 text-balance font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900">
                {u.title}
              </h2>
              {u.text && <p className="mt-4 max-w-[60ch] text-(length:--text-fluid-base) leading-relaxed text-ink">{u.text}</p>}
              {checks.length > 0 && (
                <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {checks.map(({ icon, title, text }, i) => {
                    const I = ICONS[icon];
                    return (
                      <li key={i} className="flex items-start gap-3 rounded-xl border border-cream-200 bg-cream-50 p-[clamp(0.75rem,1.25vw,1.1rem)]">
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-forest-800 text-gold-300">
                          <I className="h-6 w-6" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[clamp(1rem,0.95rem+0.25vw,1.2rem)] font-semibold leading-snug text-forest-900">{title}</span>
                          {text && <span className="mt-0.5 block text-[clamp(0.9rem,0.86rem+0.2vw,1.05rem)] leading-relaxed text-ink-muted">{text}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {(u.fssai || (u.report.label && u.report.href)) && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {u.fssai && (
                    <p className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-forest-700/30 bg-cream-50 px-4 text-sm font-semibold text-forest-900">
                      <span className="text-xs uppercase tracking-[0.15em] text-ink-muted">FSSAI Lic. No.</span>
                      <span className="tabular-nums">{u.fssai}</span>
                    </p>
                  )}
                  {u.report.label && u.report.href && (
                    <a
                      href={u.report.href}
                      target={u.report.href.startsWith("http") ? "_blank" : undefined}
                      rel={u.report.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      className={btnOutline}
                    >
                      {u.report.label}
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      );
    },

    compare: () => {
      const c = home.compare;
      const rows = c.rows.filter((r) => r.label || r.ours || r.other);
      if (rows.length === 0) return null;
      // label column on laptop+; on phones the label sits above its two answers
      const cols = "grid grid-cols-2 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.1fr)_minmax(0,1fr)]";
      const cell = "flex items-start gap-2 px-3 py-3 text-[clamp(0.9rem,0.86rem+0.2vw,1.075rem)] leading-snug sm:px-4 lg:px-5 lg:py-4";
      return (
        <section key="compare" id="compare" data-section="compare" aria-labelledby="compare-title" className="section-y w-full">
          <div className="container-main">
            <SectionHeading id="compare-title" eyebrow={c.eyebrow} title={c.title} sub={c.sub || undefined} />
            <div className="mt-[clamp(2rem,4vw,3.5rem)] grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
              {/* two photos: the jar, with the churning overlapping its corner */}
              <div className="relative mx-auto w-full max-w-xl pb-[15%] lg:max-w-none">
                <div className="relative ml-auto aspect-[4/3] w-[90%] overflow-hidden rounded-2xl shadow-xl shadow-forest-950/15">
                  <Image src={c.image} alt={c.imageAlt} fill sizes="(max-width: 1024px) 85vw, 38vw" className="object-cover object-center" />
                </div>
                <div className="absolute bottom-0 left-0 aspect-[4/3] w-[42%] overflow-hidden rounded-xl border-4 border-cream-50 shadow-xl shadow-forest-950/25">
                  <Image src={c.image2} alt={c.image2Alt} fill sizes="(max-width: 1024px) 40vw, 18vw" className="object-cover object-center" />
                </div>
              </div>

              <div>
                <div role="table" aria-label={c.title} className="overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-sm">
                  <div role="row" className={cols}>
                    <span role="columnheader" className="hidden bg-cream-100 lg:block">
                      <span className="sr-only">Compared on</span>
                    </span>
                    <span role="columnheader" className="bg-forest-800 px-3 py-3 font-serif text-(length:--text-fluid-lg) font-bold leading-tight text-gold-300 sm:px-4 lg:px-5">
                      {c.oursTitle}
                    </span>
                    <span role="columnheader" className="bg-cream-100 px-3 py-3 font-serif text-(length:--text-fluid-lg) font-bold leading-tight text-forest-900 sm:px-4 lg:px-5">
                      {c.otherTitle}
                    </span>
                  </div>
                  {rows.map((r, i) => (
                    <div key={i} role="row" className={`${cols} border-t border-cream-200`}>
                      <span
                        role="rowheader"
                        className="col-span-2 px-3 pt-3 text-xs font-semibold uppercase tracking-[0.15em] text-gold-600 sm:px-4 lg:col-span-1 lg:flex lg:items-center lg:px-5 lg:py-4 lg:text-[clamp(0.95rem,0.9rem+0.2vw,1.1rem)] lg:normal-case lg:tracking-normal lg:text-forest-900"
                      >
                        {r.label}
                      </span>
                      <span role="cell" className={`${cell} border-l-[3px] border-gold-400 font-medium text-forest-900 lg:border-l-0 lg:bg-forest-800/[0.06]`}>
                        <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-forest-700" strokeWidth={2.4} />
                        {r.ours}
                      </span>
                      <span role="cell" className={`${cell} text-ink`}>
                        <CloseIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted/70" strokeWidth={2} />
                        {r.other}
                      </span>
                    </div>
                  ))}
                </div>
                {c.button.label && (
                  <div className="mt-[clamp(1.5rem,2.5vw,2rem)] flex justify-center lg:justify-start">
                    <CtaLink cta={c.button} className={btnGold} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      );
    },

    bilona: () => {
      const b = home.bilona;
      return (
        <section key="bilona" id="about" data-section="bilona" aria-labelledby="bilona-title" className="section-y w-full bg-forest-900 text-cream-50">
          <div className="container-main grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-2xl shadow-black/30">
              <Image src={b.image} alt={b.imageAlt} fill sizes="(max-width: 1024px) 92vw, 46vw" className="object-cover object-center" />
            </div>
            <div>
              {b.eyebrow && <Eyebrow light>{b.eyebrow}</Eyebrow>}
              <h2 id="bilona-title" className="mt-2 font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-gold-300">
                {b.title}
              </h2>
              {b.text && (
                <div className="mt-5 border-l-2 border-gold-400/70 pl-5">
                  <p className="max-w-[60ch] text-(length:--text-fluid-base) leading-relaxed text-cream-100">{b.text}</p>
                </div>
              )}
              {b.points.length > 0 && (
                <ul className="mt-8 flex flex-col gap-5">
                  {b.points.map(({ icon, title, text }, i) => {
                    const I = ICONS[icon];
                    return (
                      <li key={i} className="flex items-start gap-4">
                        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest-800 text-gold-300 ring-1 ring-gold-400/30 lg:h-14 lg:w-14">
                          <I className="h-6 w-6 lg:h-7 lg:w-7" />
                        </span>
                        <span>
                          <span className="block text-(length:--text-fluid-lg) font-semibold leading-snug text-cream-50">{title}</span>
                          <span className="mt-0.5 block text-[clamp(0.9rem,0.86rem+0.2vw,1.05rem)] leading-relaxed text-cream-100/90">{text}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </section>
      );
    },

    process: () => (
      <section key="process" data-section="process" aria-labelledby="process-title" className="relative w-full bg-cream-100">
        <div className="container-main section-y">
          <div className="text-center">
            {home.process.eyebrow && <Eyebrow>{home.process.eyebrow}</Eyebrow>}
            <h2 id="process-title" className="mt-2 text-balance font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900">
              {home.process.title}
            </h2>
          </div>
          <StepList steps={home.process.steps} connectors />
        </div>
      </section>
    ),

    benefits: (prevBg) => (
      <section key="benefits" id="benefits" data-section="benefits" aria-labelledby="benefits-title" className="w-full bg-forest-800 text-cream-50">
        {/* Rolling hills, painted in the colour of the section above so there is no seam. */}
        <svg aria-hidden="true" viewBox="0 0 1440 120" preserveAspectRatio="none" className="block h-[clamp(40px,6vw,110px)] w-full overflow-visible">
          <rect y="-2" width="1440" height="100" fill={prevBg} />
          <path d="M0 70 C 240 10, 420 110, 720 60 S 1200 20, 1440 70 V120 H0Z" fill="#8daa89" />
          <path d="M0 95 C 300 45, 520 120, 820 85 S 1260 55, 1440 90 V122 H0Z" fill="#1e4a28" />
        </svg>
        <div className="container-main pb-[clamp(2.5rem,4.5vw,4.5rem)] pt-[clamp(1rem,2.5vw,2.5rem)]">
          <div className="text-center">
            {home.benefits.eyebrow && <Eyebrow light>{home.benefits.eyebrow}</Eyebrow>}
            <h2 id="benefits-title" className="mt-2 font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-cream-50">
              {home.benefits.title}
            </h2>
          </div>
          <ul className="mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-6 lg:gap-0 lg:divide-x lg:divide-cream-50/15">
            {home.benefits.items.map(({ icon, label }, i) => {
              const I = ICONS[icon];
              return (
                <li key={i} className="flex flex-col items-center px-2 text-center">
                  <I className="h-[clamp(2.25rem,1.8rem+1.5vw,3.25rem)] w-auto text-gold-300" strokeWidth={1.4} />
                  <span className="mt-3 max-w-[14ch] text-[clamp(0.9rem,0.85rem+0.25vw,1.15rem)] font-medium leading-snug">{label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    ),

    farm: () => {
      const f = home.farm;
      return (
        <section key="farm" id="our-farm" data-section="farm" aria-labelledby="farm-title" className="section-y w-full">
          <div className="container-main grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="order-2 lg:order-1">
              {f.eyebrow && <Eyebrow>{f.eyebrow}</Eyebrow>}
              <h2 id="farm-title" className="mt-2 max-w-[18ch] font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900">
                {f.title}
              </h2>
              {f.text && <p className="mt-4 max-w-[60ch] text-(length:--text-fluid-base) leading-relaxed text-ink">{f.text}</p>}
              {f.facts.length > 0 && (
                <ul className="mt-7 grid gap-4 sm:grid-cols-3">
                  {f.facts.map(({ icon, title, text }, i) => {
                    const I = ICONS[icon];
                    return (
                      <li key={i} className="flex items-start gap-3 rounded-xl border border-cream-200 bg-cream-100 p-4 sm:flex-col sm:gap-2">
                        <I className="h-8 w-8 shrink-0 text-forest-700" />
                        <span>
                          <span className="block font-semibold leading-snug text-forest-900">{title}</span>
                          <span className="mt-0.5 block text-[clamp(0.85rem,0.82rem+0.15vw,0.975rem)] leading-snug text-ink-muted">{text}</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
              <CtaLink cta={f.button} className={`${btnGold} mt-7`} />
            </div>
            <div className="relative order-1 aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-xl shadow-forest-950/15 lg:order-2">
              <Image src={f.image} alt={f.imageAlt} fill sizes="(max-width: 1024px) 92vw, 46vw" className="object-cover object-center" />
            </div>
          </div>
        </section>
      );
    },

    testimonials: () =>
      testimonials.length > 0 && (
        <section key="testimonials" data-section="testimonials" aria-labelledby="reviews-title" className="section-y w-full bg-cream-100">
          <div className="container-main">
            <SectionHeading id="reviews-title" eyebrow={home.testimonials.eyebrow} title={home.testimonials.title} />
            <div className="mt-[clamp(2rem,4vw,3rem)]">
              <TestimonialSlider items={testimonials} />
            </div>
          </div>
        </section>
      ),

    faq: () =>
      faqs.length > 0 && (
        <section key="faq" data-section="faq" aria-labelledby="faq-title" className="section-y w-full">
          <div className="container-main">
            <SectionHeading id="faq-title" eyebrow={home.faq.eyebrow} title={home.faq.title} sub={home.faq.sub || undefined} />
          </div>
          <div className="container-main mt-[clamp(2rem,4vw,3rem)] grid items-center gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-14">
            <FaqList faqs={faqs} itemClass="bg-cream-100/70 open:bg-cream-100" />
            <div className="relative mx-auto hidden aspect-square w-full max-w-[440px] overflow-hidden rounded-2xl md:block">
              <Image src={home.faq.image} alt={home.faq.imageAlt} fill sizes="440px" className="object-cover" />
            </div>
          </div>
        </section>
      ),

    cta: () => {
      const c = home.cta;
      return (
        <section key="cta" data-section="cta" aria-labelledby="cta-title" className="w-full">
          {/* full-bleed: 9:16 mobile, 16:9 tablet, 21:9 laptop+ */}
          <div className="relative aspect-[9/16] w-full overflow-hidden bg-forest-900 md:aspect-[16/9] lg:aspect-[21/9]">
            <ArtPicture
              alt={c.imageAlt}
              desktop={{ src: c.imageDesktop, width: 1672, height: 941 }}
              mobile={{ src: c.imageMobile, width: 941, height: 1672 }}
              sizes="100vw"
              className="lg:object-[50%_60%]"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-forest-950/85 via-forest-950/35 to-transparent md:bg-gradient-to-l md:from-forest-950/90 md:via-forest-950/55 md:to-transparent" />
            <div className="absolute inset-0">
              <div className="container-main flex h-full flex-col items-center pt-[clamp(2rem,9vw,3.5rem)] text-center md:items-end md:justify-center md:pt-0 md:text-left">
                <div className="max-w-[30rem] md:w-[44%] md:max-w-[36rem]">
                  {c.eyebrow && (
                    <p className="text-[clamp(0.8rem,0.75rem+0.3vw,1.1rem)] font-semibold uppercase tracking-[0.35em] text-cream-100">{c.eyebrow}</p>
                  )}
                  <h2 id="cta-title" className="mt-1 font-serif text-(length:--text-fluid-h2) font-bold uppercase leading-tight text-gold-300">
                    {c.title}
                  </h2>
                  {c.text && <p className="mt-3 max-w-[40ch] text-(length:--text-fluid-base) leading-relaxed text-cream-50">{c.text}</p>}
                  <CtaLink cta={c.button} className={`${btnGold} mt-6`} />
                </div>
              </div>
            </div>
          </div>
        </section>
      );
    },
  };

  return (
    <main id="home" className="flex-1">
      {/* ============================ HERO ============================ */}
      <section data-section="hero" aria-labelledby="hero-title" className="relative w-full overflow-hidden bg-forest-900">
        {/* phones: the words set the height and the tall photo fills behind them, pinned to its
            bottom so the jar always sits below the text; laptop+: fixed wide ratio, text overlaid */}
        <div className="relative w-full md:aspect-[4/3] lg:aspect-[16/9]">
          <ArtPicture
            eager
            alt={hero.imageAlt}
            desktop={{ src: hero.imageDesktop, width: 1672, height: 941 }}
            mobile={{ src: hero.imageMobile, width: 941, height: 1672 }}
            className="max-md:top-auto max-md:h-auto max-md:aspect-[9/16] max-md:[mask-image:linear-gradient(to_bottom,transparent,black_14%)] md:object-[80%_center] lg:object-center"
          />
          {/* readability overlays */}
          <div className="absolute inset-0 bg-gradient-to-b from-forest-950/75 via-forest-950/35 to-transparent md:bg-gradient-to-r md:from-forest-950/80 md:via-forest-950/40 md:to-transparent" />
          <div className="relative md:absolute md:inset-0">
            <div className="container-main flex h-full flex-col pt-[clamp(1.25rem,6vw,3rem)] md:justify-center md:pt-0 lg:pb-16">
              <div className="max-w-[34rem] text-cream-50 md:max-w-[52%] lg:max-w-[46%]">
                {hero.eyebrow && (
                  <p className="text-[clamp(0.75rem,0.7rem+0.25vw,0.95rem)] font-semibold uppercase tracking-[0.16em] text-gold-300 sm:tracking-[0.25em]">
                    {hero.eyebrow}
                  </p>
                )}
                <h1 id="hero-title" className="mt-3 font-serif text-(length:--text-fluid-h1) font-semibold italic leading-[1.08] text-gold-300 drop-shadow">
                  {lines(hero.title)}
                </h1>
                {hero.text && <p className="mt-4 max-w-[46ch] text-(length:--text-fluid-base) leading-relaxed text-cream-50">{hero.text}</p>}
                {(hero.primary.label || hero.secondary.label) && (
                  <div className="mt-6 flex flex-wrap gap-3">
                    <CtaLink cta={hero.primary} className={btnGold} />
                    <CtaLink cta={hero.secondary} className={btnOutlineLight} />
                  </div>
                )}
              </div>
              {/* phones: room for the jar below the words, so they never sit on it */}
              <div aria-hidden="true" className="h-[106vw] shrink-0 md:hidden" />
            </div>
          </div>
        </div>
      </section>

      {/* ========================= TRUST STRIP ========================= */}
      {trust.length > 0 && (
        <section data-section="trust" aria-label="Why trust Farmly Farms" className="relative z-10 w-full">
          <div className="container-main">
            <ul className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-cream-200 bg-cream-50 p-3 shadow-lg shadow-forest-950/10 sm:mt-6 sm:p-4 lg:mt-8 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-cream-200 lg:p-6">
              {trust.map(({ icon, title, sub }, i) => {
                const I = ICONS[icon];
                return (
                  <li key={i} className="flex flex-col items-center gap-2 rounded-xl p-2 text-center sm:flex-row sm:gap-3 sm:text-left lg:justify-center lg:px-4">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream-100 text-forest-800 lg:h-14 lg:w-14">
                      <I className="h-6 w-6 lg:h-7 lg:w-7" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[clamp(0.85rem,0.8rem+0.25vw,1.1rem)] font-semibold leading-snug text-forest-900">{title}</span>
                      <span className="block text-[clamp(0.75rem,0.72rem+0.15vw,0.9rem)] font-medium leading-snug text-ink-muted">{sub}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {visible.map((k, i) => sections[k](i === 0 ? CREAM_50 : SECTION_BG[visible[i - 1]]))}
    </main>
  );
}

/** A round "pure bilona ghee" stamp laid over the purity photo. */
function Seal({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 160 160" width="152" height="152" aria-hidden="true" className={`drop-shadow-lg ${className}`}>
      <defs>
        <path id="seal-ring" d="M80 80 m-58 0 a58 58 0 1 1 116 0 a58 58 0 1 1 -116 0" />
      </defs>
      <circle cx="80" cy="80" r="78" fill="#1e4a28" />
      <circle cx="80" cy="80" r="72" fill="none" stroke="#ebb93a" strokeWidth="1.5" strokeDasharray="2 4" />
      <circle cx="80" cy="80" r="44" fill="none" stroke="#ebb93a" strokeWidth="1.5" />
      <text fill="#f3cf6b" fontSize="13" fontWeight="700" letterSpacing="3.2" fontFamily="var(--font-sans), system-ui, sans-serif">
        <textPath href="#seal-ring">PURE · BILONA · GHEE · FARMLY FARMS ·</textPath>
      </text>
      <text x="80" y="76" textAnchor="middle" fill="#fdfaf3" fontSize="19" fontWeight="700" fontFamily="var(--font-serif), Georgia, serif">
        HAND
      </text>
      <text x="80" y="96" textAnchor="middle" fill="#f3cf6b" fontSize="11" fontWeight="700" letterSpacing="1.5" fontFamily="var(--font-sans), system-ui, sans-serif">
        CHURNED
      </text>
    </svg>
  );
}

/** Numbered steps, used on the home and About pages. */
export function StepList({ steps, connectors = false }: { steps: HomeContent["process"]["steps"]; connectors?: boolean }) {
  return (
    <ol className="mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-6">
      {steps.map(({ icon, title, text }, i) => {
        const I = ICONS[icon];
        return (
          <li key={i} className={`relative flex flex-col items-center text-center ${i === steps.length - 1 && steps.length % 2 === 1 ? "col-span-2 sm:col-span-1" : ""}`}>
            {connectors && i < steps.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute left-[calc(50%+3rem)] right-[calc(-50%+3rem)] top-[2.25rem] hidden border-t-2 border-dashed border-gold-500/60 lg:block"
              />
            )}
            <span className="relative inline-flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full border border-cream-200 bg-cream-50 text-forest-800 shadow-sm lg:h-[5rem] lg:w-[5rem]">
              <I className="h-9 w-9 lg:h-10 lg:w-10" />
              <span className="absolute -left-1 -top-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-forest-800 text-sm font-bold text-cream-50">
                {i + 1}
              </span>
            </span>
            <h3 className="mt-4 text-(length:--text-fluid-h3) font-semibold leading-snug text-forest-900">{title}</h3>
            <p className="mt-1 max-w-[24ch] text-[clamp(0.875rem,0.84rem+0.2vw,1.05rem)] leading-relaxed text-ink-muted">{text}</p>
          </li>
        );
      })}
    </ol>
  );
}

/** The FAQ accordion (home and Contact pages). */
export function FaqList({ faqs, itemClass }: { faqs: ContentSettings["faqs"]; itemClass: string }) {
  return (
    <div className="flex flex-col gap-3">
      {faqs.map((f, i) => (
        <details key={i} name="faq" className={`group rounded-xl border border-cream-200 ${itemClass}`}>
          <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-4 py-4 font-semibold text-forest-900 sm:px-6">
            <span className="text-[clamp(1rem,0.95rem+0.25vw,1.2rem)]">{f.q}</span>
            <PlusIcon className="faq-plus h-5 w-5 shrink-0 text-forest-700 transition-transform" />
          </summary>
          <p className="max-w-[65ch] px-4 pb-5 text-[clamp(0.95rem,0.9rem+0.2vw,1.125rem)] leading-relaxed text-ink sm:px-6">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
