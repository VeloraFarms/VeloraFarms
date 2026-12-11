import Image from "next/image";
import Link from "next/link";
import { ArtPicture } from "@/components/art-picture";
import { TestimonialSlider, type Testimonial } from "@/components/testimonials";
import { PRODUCT_GRID, ProductCard } from "@/components/product-card";
import { Eyebrow, SectionHeading, btnGold, btnOutline, btnOutlineLight } from "@/components/ui";
import { FAQS, STEPS, TRUST, type Icon } from "@/lib/content";
import { PRODUCTS } from "@/lib/products";
import {
  BoltIcon,
  BowlIcon,
  BrainIcon,
  ChurnIcon,
  CowIcon,
  FlameIcon,
  HeartIcon,
  LotusIcon,
  PinIcon,
  PlusIcon,
  ShieldIcon,
  SproutIcon,
} from "@/components/icons";

/* ------------------------------------------------------------------ data */

const BENEFITS: { icon: Icon; label: string }[] = [
  { icon: ShieldIcon, label: "Supports Digestion" },
  { icon: HeartIcon, label: "Source of Healthy Fats" },
  { icon: BoltIcon, label: "Boosts Immunity" },
  { icon: BrainIcon, label: "Good for Brain Health" },
  { icon: SproutIcon, label: "Everyday Cooking" },
  { icon: LotusIcon, label: "Traditional Nourishment" },
];

const BILONA_POINTS: { icon: Icon; title: string; text: string }[] = [
  { icon: BowlIcon, title: "Made from curd, not cream", text: "Whole milk is first set into curd, the traditional way." },
  { icon: ChurnIcon, title: "Hand-churned with a wooden bilona", text: "The curd is churned slowly to separate fresh makkhan." },
  { icon: FlameIcon, title: "Slow-cooked on a low flame", text: "Butter is gently heated for a rich aroma and golden colour." },
];

const FARM_FACTS: { icon: Icon; title: string; text: string }[] = [
  { icon: CowIcon, title: "Desi Cows & Buffaloes", text: "Indigenous breeds, raised with care" },
  { icon: PinIcon, title: "Kemthal, Aligarh", text: "Our own family-owned farm" },
  { icon: SproutIcon, title: "Natural Feed", text: "Fed naturally, the traditional way" },
];

// TODO: PLACEHOLDER reviews from the design mockup. Replace with real customer reviews
// (with their permission) before launch; do not ship made-up reviews.
const TESTIMONIALS: Testimonial[] = [
  {
    name: "Amit Sharma",
    text: "The aroma and taste of Velora Farms ghee is simply amazing. It feels genuine and very close to the ghee we used to have at home.",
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
    text: "Ordered the 5 kg jar for the family. Delivery was quick, the jar was well packed and the ghee smells wonderful.",
  },
  {
    name: "Anjali Mishra",
    text: "You can see the grainy texture of real Bilona ghee. Cash on Delivery made it easy to try for the first time.",
  },
];

/* ------------------------------------------------------------------ page */

