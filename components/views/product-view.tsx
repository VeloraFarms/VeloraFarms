import Link from "next/link";
import type { ReactNode } from "react";
import { BuyBox, ProductGallery } from "@/components/product-detail";
import { ProductReviews } from "@/components/product-reviews";
import { ProductCard } from "@/components/product-card";
import { PRODUCT_GRID } from "@/components/product-grid";
import { FlaskIcon, LeafIcon, PlusIcon, TruckIcon, WalletIcon } from "@/components/icons";
import { Breadcrumbs, Price, SectionHeading } from "@/components/ui";
import { GALLERY_EXTRAS, bestValueId, discountPct, formatINR, groupProducts, shippingText, unitPriceText } from "@/lib/products";
import type { DeliverySettings, Product, PublicReview } from "@/lib/types";

/** Photos for a product's gallery: its own photos, then our farm photos. */
export function productImages(p: Product) {
  return [
    ...(p.images.length ? p.images : [p.image]).map((src, i) => ({
      src,
      alt: i === 0 ? `${p.name} ${p.sizeLabel} glass jar` : `${p.name} ${p.sizeLabel}, photo ${i + 1}`,
    })),
    ...GALLERY_EXTRAS,
  ];
}

/**
 * A product page, built only from its props. The storefront renders it with the
 * saved product; the admin preview renders it with the product being edited.
 * `reviewSlot` is the write-a-review box (it needs the login, so the page passes it in).
 */
