// Layout for product cards. Kept out of product-card.tsx (a client component):
// a plain value imported from a "use client" file reaches a server component
// as a client reference, not as the string, and the grid classes are lost.

/** 2 columns on mobile, 3 on tablet, 4 from laptop up (ECOMMERCE_RESPONSIVE_GUIDELINES.md) */
export const PRODUCT_GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-[clamp(1rem,1.5vw,2rem)]";

export const CARD_IMAGE_SIZES = "(max-width: 640px) 46vw, (max-width: 1024px) 30vw, (max-width: 1920px) 22vw, 520px";
