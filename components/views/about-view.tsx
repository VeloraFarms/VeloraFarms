import Image from "next/image";
import Link from "next/link";
import { ICONS } from "@/components/icon-map";
import { HeartIcon, PinIcon } from "@/components/icons";
import { Breadcrumbs, Eyebrow, SectionHeading, btnGold, btnOutlineLight } from "@/components/ui";
import type { AboutContent, HomeContent } from "@/lib/types";
import { StepList } from "./home-view";

/** The About page, built only from its props (storefront and admin preview). */
export function AboutView({ about, steps }: { about: AboutContent; steps: HomeContent["process"]["steps"] }) {
  const { hero, values, story, process, cta } = about;
  return (
    <main className="flex-1">
      <section data-section="hero" aria-labelledby="about-title" className="relative w-full overflow-hidden bg-forest-900 text-cream-50">
        <div className="container-main grid items-center gap-8 py-[clamp(2rem,4.5vw,4.5rem)] lg:grid-cols-2 lg:gap-16">
          <div>
            <Breadcrumbs light items={[{ href: "/", label: "Home" }, { label: "About Us" }]} />
            {hero.eyebrow && (
              <div className="mt-5">
                <Eyebrow light>{hero.eyebrow}</Eyebrow>
              </div>
            )}
            <h1
              id="about-title"
              className="mt-2 max-w-[18ch] text-balance font-serif text-(length:--text-fluid-h1) font-semibold italic leading-[1.08] text-gold-300"
            >
              {hero.title}
            </h1>
            {hero.text && <p className="mt-5 max-w-[58ch] text-(length:--text-fluid-base) leading-relaxed text-cream-100">{hero.text}</p>}
            {hero.location && (
              <p className="mt-4 flex items-center gap-2 font-medium text-cream-50">
                <PinIcon className="h-5 w-5 text-gold-300" /> {hero.location}
              </p>
            )}
          </div>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-2xl shadow-black/30">
            <Image src={hero.image} alt={hero.imageAlt} fill preload sizes="(max-width: 1024px) 92vw, 46vw" className="object-cover object-center" />
          </div>
        </div>
      </section>

      {values.show && values.items.length > 0 && (
        <section data-section="values" aria-labelledby="values-title" className="section-y w-full">
          <div className="container-main">
            <SectionHeading id="values-title" eyebrow={values.eyebrow} title={values.title} sub={values.sub || undefined} />
            <ul className="mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
              {values.items.map(({ icon, title, text }, i) => {
                const I = ICONS[icon];
                return (
                  <li
                    key={i}
                    className={`flex h-full flex-col rounded-2xl border border-cream-200 bg-white p-4 shadow-sm sm:p-5 lg:p-6 ${
                      values.items.length % 2 === 1 && i === values.items.length - 1 ? "col-span-2 lg:col-span-1" : ""
                    }`}
                  >
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-cream-100 text-forest-800 lg:h-14 lg:w-14">
                      <I className="h-6 w-6 lg:h-7 lg:w-7" />
                    </span>
                    <h3 className="mt-4 text-(length:--text-fluid-lg) font-semibold leading-snug text-forest-900">{title}</h3>
                    <p className="mt-1.5 text-[clamp(0.875rem,0.84rem+0.2vw,1.05rem)] leading-relaxed text-ink-muted">{text}</p>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {story.show && (
        <section data-section="story" aria-labelledby="bilona-why" className="section-y w-full bg-cream-100">
          <div className="container-main grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-xl shadow-forest-950/15">
              <Image src={story.image} alt={story.imageAlt} fill sizes="(max-width: 1024px) 92vw, 46vw" className="object-cover object-center" />
            </div>
            <div>
              {story.eyebrow && <Eyebrow>{story.eyebrow}</Eyebrow>}
              <h2 id="bilona-why" className="mt-2 max-w-[20ch] font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900">
                {story.title}
              </h2>
              <div className="mt-4 flex flex-col gap-4 text-(length:--text-fluid-base) leading-relaxed text-ink">
                {story.text
                  .split(/\n\s*\n/)
                  .filter(Boolean)
                  .map((p, i) => (
                    <p key={i} className="max-w-[60ch]">
                      {p}
                    </p>
                  ))}
              </div>
              {story.note && (
                <p className="mt-6 flex items-center gap-2 font-semibold text-forest-800">
                  <HeartIcon className="h-5 w-5 text-gold-600" /> {story.note}
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {process.show && steps.length > 0 && (
        <section data-section="process" aria-labelledby="process-title" className="section-y w-full">
          <div className="container-main">
            <SectionHeading id="process-title" eyebrow={process.eyebrow} title={process.title} />
            <StepList steps={steps} />
          </div>
        </section>
      )}

      {cta.show && (
        <section data-section="cta" aria-labelledby="about-cta" className="w-full bg-forest-800 text-cream-50">
          <div className="container-main flex flex-col items-center gap-5 py-[clamp(2.5rem,5vw,4.5rem)] text-center">
            <h2 id="about-cta" className="max-w-[22ch] text-balance font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-gold-300">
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
