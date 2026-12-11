"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ComponentType, type SVGProps } from "react";
import { BagIcon, CartIcon, HeartIcon, HomeIcon, UserIcon } from "./icons";
import { useDrawer, useStore } from "./store";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

// Hidden where a page has its own bottom bar (product page) or needs focus (checkout).
const HIDDEN_ON = ["/products/", "/checkout"];

const item =
  "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[0.75rem] font-medium leading-none transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gold-500";

function Badge({ n, tone }: { n: number; tone: "gold" | "forest" }) {
  if (n <= 0) return null;
  return (
    <span
      className={`absolute -right-2.5 -top-1.5 inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none ${
        tone === "gold" ? "bg-gold-500 text-forest-950" : "bg-forest-800 text-cream-50"
      }`}
    >
      {n > 9 ? "9+" : n}
    </span>
  );
}

/**
 * Bottom tab bar for phones and tablets (below lg). It depends on the path
 * (hidden on some pages), so it is read inside Suspense; the bar is fixed, so
 * showing nothing until then moves nothing on the page.
 */
export function MobileTabBar() {
  return (
    <Suspense fallback={null}>
      <TabBar />
    </Suspense>
  );
}

function TabBar() {
  const pathname = usePathname();
  const { count, wishlist } = useStore();
  const { drawer, open } = useDrawer();

  if (HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;

  const link = (href: string, label: string, I: Icon) => {
    const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`${item} ${active ? "text-forest-900" : "text-ink-muted hover:text-forest-800"}`}
      >
        {active && <span aria-hidden="true" className="absolute inset-x-[30%] top-0 h-0.5 rounded-full bg-gold-500" />}
        <I className="h-6 w-6" strokeWidth={active ? 2 : 1.6} />
        {label}
      </Link>
    );
  };

  const drawerBtn = (name: "cart" | "wishlist", label: string, I: Icon, n: number, tone: "gold" | "forest") => {
    const active = drawer === name;
    return (
      <button
        type="button"
        onClick={() => open(name)}
        aria-label={`${label}, ${n} ${n === 1 ? "item" : "items"}`}
        className={`${item} ${active ? "text-forest-900" : "text-ink-muted hover:text-forest-800"}`}
      >
        <span className="relative">
          <I className="h-6 w-6" />
          <Badge n={n} tone={tone} />
        </span>
        {label}
      </button>
    );
  };

  return (
    <nav
      aria-label="Quick navigation"
      className="mobile-tabbar fixed inset-x-0 bottom-0 z-40 border-t border-cream-200 bg-cream-50/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgb(15_42_23/0.06)] backdrop-blur lg:hidden"
    >
      <div className="mx-auto flex max-w-xl items-stretch px-1">
        {link("/", "Home", HomeIcon)}
        {link("/shop", "Shop", BagIcon)}
        {drawerBtn("wishlist", "Wishlist", HeartIcon, wishlist.length, "forest")}
        {drawerBtn("cart", "Cart", CartIcon, count, "gold")}
        {link("/account", "Account", UserIcon)}
      </div>
    </nav>
  );
}
