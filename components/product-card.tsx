import Image from "next/image";
import Link from "next/link";
import { discountPct, formatINR, fullName as nameOf, type Product } from "@/lib/products";
import { ProductActions, WishlistButton } from "./product-controls";
import { Price } from "./ui";

export const PRODUCT_GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-[clamp(1rem,1.5vw,2rem)]";

export const CARD_IMAGE_SIZES = "(max-width: 640px) 46vw, (max-width: 1024px) 30vw, (max-width: 1920px) 22vw, 520px";

export function ProductCard({
  product: p,
  headingLevel = "h3",
  eager = false,
}: {
  product: Product;
  headingLevel?: "h2" | "h3";
  /** above the fold (first row on mobile): load right away */
  eager?: boolean;
}) {
  const H = headingLevel;
  const href = `/products/${p.slug}`;
  const fullName = nameOf(p);
  const soldOut = p.stock <= 0;
  const fewLeft = !soldOut && p.stock <= p.lowStockAt;
  const off = discountPct(p);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-sm transition-shadow [@media(hover:hover)]:hover:shadow-lg">
      <div className="relative aspect-square w-full overflow-hidden bg-cream-100">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
          <Image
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
        <WishlistButton slug={p.slug} name={fullName} />
      </div>
      <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-2 text-center sm:px-3 sm:pb-3 lg:px-4 lg:pb-3.5 lg:pt-2.5">
        <H className="line-clamp-2 text-[clamp(0.875rem,0.82rem+0.3vw,1.125rem)] font-semibold leading-snug text-forest-900">
          <Link href={href} prefetch className="transition-colors hover:text-forest-700 focus-visible:underline">
            {p.name}
            <span className="block font-medium text-ink-muted">{p.size}</span>
          </Link>
        </H>
        <div className="mt-auto pt-2">
          <p className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-0.5">
            <Price value={p.price} className="text-[clamp(1.25rem,1.05rem+0.75vw,1.75rem)] text-forest-900" />
            {off > 0 && (
              <s className="whitespace-nowrap text-[clamp(0.8rem,0.74rem+0.3vw,1.05rem)] font-medium tabular-nums text-ink-muted">
                <span className="sr-only">MRP </span>
                {formatINR(p.mrp!)}
              </s>
            )}
          </p>
          {fewLeft && (
            <p className="mt-1 text-[clamp(0.75rem,0.72rem+0.15vw,0.9rem)] font-semibold text-red-700">Only {p.stock} left</p>
          )}
        </div>
        <ProductActions product={p} />
      </div>
    </article>
  );
}