export function ProductView({
  product: p,
  products,
  delivery,
  reviews,
  reviewSlot,
}: {
  product: Product;
  products: Product[];
  delivery: DeliverySettings;
  reviews: PublicReview[];
  reviewSlot: ReactNode;
}) {
  const shipping = shippingText(delivery);
  const PERKS = [
    { icon: TruckIcon, text: shipping },
    { icon: WalletIcon, text: "Cash on Delivery available" },
    { icon: FlaskIcon, text: "Lab tested for purity" },
    { icon: LeafIcon, text: "No preservatives or additives" },
  ];

  // other sizes of the same ghee (for the size picker)
  const sizes = p.groupId ? products.filter((x) => x.groupId === p.groupId) : [p];
  const off = discountPct(p);
  const perUnit = unitPriceText(p);
  const bestId = bestValueId(sizes);
  // the other kinds of ghee, one card each
  const related = groupProducts(products)
    .filter((g) => !g.variants.some((x) => x.id === p.id || (p.groupId && x.groupId === p.groupId)))
    .slice(0, 3);
  const images = productImages(p);


  const details = [
    {
      title: "Description",
      body: p.description.map((t) => (
        <p key={t.slice(0, 24)} className="max-w-[65ch]">
          {t}
        </p>
      )),
    },
    {
      title: "Key Highlights",
      body: (
        <ul className="flex list-disc flex-col gap-1.5 pl-5">
          {p.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      ),
    },
    {
      title: "Ingredients & Storage",
      body: (
        <>
          <p>
            <strong className="font-semibold text-forest-900">
              Ingredients:
            </strong>{" "}
            {p.ingredients}
          </p>
          <p className="max-w-[65ch]">
            Store in a cool, dry place away from direct sunlight. Always use a
            clean, dry spoon. No need to refrigerate. Please check the
            best-before date printed on the jar.
          </p>
        </>
      ),
    },
    {
      title: "Shipping & Returns",
      body: (
        <p className="max-w-[65ch]">
          {shipping}, with Cash on Delivery available.
          {delivery.estimate ? ` ${delivery.estimate}` : ""} If your jar arrives damaged or you receive the wrong
          product, contact us within 48 hours of delivery. Read our{" "}
          <Link
            href="/shipping-policy"
            className="font-semibold text-forest-700 underline underline-offset-2"
          >
            shipping policy
          </Link>{" "}
          and{" "}
          <Link
            href="/refund-policy"
            className="font-semibold text-forest-700 underline underline-offset-2"
          >
            returns policy
          </Link>
          .
        </p>
      ),
    },
  ];

  return (
    <main className="flex-1">
      <section
        data-section="product"
        aria-labelledby="product-title"
        className="w-full pb-[clamp(2.5rem,4.5vw,4.5rem)] pt-[clamp(1.25rem,2.5vw,2rem)]"
      >
        <div className="container-main">
          <Breadcrumbs
            items={[
              { href: "/", label: "Home" },
              { href: "/shop", label: "Shop" },
              { label: `${p.name} ${p.sizeLabel}` },
            ]}
          />

          <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start 3xl:grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)] 4xl:grid-cols-[minmax(0,0.72fr)_minmax(0,1fr)] lg:gap-x-12 lg:gap-y-6 3xl:gap-x-20">
            <ProductGallery images={images} />

            <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <p className="text-[clamp(0.75rem,0.7rem+0.2vw,0.95rem)] font-semibold uppercase tracking-[0.2em] text-gold-600">
                {p.categoryName ? `${p.categoryName} · ` : ""}Bilona Method
              </p>
              <h1
                id="product-title"
                className="mt-2 text-balance font-serif text-[clamp(2rem,1.4rem+2.1vw,3.75rem)] font-bold leading-[1.1] text-forest-900"
              >
                {p.name}{" "}
                <span className="whitespace-nowrap">{p.sizeLabel}</span>
              </h1>

              <div className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-1">
                <Price
                  value={p.price}
                  className="text-[clamp(2rem,1.5rem+1.6vw,3.125rem)] text-forest-900"
                />
                {off > 0 && (
                  <>
                    <s className="pb-1 text-[clamp(1.05rem,0.95rem+0.5vw,1.5rem)] font-medium tabular-nums text-ink-muted">
                      <span className="sr-only">MRP </span>
                      {formatINR(p.mrp!)}
                    </s>
                    <span className="mb-1 rounded-full bg-forest-800 px-3 py-1 text-[clamp(0.8rem,0.76rem+0.2vw,0.95rem)] font-bold leading-none text-cream-50">
                      {off}% OFF
                    </span>
                  </>
                )}
              </div>
              <p className="mt-2 text-[clamp(0.875rem,0.84rem+0.2vw,1.05rem)] text-ink-muted">
                {off > 0 && (
                  <span className="font-semibold text-forest-700">
                    You save {formatINR(p.mrp! - p.price)} ·{" "}
                  </span>
                )}
                {perUnit && <span className="tabular-nums">{perUnit} · </span>}
                Inclusive of all taxes · {shipping}
              </p>

              <p className="mt-5 max-w-[60ch] text-(length:--text-fluid-lg) leading-relaxed text-ink">
                {p.short}
              </p>

              {sizes.length > 1 && (
                <div className="mt-7">
                  <p id="size-label" className="text-[clamp(1rem,0.95rem+0.2vw,1.2rem)] font-semibold text-forest-900">
                    Size
                  </p>
                  <ul
                    aria-labelledby="size-label"
                    className="mt-2 flex flex-wrap gap-2"
                  >
                    {sizes.map((s) => {
                      const active = s.slug === p.slug;
                      const sUnit = unitPriceText(s);
                      return (
                        <li key={s.slug}>
                          <Link
                            href={`/products/${s.slug}`}
                            aria-current={active ? "page" : undefined}
                            scroll={false}
                            prefetch
                            className={`inline-flex min-h-12 flex-col justify-center rounded-xl border-2 px-4 py-1.5 lg:min-h-16 lg:px-5 lg:py-2 leading-tight transition-colors ${
                              active
                                ? "border-forest-800 bg-forest-800 text-cream-50"
                                : "border-cream-200 bg-white text-forest-900 hover:border-forest-800"
                            }`}
                          >
                            <span className="flex items-center gap-2 font-semibold lg:text-lg">
                              {s.sizeLabel}
                              {s.id === bestId && (
                                <span className="rounded-full bg-gold-400 px-2 py-0.5 text-xs font-bold leading-none text-forest-950">
                                  Best Value
                                </span>
                              )}
                            </span>
                            <span
                              className={`text-sm tabular-nums ${active ? "text-cream-100" : "text-ink-muted"}`}
                            >
                              {s.stock > 0 ? `₹${s.price.toLocaleString("en-IN")}` : "Sold out"}
                            </span>
                            {s.stock > 0 && sUnit && (
                              <span className={`text-xs tabular-nums ${active ? "text-cream-100" : "text-ink-muted"}`}>
                                {sUnit}
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <BuyBox product={p} />

              <ul className="mt-7 grid grid-cols-2 gap-3 rounded-2xl border border-cream-200 bg-cream-100 p-4 lg:gap-4 lg:p-5">
                {PERKS.map(({ icon: I, text }) => (
                  <li
                    key={text}
                    className="flex items-start gap-2.5 text-[clamp(0.85rem,0.8rem+0.25vw,1.125rem)] leading-snug text-ink"
                  >
                    <I className="mt-0.5 h-5 w-5 shrink-0 text-forest-700 lg:h-6 lg:w-6" />
                    {text}
                  </li>
                ))}
              </ul>

              {/* description stays open on the right, next to the buy box */}
              <details open className="mt-7 border-y border-cream-200">
                <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-3 text-[clamp(1.05rem,0.98rem+0.35vw,1.4rem)] font-semibold text-forest-900 lg:min-h-16">
                  {details[0].title}
                  <PlusIcon className="faq-plus h-5 w-5 shrink-0 text-forest-700 transition-transform lg:h-6 lg:w-6" />
                </summary>
                <div className="flex flex-col gap-3 pb-6 text-(length:--text-fluid-base) leading-relaxed text-ink">{details[0].body}</div>
              </details>
            </div>

            {/* the shorter sections sit under the gallery on laptop+, at the end on mobile */}
            <div className="-mt-8 divide-y divide-cream-200 border-b border-cream-200 lg:col-start-1 lg:row-start-2 lg:mt-0 lg:border-t">
              {details.slice(1).map((d) => (
                <details key={d.title}>
                  <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-3 text-[clamp(1.05rem,0.98rem+0.35vw,1.4rem)] font-semibold text-forest-900 lg:min-h-16">
                    {d.title}
                    <PlusIcon className="faq-plus h-5 w-5 shrink-0 text-forest-700 transition-transform lg:h-6 lg:w-6" />
                  </summary>
                  <div className="flex flex-col gap-3 pb-6 text-(length:--text-fluid-base) leading-relaxed text-ink">{d.body}</div>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <ProductReviews productName={p.name} reviews={reviews}>
        {reviewSlot}
      </ProductReviews>

      <section
        data-section="related"
        aria-labelledby="related-title"
        className="section-y w-full bg-cream-100"
      >
        <div className="container-main">
          <SectionHeading
            id="related-title"
            eyebrow="More From Our Farm"
            title="You May Also Like"
          />
          <ul className={`mt-[clamp(2rem,4vw,3rem)] ${PRODUCT_GRID}`}>
            {related.map((g) => (
              <li key={g.key} className="min-w-0">
                <ProductCard variants={g.variants} />
              </li>
            ))}
            <li className="min-w-0">
              <Link
                href="/shop"
                className="flex h-full min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-forest-800/25 bg-cream-50 p-4 text-center transition-colors hover:border-forest-800"
              >
                <span className="font-serif text-(length:--text-fluid-h3) font-bold leading-snug text-forest-900">
                  See the Full Range
                </span>
                <span className="max-w-[22ch] text-[clamp(0.85rem,0.82rem+0.15vw,1rem)] text-ink-muted">
                  Buffalo, A2 cow and A2 Gir cow ghee in 0.5 L, 1 L and 5 L jars
                </span>
                <span className="mt-1 inline-flex min-h-11 items-center rounded-full bg-forest-800 px-5 font-semibold text-cream-50">
                  Shop All
                </span>
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </main>
  );
}
