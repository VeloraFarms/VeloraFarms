"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formatINR, maxQty, type Product } from "@/lib/products";
import { ExpandIcon } from "./icons";
import { Lightbox } from "./lightbox";
import { QtyStepper, WishlistButton } from "./product-controls";
import { useDrawer, useStore } from "./store";
import { Price, btnForest, btnGold } from "./ui";

export type GalleryImage = { src: string; alt: string };

export function ProductGallery({ images }: { images: GalleryImage[] }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const paneRef = useRef<HTMLSpanElement>(null);
  const current = images[index];
  return (
    <div>
      <button
        type="button"
        onClick={() => setZoom(true)}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" || !paneRef.current) return;
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * 100;
          const y = ((e.clientY - r.top) / r.height) * 100;
          paneRef.current.style.transformOrigin = `${x}% ${y}%`;
        }}
        aria-label={`View image ${index + 1} of ${images.length} full screen`}
        className="zoom-host group relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-2xl border border-cream-200 bg-cream-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
      >
        {/* hover zoom (mouse only): the pane scales 2x around the cursor, see .zoom-host in globals.css */}
        <span ref={paneRef} className="zoom-pane absolute inset-0 block">
          {/* contain: lifestyle shots are 4:3, so nothing gets cropped */}
          <Image
            key={current.src}
            src={current.src}
            alt={current.alt}
            fill
            loading="eager"
            fetchPriority={index === 0 ? "high" : undefined}
            quality={85}
            sizes="(max-width: 1024px) 92vw, (max-width: 1920px) 92vw, 1640px"
            className="object-contain"
          />
        </span>
        <span
          aria-hidden="true"
          className="zoom-badge absolute bottom-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-cream-50/90 text-forest-800 shadow-sm backdrop-blur-sm transition-colors [@media(hover:hover)]:group-hover:bg-white"
        >
          <ExpandIcon className="h-5 w-5" />
        </span>
      </button>
      <Lightbox images={images} index={index} open={zoom} onIndex={setIndex} onClose={() => setZoom(false)} />
      <ul className="mt-3 grid grid-cols-4 gap-2 sm:gap-3" aria-label="Product images">
        {images.map((img, i) => (
          <li key={img.src}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-pressed={i === index}
              aria-label={`Show image ${i + 1} of ${images.length}`}
              className="relative block aspect-square w-full overflow-hidden rounded-xl border-2 border-transparent bg-cream-100 transition-colors aria-pressed:border-forest-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 [@media(hover:hover)]:hover:border-forest-800/40"
            >
              <Image src={img.src} alt="" fill sizes="(max-width: 1024px) 22vw, 12vw" className="object-cover" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BuyBox({ product: p }: { product: Product }) {
  const router = useRouter();
  const { cart, addToCart } = useStore();
  const { open } = useDrawer();
  const [qty, setQty] = useState(1);
  const label = `${p.name} ${p.sizeLabel}`;
  const limit = maxQty(p);
  const inCart = Math.min(cart[p.slug] ?? 0, limit);

  // show the mobile sticky bar only once the main buttons scroll out of view
  const actionsRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const el = actionsRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const addToBag = () => {
    addToCart(p.slug, Math.min(qty, limit - inCart));
    open("cart");
  };
  const buyNow = () => {
    if (inCart === 0) addToCart(p.slug, qty);
    router.push("/checkout");
  };

  if (limit === 0) {
    return (
      <div className="mt-7 flex items-center gap-3">
        <p className="flex min-h-12 flex-1 items-center justify-center rounded-full border-2 border-cream-200 bg-cream-100 px-5 font-semibold text-ink-muted lg:min-h-15">
          Out of Stock
        </p>
        <WishlistButton slug={p.slug} name={label} variant="outline" />
      </div>
    );
  }

  return (
    <>
      {p.stock <= p.lowStockAt && (
        <p className="mt-6 font-semibold text-red-700">Hurry, only {p.stock} left in stock</p>
      )}
      <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="text-[clamp(1rem,0.95rem+0.2vw,1.2rem)] font-semibold text-forest-900">Quantity</span>
        <QtyStepper value={qty} onChange={setQty} label={label} max={limit} />
        {/* live total for the chosen quantity */}
        <div aria-live="polite" className="ml-auto text-right leading-tight">
          <span className="block text-[clamp(0.8rem,0.76rem+0.2vw,0.95rem)] text-ink-muted">
            {qty > 1 ? `${formatINR(p.price)} × ${qty}` : "Total"}
          </span>
          <Price value={p.price * qty} className="mt-1 text-[clamp(1.375rem,1.1rem+0.9vw,2rem)] text-forest-900" />
        </div>
      </div>
      {inCart > 0 && <p className="mt-2 text-sm text-ink-muted">{inCart} already in your cart</p>}

      <div ref={actionsRef} className="mt-6 flex items-center gap-2 sm:gap-3">
        <button type="button" onClick={addToBag} className={`${btnForest} min-w-0 flex-1 whitespace-nowrap px-3 sm:px-[1.6em] lg:min-h-15 lg:text-[clamp(1rem,0.9rem+0.3vw,1.25rem)]`}>
          Add to Cart
        </button>
        <button type="button" onClick={buyNow} className={`${btnGold} min-w-0 flex-1 whitespace-nowrap px-3 sm:px-[1.6em] lg:min-h-15 lg:text-[clamp(1rem,0.9rem+0.3vw,1.25rem)]`}>
          Buy Now
        </button>
        <WishlistButton slug={p.slug} name={label} variant="outline" />
      </div>

      {/* mobile sticky bar */}
      <div
        aria-hidden={!showBar}
        inert={!showBar}
        className={`pdp-sticky-bar fixed inset-x-0 bottom-0 z-40 border-t border-cream-200 bg-cream-50/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgb(15_42_23/0.08)] backdrop-blur transition-transform duration-300 lg:hidden ${
          showBar ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="container-main flex items-center gap-2 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink-muted">{p.sizeLabel}</p>
            <Price value={p.price * qty} className="text-xl text-forest-900" />
          </div>
          <button
            type="button"
            onClick={addToBag}
            className="inline-flex min-h-12 items-center rounded-full border-2 border-forest-800 px-4 text-[0.95rem] font-semibold text-forest-900"
          >
            Add to Cart
          </button>
          <button
            type="button"
            onClick={buyNow}
            className="inline-flex min-h-12 items-center rounded-full bg-gold-400 px-4 text-[0.95rem] font-semibold text-forest-950"
          >
            Buy Now
          </button>
        </div>
      </div>
    </>
  );
}
