import type { Metadata } from "next";
import { ShopBrowser } from "@/components/shop-browser";
import { CheckIcon } from "@/components/icons";
import { PageHeader, SectionHeading } from "@/components/ui";
import { TRUST } from "@/lib/content";

export const metadata: Metadata = {
  title: "Shop Ghee",
  description:
    "Shop A2 Desi Cow Ghee and Pure Buffalo Ghee made by the traditional Bilona method. 500 g, 1 kg and 5 kg jars, free shipping across India and Cash on Delivery.",
};

const COMPARE = [
  {
    title: "A2 Desi Cow Ghee",
    points: [
      "From the A2 milk of indigenous desi cows",
      "Golden-yellow colour, grainy texture",
      "Light, nutty aroma",
      "Great for daily cooking, rotis, dal and rice",
    ],
  },
  {
    title: "Pure Buffalo Ghee",
    points: [
      "From the milk of our own buffaloes",
      "Whiter colour, thick and creamy",
      "Rich, full taste with higher fat content",
      "Loved for sweets, halwa, laddoos and parathas",
    ],
  },
];

export default function ShopPage() {
  return (
    <main className="flex-1">
      <PageHeader
        crumbs={[{ href: "/", label: "Home" }, { label: "Shop" }]}
        eyebrow="Our Collection"
        title="Shop Pure Bilona Ghee"
        sub="Hand-churned A2 cow ghee and buffalo ghee from our own farm in Kemthal, Aligarh. Free shipping on every order."
      />

      <section aria-label="Products" className="section-y w-full">
        <div className="container-main">
          <ShopBrowser />
        </div>
      </section>

      <section aria-label="Why Velora Farms" className="w-full border-y border-cream-200 bg-cream-100">
        <ul className="container-main grid grid-cols-2 gap-x-3 gap-y-6 py-8 lg:grid-cols-4">
          {TRUST.map(({ icon: I, title, sub }) => (
            <li key={title} className="flex flex-col items-center gap-2 text-center sm:flex-row sm:gap-3 sm:text-left lg:justify-center">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cream-50 text-forest-800">
                <I className="h-6 w-6" />
              </span>
              <span>
                <span className="block font-semibold leading-snug text-forest-900">{title}</span>
                <span className="block text-[clamp(0.85rem,0.82rem+0.15vw,0.975rem)] leading-snug text-ink-muted">{sub}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="compare-title" className="section-y w-full">
        <div className="container-main">
          <SectionHeading
            id="compare-title"
            eyebrow="Which One To Choose"
            title="Cow Ghee or Buffalo Ghee?"
            sub="Both are made with the same Bilona method on our farm. Here is how they differ."
          />
          <div className="mx-auto mt-[clamp(2rem,4vw,3rem)] grid max-w-5xl gap-4 sm:grid-cols-2 lg:gap-6">
            {COMPARE.map((c) => (
              <div key={c.title} className="rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
                <h3 className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">{c.title}</h3>
                <ul className="mt-4 flex flex-col gap-3">
                  {c.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-3 leading-snug text-ink">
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
    </main>
  );
}