export default function Home() {
  return (
    <>
      <main id="home" className="flex-1">
        {/* ============================ HERO ============================ */}
        <section aria-labelledby="hero-title" className="relative w-full overflow-hidden bg-forest-900">
          <div className="relative aspect-[9/16] w-full md:aspect-[4/3] lg:aspect-[16/9]">
            <ArtPicture
              eager
              alt="Jar of Velora Farms ghee on a wooden stump with a bowl of white butter, cows grazing on a green farm at sunrise"
              desktop={{ src: "/images/hero-desktop.png", width: 1672, height: 941 }}
              mobile={{ src: "/images/hero-mobile.png", width: 941, height: 1672 }}
              className="md:object-[80%_center] lg:object-center"
            />
            {/* readability overlays */}
            <div className="absolute inset-0 bg-gradient-to-b from-forest-950/75 via-forest-950/35 to-transparent md:bg-gradient-to-r md:from-forest-950/80 md:via-forest-950/40 md:to-transparent" />

            <div className="absolute inset-0">
              <div className="container-main flex h-full flex-col pt-[clamp(1.25rem,6vw,3rem)] md:justify-center md:pt-0 lg:pb-16">
                <div className="max-w-[34rem] text-cream-50 md:max-w-[52%] lg:max-w-[46%]">
                  <p className="text-[clamp(0.7rem,0.65rem+0.25vw,0.95rem)] font-semibold uppercase tracking-[0.16em] text-gold-300 sm:tracking-[0.25em]">
                    Farm Fresh · Traditional · Nutritious
                  </p>
                  <h1
                    id="hero-title"
                    className="mt-3 font-serif text-(length:--text-fluid-h1) font-semibold italic leading-[1.08] text-gold-300 drop-shadow"
                  >
                    Pure Ghee,
                    <br />
                    The Traditional Way
                  </h1>
                  <p className="mt-4 max-w-[46ch] text-(length:--text-fluid-base) leading-relaxed text-cream-50">
                    Handcrafted A2 Bilona Cow &amp; Buffalo Ghee from our own farm
                    <span className="hidden sm:inline">
                      , made using age-old traditions for unmatched purity, aroma and nutrition
                    </span>
                    .
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link href="/shop" className={btnGold}>
                      Shop Ghee
                    </Link>
                    <Link href="#our-farm" className={btnOutlineLight}>
                      Our Farm
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================= TRUST STRIP ========================= */}
        <section aria-label="Why trust Velora Farms" className="relative z-10 w-full">
          <div className="container-main">
            <ul className="mt-4 grid grid-cols-2 gap-3 rounded-2xl sm:mt-6 lg:mt-8 border border-cream-200 bg-cream-50 p-3 shadow-lg shadow-forest-950/10 sm:p-4 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-cream-200 lg:p-6">
              {TRUST.map(({ icon: I, title, sub }) => (
                <li
                  key={title}
                  className="flex flex-col items-center gap-2 rounded-xl p-2 text-center sm:flex-row sm:gap-3 sm:text-left lg:justify-center lg:px-4"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cream-100 text-forest-800 lg:h-14 lg:w-14">
                    <I className="h-6 w-6 lg:h-7 lg:w-7" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[clamp(0.85rem,0.8rem+0.25vw,1.1rem)] font-semibold leading-snug text-forest-900">
                      {title}
                    </span>
                    <span className="block text-[clamp(0.75rem,0.72rem+0.15vw,0.9rem)] font-medium leading-snug text-ink-muted">
                      {sub}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* =========================== PRODUCTS ========================== */}
        <section id="ghee" aria-labelledby="ghee-title" className="section-y w-full">
          <div className="container-main">
            <SectionHeading
              id="ghee-title"
              eyebrow="Our Collection"
              title="Our Ghee Range"
              sub="Pure, nutritious and traditionally made ghee for a healthier lifestyle."
            />

            <ul className={`mt-[clamp(2rem,4vw,3.5rem)] ${PRODUCT_GRID}`}>
              {PRODUCTS.map((p) => (
                <li key={p.slug} className="min-w-0">
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
            <div className="mt-[clamp(1.75rem,3vw,2.5rem)] flex justify-center">
              <Link href="/shop" className={btnOutline}>
                View All Products
              </Link>
            </div>
          </div>
        </section>

        {/* ======================= ART OF BILONA ========================= */}
        <section id="about" aria-labelledby="bilona-title" className="section-y w-full bg-forest-900 text-cream-50">
          <div className="container-main grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-2xl shadow-black/30">
              <Image
                src="/images/bilona-churning.png"
                alt="Hands with red bangles pulling a rope to churn curd in a clay pot with a wooden bilona"
                fill
                sizes="(max-width: 1024px) 92vw, 46vw"
                className="object-cover object-center"
              />
            </div>
            <div>
              <Eyebrow light>Our Tradition</Eyebrow>
              <h2
                id="bilona-title"
                className="mt-2 font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-gold-300"
              >
                The Art of Bilona
              </h2>
              <div className="mt-5 border-l-2 border-gold-400/70 pl-5">
                <p className="max-w-[60ch] text-(length:--text-fluid-base) leading-relaxed text-cream-100">
                  A time-honoured method passed down through generations. We culture fresh milk into curd, hand-churn it
                  to extract butter, and then slowly heat it to make pure, aromatic ghee with its natural flavour and
                  golden richness.
                </p>
              </div>
              <ul className="mt-8 flex flex-col gap-5">
                {BILONA_POINTS.map(({ icon: I, title, text }) => (
                  <li key={title} className="flex items-start gap-4">
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest-800 text-gold-300 ring-1 ring-gold-400/30 lg:h-14 lg:w-14">
                      <I className="h-6 w-6 lg:h-7 lg:w-7" />
                    </span>
                    <span>
                      <span className="block text-(length:--text-fluid-lg) font-semibold leading-snug text-cream-50">
                        {title}
                      </span>
                      <span className="mt-0.5 block text-[clamp(0.9rem,0.86rem+0.2vw,1.05rem)] leading-relaxed text-cream-100/90">
                        {text}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ========================= 5 STEP PROCESS ====================== */}
        <section aria-labelledby="process-title" className="relative w-full bg-cream-100">
          <div className="container-main section-y">
            <div className="text-center">
              <Eyebrow>The Bilona Process</Eyebrow>
              <h2
                id="process-title"
                className="mt-2 text-balance font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900"
              >
                Our 5-Step Traditional Method
              </h2>
            </div>

            <ol className="mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-6">
              {STEPS.map(({ icon: I, title, text }, i) => (
                <li
                  key={title}
                  className={`relative flex flex-col items-center text-center ${
                    i === STEPS.length - 1 ? "col-span-2 sm:col-span-1" : ""
                  }`}
                >
                  {/* dotted connector (desktop) */}
                  {i < STEPS.length - 1 && (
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
                  <p className="mt-1 max-w-[24ch] text-[clamp(0.875rem,0.84rem+0.2vw,1.05rem)] leading-relaxed text-ink-muted">
                    {text}
                  </p>
                </li>
              ))}
            </ol>
          </div>

        </section>

        {/* ============================ BENEFITS ========================= */}
        <section id="benefits" aria-labelledby="benefits-title" className="w-full bg-forest-800 text-cream-50">
          {/* Rolling hills. Lives inside the green band and is painted solid on both edges
              (cream-100 on top = section above, forest-800 at the bottom = this band), so there
              is no seam between sections at any zoom level. */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="block h-[clamp(40px,6vw,110px)] w-full overflow-visible"
          >
            {/* Cream sky starts 2 units above the box (covers the sub-pixel top row) and stops
                inside the hills, so only the dark band reaches the bottom edge. */}
            <rect y="-2" width="1440" height="100" fill="#f8f1e2" />
            <path d="M0 70 C 240 10, 420 110, 720 60 S 1200 20, 1440 70 V120 H0Z" fill="#8daa89" />
            <path d="M0 95 C 300 45, 520 120, 820 85 S 1260 55, 1440 90 V122 H0Z" fill="#1e4a28" />
          </svg>
          <div className="container-main pb-[clamp(2.5rem,4.5vw,4.5rem)] pt-[clamp(1rem,2.5vw,2.5rem)]">
            <div className="text-center">
              <Eyebrow light>Why Velora Farms Ghee?</Eyebrow>
              <h2
                id="benefits-title"
                className="mt-2 font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-cream-50"
              >
                More Than Just Ghee
              </h2>
            </div>
            <ul className="mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-6 lg:gap-0 lg:divide-x lg:divide-cream-50/15">
              {BENEFITS.map(({ icon: I, label }) => (
                <li key={label} className="flex flex-col items-center px-2 text-center">
                  <I className="h-[clamp(2.25rem,1.8rem+1.5vw,3.25rem)] w-auto text-gold-300" strokeWidth={1.4} />
                  <span className="mt-3 max-w-[14ch] text-[clamp(0.9rem,0.85rem+0.25vw,1.15rem)] font-medium leading-snug">
                    {label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ============================ OUR FARM ========================= */}
        <section id="our-farm" aria-labelledby="farm-title" className="section-y w-full">
          <div className="container-main grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="order-2 lg:order-1">
              <Eyebrow>Our Farm</Eyebrow>
              <h2
                id="farm-title"
                className="mt-2 max-w-[18ch] font-serif text-(length:--text-fluid-h2) font-bold leading-tight text-forest-900"
              >
                From Our Farm to Your Family
              </h2>
              <p className="mt-4 max-w-[60ch] text-(length:--text-fluid-base) leading-relaxed text-ink">
                Velora Farms is a family-owned farm in Kemthal, Aligarh, where we raise indigenous cows and buffaloes with
                care, feed them naturally and follow traditional practices to bring you pure, authentic ghee.
              </p>
              <ul className="mt-7 grid gap-4 sm:grid-cols-3">
                {FARM_FACTS.map(({ icon: I, title, text }) => (
                  <li
                    key={title}
                    className="flex items-start gap-3 rounded-xl border border-cream-200 bg-cream-100 p-4 sm:flex-col sm:gap-2"
                  >
                    <I className="h-8 w-8 shrink-0 text-forest-700" />
                    <span>
                      <span className="block font-semibold leading-snug text-forest-900">{title}</span>
                      <span className="mt-0.5 block text-[clamp(0.85rem,0.82rem+0.15vw,0.975rem)] leading-snug text-ink-muted">
                        {text}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <Link href="/about" className={`${btnGold} mt-7`}>
                Know Our Farm
              </Link>
            </div>
            <div className="relative order-1 aspect-[4/3] w-full overflow-hidden rounded-2xl shadow-xl shadow-forest-950/15 lg:order-2">
              <Image
                src="/images/farm-cows.png"
                alt="Indigenous Gir cow with her calf on green grass in front of the brick cattle shed at Velora Farms"
                fill
                sizes="(max-width: 1024px) 92vw, 46vw"
                className="object-cover object-center"
              />
            </div>
          </div>
        </section>

        {/* ========================== TESTIMONIALS ======================= */}
        <section aria-labelledby="reviews-title" className="w-full bg-cream-100 section-y">
          <div className="container-main">
            <SectionHeading id="reviews-title" eyebrow="Testimonials" title="What Our Customers Say" />
            <div className="mt-[clamp(2rem,4vw,3rem)]">
              <TestimonialSlider items={TESTIMONIALS} />
            </div>
          </div>
        </section>

        {/* ============================== FAQ ============================ */}
        <section aria-labelledby="faq-title" className="section-y w-full">
          <div className="container-main">
            <SectionHeading
              id="faq-title"
              eyebrow="FAQs"
              title="Got Questions? We've Got Answers"
              sub="Everything you need to know about our Bilona ghee, storage and delivery."
            />
          </div>
          <div className="container-main mt-[clamp(2rem,4vw,3rem)] grid items-center gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-14">
            <div>
              <div className="flex flex-col gap-3">
                {FAQS.map((f) => (
                  <details
                    key={f.q}
                    name="faq"
                    className="group rounded-xl border border-cream-200 bg-cream-100/70 open:bg-cream-100"
                  >
                    <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-4 py-4 font-semibold text-forest-900 sm:px-6">
                      <span className="text-[clamp(1rem,0.95rem+0.25vw,1.2rem)]">{f.q}</span>
                      <PlusIcon className="faq-plus h-5 w-5 shrink-0 text-forest-700 transition-transform" />
                    </summary>
                    <p className="max-w-[65ch] px-4 pb-5 text-[clamp(0.95rem,0.9rem+0.2vw,1.125rem)] leading-relaxed text-ink sm:px-6">
                      {f.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
            <div className="relative mx-auto hidden aspect-square w-full max-w-[440px] overflow-hidden rounded-2xl md:block">
              <Image
                src="/images/ghee-pour.png"
                alt="Wooden spoon pouring golden ghee into a wooden bowl"
                fill
                sizes="440px"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        {/* ============================== CTA ============================ */}
        <section aria-labelledby="cta-title" className="w-full">
          {/* full-bleed: 9:16 mobile, 16:9 tablet, 21:9 laptop+ (jar sits in 18-88% of the height, so 21:9 keeps it whole) */}
          <div className="relative aspect-[9/16] w-full overflow-hidden bg-forest-900 md:aspect-[16/9] lg:aspect-[21/9]">
            <ArtPicture
              alt="Jar of Velora Farms ghee with a bowl of white butter on a wooden table, green farm in the background"
              desktop={{ src: "/images/cta-desktop.png", width: 1672, height: 941 }}
              mobile={{ src: "/images/cta-mobile.png", width: 941, height: 1672 }}
              sizes="100vw"
              className="lg:object-[50%_60%]"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-forest-950/85 via-forest-950/35 to-transparent md:bg-gradient-to-l md:from-forest-950/90 md:via-forest-950/55 md:to-transparent" />
            <div className="absolute inset-0">
              <div className="container-main flex h-full flex-col items-center pt-[clamp(2rem,9vw,3.5rem)] text-center md:items-end md:justify-center md:pt-0 md:text-left">
                <div className="max-w-[30rem] md:w-[44%] md:max-w-[36rem]">
                  <p className="text-[clamp(0.8rem,0.75rem+0.3vw,1.1rem)] font-semibold uppercase tracking-[0.35em] text-cream-100">
                    Bring Home
                  </p>
                  <h2
                    id="cta-title"
                    className="mt-1 font-serif text-(length:--text-fluid-h2) font-bold uppercase leading-tight text-gold-300"
                  >
                    The Goodness
                  </h2>
                  <p className="mt-3 max-w-[40ch] text-(length:--text-fluid-base) leading-relaxed text-cream-50">
                    Experience the purity of traditionally made A2 Cow &amp; Buffalo Ghee from Velora Farms.
                  </p>
                  <Link href="/shop" className={`${btnGold} mt-6`}>
                    Shop Now
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

    </>
  );
}
