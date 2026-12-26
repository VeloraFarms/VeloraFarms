"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Logo } from "./logo";
import { useDrawer, useStore } from "./store";
import { CartIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "./icons";
import { NAV_LINKS } from "./nav-links";

const iconBtn =
  "relative inline-flex h-11 w-11 items-center justify-center rounded-full text-forest-900 transition-colors hover:bg-cream-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-700";

const badge =
  "absolute right-0.5 top-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[11px] font-bold leading-none";

const isActive = (href: string, pathname: string | null) =>
  pathname !== null && (href === "/" ? pathname === "/" : !href.includes("#") && pathname.startsWith(href));

/**
 * The site header. The current path (for the active link) is read inside
 * Suspense: on pages rendered per request (e.g. a product page after a cache
 * refresh) the header first shows without the highlight, then gets it.
 */
export function Navbar() {
  return (
    <Suspense fallback={<NavbarView pathname={null} />}>
      <NavbarWithPath />
    </Suspense>
  );
}

function NavbarWithPath() {
  return <NavbarView pathname={usePathname()} />;
}

function NavbarView({ pathname }: { pathname: string | null }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { count, wishlist } = useStore();
  const { open } = useDrawer();

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => mq.matches && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onMq);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMq);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const openDrawer = (d: "cart" | "wishlist") => {
    setMenuOpen(false);
    open(d);
  };

  return (
    <header className="sticky top-0 z-50 h-[clamp(80px,6.5vw,116px)] border-b border-cream-200 bg-cream-50/95 backdrop-blur">
      <div className="container-main flex h-full items-center justify-between gap-4">
        <Logo />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-[clamp(1rem,2.4vw,3rem)] text-[clamp(0.95rem,0.9rem+0.2vw,1.125rem)] font-medium 3xl:font-semibold">
            {NAV_LINKS.map((l) => {
              const active = isActive(l.href, pathname);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative py-2 text-forest-900 transition-colors hover:text-gold-600 ${
                      active
                        ? "font-semibold after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-gold-500"
                        : ""
                    }`}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-0.5 sm:gap-1">
          <Link href="/shop" aria-label="Search ghee" className={`${iconBtn} max-sm:hidden`}>
            <SearchIcon className="h-[22px] w-[22px]" />
          </Link>
          <Link href="/account" aria-label="My account" className={`${iconBtn} max-lg:hidden`}>
            <UserIcon className="h-[22px] w-[22px]" />
          </Link>
          <button
            type="button"
            onClick={() => openDrawer("wishlist")}
            aria-label={`Wishlist, ${wishlist.length} items`}
            className={iconBtn}
          >
            <HeartIcon className="h-[22px] w-[22px]" />
            {wishlist.length > 0 && <span className={`${badge} bg-forest-800 text-cream-50`}>{wishlist.length}</span>}
          </button>
          <button type="button" onClick={() => openDrawer("cart")} aria-label={`Cart, ${count} items`} className={iconBtn}>
            <CartIcon className="h-[22px] w-[22px]" />
            <span className={`${badge} bg-gold-500 text-forest-950`}>{count}</span>
          </button>
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((v) => !v)}
            className={`${iconBtn} lg:hidden`}
          >
            {menuOpen ? <CloseIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-full h-[calc(100dvh-100%)] overflow-y-auto border-t border-cream-200 bg-cream-50 lg:hidden"
        >
          <nav aria-label="Mobile" className="container-main py-4">
            <ul className="flex flex-col">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={isActive(l.href, pathname) ? "page" : undefined}
                    className="flex min-h-12 items-center border-b border-cream-200 text-lg font-medium text-forest-900 aria-[current=page]:text-gold-600"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link
                href="/shop"
                onClick={() => setMenuOpen(false)}
                className="flex h-12 items-center justify-center gap-2 rounded-full border border-forest-800 font-medium text-forest-900"
              >
                <SearchIcon className="h-5 w-5" /> Search
              </Link>
              <button
                type="button"
                onClick={() => openDrawer("wishlist")}
                className="flex h-12 items-center justify-center gap-2 rounded-full border border-forest-800 font-medium text-forest-900"
              >
                <HeartIcon className="h-5 w-5" /> Wishlist
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
