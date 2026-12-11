"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { deliveryFee, formatINR, maxQty } from "@/lib/products";
import { useSiteData } from "./site-data";
import { BagIcon, CloseIcon, HeartIcon, TruckIcon, WalletIcon } from "./icons";
import { QtyStepper } from "./product-controls";
import { useDrawer, useStore } from "./store";
import { btnGold, btnOutline } from "./ui";

function Drawer({
  open,
  onClose,
  title,
  titleId,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  titleId: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // lock page scroll behind the drawer
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      // a click on the dialog itself (not its content) is a click on the backdrop
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="drawer fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-dvh w-[min(100vw,28rem)] max-w-none bg-cream-50 p-0 text-ink shadow-2xl 3xl:w-[32rem]"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-cream-200 px-5 py-3 sm:px-6">
          <h2 id={titleId} className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title.toLowerCase()}`}
            className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-forest-900 hover:bg-cream-200 focus-visible:outline-2 focus-visible:outline-gold-500"
          >
            <CloseIcon className="h-6 w-6" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6">{children}</div>
        {footer && <div className="border-t border-cream-200 bg-cream-100 px-5 py-4 sm:px-6">{footer}</div>}
      </div>
    </dialog>
  );
}

function Empty({ icon, title, text, onClose }: { icon: ReactNode; title: string; text: string; onClose: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center py-12 text-center">
      <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-cream-100 text-forest-700">
        {icon}
      </span>
      <p className="mt-5 text-(length:--text-fluid-lg) font-semibold text-forest-900">{title}</p>
      <p className="mt-1 max-w-[30ch] text-ink-muted">{text}</p>
      <Link href="/shop" onClick={onClose} className={`${btnGold} mt-6`}>
        Shop Ghee
      </Link>
    </div>
  );
}

function Thumb({ src, href, onClose }: { src: string; href: string; onClose: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClose}
      tabIndex={-1}
      aria-hidden="true"
      className="relative block h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-cream-200 bg-cream-100 sm:h-24 sm:w-24"
    >
      <Image src={src} alt="" fill sizes="96px" className="object-cover" />
    </Link>
  );
}

function CartDrawer() {
  const { drawer, close } = useDrawer();
  const { lines, count, subtotal, setQty, removeFromCart } = useStore();
  const { delivery } = useSiteData().settings;
  const fee = deliveryFee(delivery, subtotal);

  return (
    <Drawer
      open={drawer === "cart"}
      onClose={close}
      title={count ? `Your Cart (${count})` : "Your Cart"}
      titleId="cart-drawer-title"
      footer={
        lines.length > 0 && (
          <>
            <dl className="flex flex-col gap-1.5">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd className="font-semibold tabular-nums text-forest-900">{formatINR(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-muted">Shipping</dt>
                <dd className={`font-semibold tabular-nums ${fee === 0 ? "text-forest-700" : ""}`}>{fee === 0 ? "Free" : formatINR(fee)}</dd>
              </div>
              <div className="mt-1 flex justify-between border-t border-cream-200 pt-2 text-lg">
                <dt className="font-semibold text-forest-900">Total</dt>
                <dd className="font-bold tabular-nums text-forest-900">{formatINR(subtotal + fee)}</dd>
              </div>
            </dl>
            <Link href="/checkout" onClick={close} className={`${btnGold} mt-4 w-full`}>
              Checkout
            </Link>
            <button type="button" onClick={close} className="mt-1 min-h-11 w-full font-medium text-forest-800 underline-offset-4 hover:underline">
              Continue Shopping
            </button>
            <p className="mt-1 flex items-center justify-center gap-2 text-sm text-ink-muted">
              <WalletIcon className="h-4 w-4 shrink-0" /> Cash on Delivery available
            </p>
          </>
        )
      }
    >
      {lines.length === 0 ? (
        <Empty
          icon={<BagIcon className="h-9 w-9" />}
          title="Your cart is empty"
          text="Add our A2 Bilona ghee to your cart and it will show up here."
          onClose={close}
        />
      ) : (
        <>
          <p className="mt-4 flex items-center gap-2 rounded-xl bg-forest-800/5 px-3 py-2 text-sm font-medium text-forest-800">
            <TruckIcon className="h-5 w-5 shrink-0" />
            {fee === 0
              ? "Free shipping on this order"
              : delivery.freeAbove > 0
                ? `Add ${formatINR(delivery.freeAbove - subtotal)} more for free shipping`
                : `Shipping ${formatINR(fee)} on this order`}
          </p>
          <ul className="divide-y divide-cream-200">
            {lines.map(({ product: p, qty, total }) => {
              const href = `/products/${p.slug}`;
              const label = `${p.name} ${p.sizeLabel}`;
              return (
                <li key={p.slug} className="flex gap-3 py-4 sm:gap-4">
                  <Thumb src={p.image} href={href} onClose={close} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={href} onClick={close} className="font-semibold leading-snug text-forest-900 hover:text-forest-700">
                        {p.name}
                        <span className="block text-sm font-medium text-ink-muted">{p.sizeLabel}</span>
                      </Link>
                      <span className="whitespace-nowrap font-bold tabular-nums text-forest-900">{formatINR(total)}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <QtyStepper size="sm" value={qty} max={maxQty(p)} onChange={(n) => setQty(p.slug, n)} label={label} />
                      <button
                        type="button"
                        onClick={() => removeFromCart(p.slug)}
                        aria-label={`Remove ${label} from cart`}
                        className="min-h-11 px-1 text-sm font-medium text-ink-muted underline-offset-4 hover:text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Drawer>
  );
}

function WishlistDrawer() {
  const { drawer, close, open } = useDrawer();
  const { wishlistProducts, removeFromWishlist, addToCart } = useStore();

  return (
    <Drawer
      open={drawer === "wishlist"}
      onClose={close}
      title={wishlistProducts.length ? `Wishlist (${wishlistProducts.length})` : "Wishlist"}
      titleId="wishlist-drawer-title"
      footer={
        wishlistProducts.length > 1 && (
          <button
            type="button"
            onClick={() => {
              wishlistProducts.forEach((p) => {
                addToCart(p.slug);
                removeFromWishlist(p.slug);
              });
              open("cart");
            }}
            className={`${btnOutline} w-full`}
          >
            Move All to Cart
          </button>
        )
      }
    >
      {wishlistProducts.length === 0 ? (
        <Empty
          icon={<HeartIcon className="h-9 w-9" />}
          title="Your wishlist is empty"
          text="Tap the heart on any ghee to save it here for later."
          onClose={close}
        />
      ) : (
        <ul className="divide-y divide-cream-200">
          {wishlistProducts.map((p) => {
            const href = `/products/${p.slug}`;
            const label = `${p.name} ${p.sizeLabel}`;
            return (
              <li key={p.slug} className="flex gap-3 py-4 sm:gap-4">
                <Thumb src={p.image} href={href} onClose={close} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={href} onClick={close} className="font-semibold leading-snug text-forest-900 hover:text-forest-700">
                      {p.name}
                      <span className="block text-sm font-medium text-ink-muted">{p.sizeLabel}</span>
                    </Link>
                    <span className="whitespace-nowrap font-bold tabular-nums text-forest-900">{formatINR(p.price)}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        addToCart(p.slug);
                        removeFromWishlist(p.slug);
                      }}
                      aria-label={`Move ${label} to cart`}
                      className="inline-flex min-h-11 items-center rounded-full bg-forest-800 px-4 text-sm font-semibold text-cream-50 hover:bg-forest-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                    >
                      Move to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromWishlist(p.slug)}
                      aria-label={`Remove ${label} from wishlist`}
                      className="min-h-11 px-2 text-sm font-medium text-ink-muted underline-offset-4 hover:text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Drawer>
  );
}

export function Drawers() {
  return (
    <>
      <CartDrawer />
      <WishlistDrawer />
      {/* reads the path, so it waits inside Suspense; it renders nothing */}
      <Suspense fallback={null}>
        <CloseOnNavigate />
      </Suspense>
    </>
  );
}

/** Closes any drawer when the route changes (e.g. browser back). */
function CloseOnNavigate() {
  const { close } = useDrawer();
  const pathname = usePathname();
  const last = useRef(pathname);
  useEffect(() => {
    if (last.current !== pathname) {
      last.current = pathname;
      close();
    }
  }, [pathname, close]);
  return null;
}
