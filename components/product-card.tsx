import Image from "next/image";
import Link from "next/link";
import { bestValueId, combinedRating, discountPct, formatINR, fullName as nameOf, unitPriceText, type Product } from "@/lib/products";
import { StarIcon } from "./icons";
import { CARD_IMAGE_SIZES } from "./product-grid";
import { ProductActions, WishlistButton } from "./product-controls";
import { Price } from "./ui";

/**
 * A product card. `variants` are jar sizes (one product row each), smallest first;
 * the card shows the first: its photo, price, size and buttons. The shop and the
 * home page pass one size per card; "You may also like" passes a whole kind of ghee.
 * `family` is every size of this ghee (defaults to `variants`): the star rating
 * counts all of them, and the size cheapest per litre gets a "Best Value" badge.
 */
export function ProductCard({
  variants,
  family = variants,
  headingLevel = "h3",
  eager = false,
}: {
  variants: Product[];
  family?: Product[];
  headingLevel?: "h2" | "h3";
  /** above the fold (first row on mobile): load right away */
  eager?: boolean;
}) {
  const p = variants[0];
  const H = headingLevel;
  const href = `/products/${p.slug}`;
  const fullName = nameOf(p);
  const soldOut = p.stock <= 0;
  const fewLeft = !soldOut && p.stock <= p.lowStockAt;
  const off = discountPct(p);
  const perUnit = unitPriceText(p);
  const bestValue = bestValueId(family) === p.id;
  const { rating, count } = combinedRating(family);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-sm transition-shadow [@media(hover:hover)]:hover:shadow-lg">
      <div className="relative aspect-square w-full overflow-hidden bg-cream-100">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
          <Image
            key={p.image}
            src={p.image}
            alt=""
            fill
            sizes={CARD_IMAGE_SIZES}
            loading={eager ? "eager" : undefined}
            className="object-cover object-center transition-transform duration-500 [@media(hover:hover)]:group-hover:scale-105"
          />
        </Link>
        {soldOut ? (
          <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-ink px-2.5 py-1 text-[clamp(0.7rem,0.66rem+0.2vw,0.85rem)] font-bold leading-none text-cream-50 sm:left-3 sm:top-3">
            Sold Out
          </span>
        ) : off > 0 && (
          <span className="pointer-events-none absolute left-2 top-2 hidden rounded-full sm:block bg-forest-800 px-2.5 py-1 text-[clamp(0.7rem,0.66rem+0.2vw,0.85rem)] font-bold leading-none text-cream-50 sm:left-3 sm:top-3">
            {off}% OFF
          </span>
        )}
        {bestValue && (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-gold-400 px-2.5 py-1 text-[clamp(0.7rem,0.66rem+0.2vw,0.85rem)] font-bold leading-none text-forest-950 sm:bottom-3 sm:left-3">
            Best Value
          </span>
        )}
        <WishlistButton slug={p.slug} name={fullName} />
      </div>
      <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-2 sm:px-3 sm:pb-3 3xl:px-4">
        <H className="line-clamp-2 text-[clamp(0.875rem,0.84rem+0.2vw,1.05rem)] font-semibold leading-snug text-forest-900">
          <Link href={href} prefetch className="transition-colors hover:text-forest-700 focus-visible:underline">
            {p.name}
          </Link>
        </H>
        {count > 0 && (
          <p className="mt-1 flex items-center gap-1 text-[clamp(0.75rem,0.72rem+0.15vw,0.9rem)] font-medium text-ink-muted">
            <StarIcon className="size-[1em] shrink-0 text-gold-500" aria-hidden="true" />
            <span className="tabular-nums">
              <span className="sr-only">Rated </span>
              {rating.toFixed(1)}
              <span className="sr-only"> out of 5,</span> ({count}
              <span className="sr-only"> {count === 1 ? "review" : "reviews"}</span>)
            </span>
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 pt-1.5">
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
            <Price value={p.price} className="text-[clamp(1.125rem,1rem+0.45vw,1.5rem)] text-forest-900" />
            {off > 0 && (
              <s className="whitespace-nowrap text-[clamp(0.75rem,0.72rem+0.15vw,0.9rem)] font-medium tabular-nums text-ink-muted">
                <span className="sr-only">MRP </span>
                {formatINR(p.mrp!)}
              </s>
            )}
          </p>
          <p className="whitespace-nowrap text-[clamp(0.8rem,0.76rem+0.15vw,0.95rem)] font-medium text-ink-muted">
            {p.sizeLabel}
            {variants.length > 1 && <span className="sr-only">. Other sizes on the product page.</span>}
          </p>
        </div>
        {perUnit && (
          <p className="text-[clamp(0.75rem,0.72rem+0.15vw,0.9rem)] tabular-nums text-ink-muted">{perUnit}</p>
        )}
        {fewLeft && (
          <p className="mt-1 text-[clamp(0.75rem,0.72rem+0.15vw,0.9rem)] font-semibold text-red-700">Only {p.stock} left</p>
        )}
        <ProductActions product={p} />
      </div>
    </article>
  );
}
