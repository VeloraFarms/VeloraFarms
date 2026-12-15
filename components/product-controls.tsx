"use client";

import { useRouter } from "next/navigation";
import { CartIcon, HeartIcon, MinusIcon, PlusIcon } from "./icons";
import { fullName, maxQty, MAX_QTY, type Product } from "@/lib/products";
import { useDrawer, useStore } from "./store";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500";

export function QtyStepper({
  value,
  onChange,
  label,
  min = 1,
  max = MAX_QTY,
  size = "md",
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  min?: number;
  max?: number;
  size?: "sm" | "md";
}) {
  const btn = `inline-flex ${size === "sm" ? "h-11 w-11" : "h-11 w-11 lg:h-12 lg:w-12"} items-center justify-center rounded-full text-forest-900 transition-colors hover:bg-cream-200 disabled:opacity-40 disabled:hover:bg-transparent ${focusRing}`;
  return (
    <div
      role="group"
      aria-label={`Quantity for ${label}`}
      className="inline-flex items-center rounded-full border border-cream-200 bg-white"
    >
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Decrease quantity of ${label}`}
      >
        <MinusIcon className="h-4 w-4" />
      </button>
      <output aria-live="polite" className="min-w-8 text-center font-semibold tabular-nums text-forest-900">
        {value}
      </output>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Increase quantity of ${label}`}
      >
        <PlusIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

export function WishlistButton({
  slug,
  name,
  variant = "overlay",
}: {
  slug: string;
  name: string;
  variant?: "overlay" | "outline";
}) {
  const { wishlist, toggleWishlist } = useStore();
  const on = wishlist.includes(slug);
  const cls =
    variant === "overlay"
      ? // 44px tap area; the visible circle is smaller on phones
        "group/heart absolute right-0 top-0 h-11 w-11 sm:right-2 sm:top-2"
      : "h-12 w-12 shrink-0 border-2 border-forest-800 hover:bg-cream-100 lg:h-15 lg:w-15";
  return (
    <button
      type="button"
      onClick={() => toggleWishlist(slug)}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
      title={on ? "Remove from wishlist" : "Add to wishlist"}
      className={`z-10 inline-flex items-center justify-center rounded-full text-forest-800 transition-colors ${focusRing} ${cls}`}
    >
      {variant === "overlay" ? (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-cream-50/90 shadow-sm backdrop-blur-sm transition-colors group-hover/heart:bg-white sm:h-10 sm:w-10">
          <HeartIcon className={`h-4 w-4 sm:h-5 sm:w-5 ${on ? "text-red-600" : ""}`} fill={on ? "currentColor" : "none"} />
        </span>
      ) : (
        <HeartIcon className={`h-5 w-5 ${on ? "text-red-600" : ""}`} fill={on ? "currentColor" : "none"} />
      )}
    </button>
  );
}

// A 4-column card at 1024px has ~186px inside, so from lg both labels use a
// smaller fluid size (~12.75px at 1024px, up to 16px) and tighter padding.
const cardBtnText = "text-[clamp(0.875rem,0.82rem+0.2vw,1rem)] lg:text-[clamp(0.78rem,0.45rem+0.55vw,1rem)]";

/**
 * Product card actions on one row: Add to Cart + Buy Now. Add to Cart is an
 * icon on phones and tablets, and "Add to Cart" text from laptops (lg) up.
 */
export function ProductActions({ product }: { product: Product }) {
  const router = useRouter();
  const { cart, addToCart } = useStore();
  const { open } = useDrawer();
  const { slug } = product;
  const name = fullName(product);
  const qty = Math.min(cart[slug] ?? 0, maxQty(product));
  const limit = maxQty(product);

  if (limit === 0) {
    return (
      <p className="mt-2 inline-flex h-11 items-center justify-center rounded-xl border-[1.5px] border-cream-200 bg-cream-100 px-2 text-[clamp(0.875rem,0.82rem+0.2vw,1rem)] font-semibold text-ink-muted sm:rounded-full">
        Out of Stock
      </p>
    );
  }

  return (
    <div className="mt-2 flex items-center gap-1.5 sm:gap-2 lg:gap-1.5 xl:gap-2">
      <button
        type="button"
        onClick={() => {
          if (qty < limit) addToCart(slug);
          open("cart");
        }}
        aria-label={`Add ${name} to cart`}
        title="Add to cart"
        className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-forest-800 text-forest-800 sm:rounded-full sm:border-2 lg:w-auto lg:px-2.5 xl:px-4 ${cardBtnText} lg:font-semibold transition-colors hover:bg-forest-800 hover:text-cream-50 ${focusRing}`}
      >
        <CartIcon className="h-5 w-5 lg:hidden" />
        <span aria-hidden="true" className="hidden whitespace-nowrap lg:inline">
          Add to Cart
        </span>
        {qty > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-[11px] font-bold leading-none text-forest-950">
            {qty}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => {
          if (qty === 0) addToCart(slug);
          router.push("/checkout");
        }}
        aria-label={`Buy ${name} now`}
        className={`inline-flex h-11 min-w-0 flex-1 items-center justify-center rounded-xl bg-gold-400 px-2 ${cardBtnText} font-semibold text-forest-950 sm:rounded-full sm:shadow-sm sm:shadow-gold-600/20 transition-colors hover:bg-gold-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700 sm:px-3 lg:px-2 xl:px-3`}
      >
        <span className="truncate">Buy Now</span>
      </button>
    </div>
  );
}
