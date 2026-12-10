import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CowIcon, FlaskIcon, HeartIcon, PinIcon, SproutIcon, ChurnIcon } from "@/components/icons";
import { Breadcrumbs, Eyebrow, SectionHeading, btnGold, btnOutlineLight } from "@/components/ui";
import { STEPS, type Icon } from "@/lib/content";

export const metadata: Metadata = {
  title: "About Us & Our Farm",
  description:
    "Velora Farms is a family-owned farm in Kemthal, Aligarh, raising indigenous cows and buffaloes and making pure ghee by the traditional Bilona method.",
  alternates: { canonical: "/about" },
};

const VALUES: { icon: Icon; title: string; text: string }[] = [
  {
    icon: CowIcon,
    title: "Our Own Animals",
    text: "Indigenous desi cows and buffaloes raised on our farm, so we know where every drop of milk comes from.",
  },
  {
    icon: SproutIcon,
    title: "Natural Feed",
    text: "Our animals are fed naturally and cared for the traditional way, with plenty of space and attention.",
  },
  {
    icon: ChurnIcon,
    title: "The Bilona Way",
    text: "Milk is set into curd and hand-churned to get makkhan, never made directly from cream.",
  },
  {
    icon: FlaskIcon,
    title: "Lab Tested",
    text: "Every batch is tested for purity and quality before it is packed in glass jars.",
  },
];

export default function AboutPage() {
  return (
    <main className="flex-1">
      {/* ---------- hero */}
      <section aria-labelledby="about-title" className="relative w-full overflow-hidden bg-forest-900 text-cream-50">
        <div className="container-main grid items-center gap-8 py-[clamp(2rem,4.5vw,4.5rem)] lg:grid-cols-2 lg:gap-16">
          <div>
            <Breadcrumbs light items={[{ href: "/", label: "Home" }, { label: "About Us" }]} />
            <div className="mt-5">
              <Eyebrow light>Our Story</Eyebrow>
            </div>
            <h1
              id="about-title"
              className="mt-2 max-w-[18ch] text-balance font-serif text-(length:--text-fluid-h1) font-semibold italic leading-[1.08] text-gold-300"
            >
              From Our Farm to Your Family
            </h1>
            <p className="mt-5 max-w-[58ch] text-(length:--text-fluid-base) leading-relaxed text-cream-100">
              Velora Farms is a family-owned farm in Kemthal, Aligarh. We raise indigenous cows and buffaloes with care,
              feed them naturally and make our ghee the way it has been made in Indian homes for generations: slowly, by
              hand, with nothing added.
            </p>
            <p className="mt-4 flex items-center gap-2 font-medium text-cream-50">
              <PinIcon className="h-5 w-5 text-gold-300" /> Kemthal, Aligarh, Uttar Pradesh
            </p>
          </div>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-2xl shadow-black/30">
            <Image
              src="/images/farm-cows.png"
              alt="Indigenous Gir cow with her calf on green grass in front of the brick cattle shed at Velora Farms"
              fill
              preload
              sizes="(max-width: 1024px) 92vw, 46vw"
              className="object-cover object-center"
            />
          </div>
        </div>
      </section>

      {/* ---------- values */}
      <section aria-labelledby="values-title" className="section-y w-full">
        <div className="container-main">
          <SectionHeading
            id="values-title"
            eyebrow="What We Stand For"
            title="Pure Ghee Starts at the Farm"
            sub="We look after every step ourselves, from the animals to the jar."
          />
          <ul className="mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
            {VALUES.map(({ icon: I, title, text }) => (
              <li key={title} className="flex h-full flex-col rounded-2xl border border-cream-200 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-cream-100 text-forest-800 lg:h-14 lg:w-14">
                  <I className="h-6 w-6 lg:h-7 lg:w-7" />
                </span>
                <h3 className="mt-4 text-(length:--text-fluid-lg) font-semibold leading-snug text-forest-900">{title}</h3>
                <p className="mt-1.5 text-[clamp(0.875rem,0.84rem+0.2vw,1.05rem)] leading-relaxed text-ink-muted">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- why bilona */}
      <section aria-labelledby="bilona-why" className="section-y w-full bg-cream-100">
        <div className="container-main grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-xl shadow-forest-950/15">
            <Image
              src="/images/bilona-churning.png"
              alt="Hands with red bangles pulling a rope to churn curd in a clay pot with a wooden bilona"
              fill
              sizes="(max-width: 1024px) 92vw, 46vw"
              className="object-cover object-center"
            />
          </div>
          <div>
            <Eyebrow>Our Tradition</Eyebrow>
            <h2 id="bilona-why" className="mt-2 max-w-[20ch] font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900">
              Why We Still Churn by Hand
            </h2>
            <div className="mt-4 flex flex-col gap-4 text-(length:--text-fluid-base) leading-relaxed text-ink">
              <p className="max-w-[60ch]">
                Most ghee in the market is made by heating cream or malai in big machines. It is quick, but it is not how
                our grandmothers made ghee.
              </p>
              <p className="max-w-[60ch]">
                We follow the Bilona method. Whole milk is first set into curd, the curd is churned with a wooden
                bilona to separate fresh makkhan, and the makkhan is slowly heated on a low flame. It takes more time and
                more milk, and it gives ghee its grainy texture, golden colour and rich aroma.
              </p>
            </div>
            <p className="mt-6 flex items-center gap-2 font-semibold text-forest-800">
              <HeartIcon className="h-5 w-5 text-gold-600" /> Made in small batches, with care
            </p>
          </div>
        </div>
      </section>

      {/* ---------- process */}
      <section aria-labelledby="process-title" className="section-y w-full">
        <div className="container-main">
          <SectionHeading id="process-title" eyebrow="The Bilona Process" title="Our 5-Step Traditional Method" />
          <ol className="mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-6">
            {STEPS.map(({ icon: I, title, text }, i) => (
              <li
                key={title}
                className={`flex flex-col items-center text-center ${i === STEPS.length - 1 ? "col-span-2 sm:col-span-1" : ""}`}
              >
                <span className="relative inline-flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full border border-cream-200 bg-cream-100 text-forest-800 lg:h-20 lg:w-20">
                  <I className="h-9 w-9 lg:h-10 lg:w-10" />
                  <span className="absolute -left-1 -top-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-forest-800 text-sm font-bold text-cream-50">
                    {i + 1}
                  </span>
                </span>
                <h3 className="mt-4 text-(length:--text-fluid-h3) font-semibold leading-snug text-forest-900">{title}</h3>
                <p className="mt-1 max-w-[24ch] text-[clamp(0.875rem,0.84rem+0.2vw,1.05rem)] leading-relaxed text-ink-muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- cta */}
      <section aria-labelledby="about-cta" className="w-full bg-forest-800 text-cream-50">
        <div className="container-main flex flex-col items-center gap-5 py-[clamp(2.5rem,5vw,4.5rem)] text-center">
          <h2 id="about-cta" className="max-w-[22ch] text-balance font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-gold-300">
            Taste the Difference of Real Bilona Ghee
          </h2>
          <p className="max-w-[50ch] text-(length:--text-fluid-base) text-cream-100">
            Start with our 500 g trial pack. Free shipping and Cash on Delivery on every order.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/shop" className={btnGold}>
              Shop Ghee
            </Link>
            <Link href="/contact" className={btnOutlineLight}>
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
