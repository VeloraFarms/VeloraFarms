"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode, type SVGProps } from "react";
import { ADMIN_NAV_COOKIE } from "@/lib/auth-cookies";
import type { Badges } from "@/lib/server/admin";
import { adminLogout } from "../_actions/auth";

type IconProps = SVGProps<SVGSVGElement>;
const Svg = ({ children, ...p }: IconProps & { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    {children}
  </svg>
);

const icons = {
  overview: (p: IconProps) => (
    <Svg {...p}>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </Svg>
  ),
  orders: (p: IconProps) => (
    <Svg {...p}>
      <path d="M6 3h12l1 4H5l1-4Z" />
      <path d="M5 7h14v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7Z" />
      <path d="M9 11h6" />
    </Svg>
  ),
  products: (p: IconProps) => (
    <Svg {...p}>
      <path d="M8 3h8v3H8z" />
      <path d="M7 6h10l1 3v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9l1-3Z" />
      <path d="M6 12h12" />
    </Svg>
  ),
  stock: (p: IconProps) => (
    <Svg {...p}>
      <path d="M3 8 12 3l9 5-9 5-9-5Z" />
      <path d="M3 8v8l9 5 9-5V8" />
      <path d="M12 13v8" />
    </Svg>
  ),
  categories: (p: IconProps) => (
    <Svg {...p}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
    </Svg>
  ),
  coupons: (p: IconProps) => (
    <Svg {...p}>
      <path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9-9-9Z" />
      <circle cx="8" cy="8" r="1.5" />
    </Svg>
  ),
  customers: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" />
    </Svg>
  ),
  reviews: (p: IconProps) => (
    <Svg {...p}>
      <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
    </Svg>
  ),
  inquiries: (p: IconProps) => (
    <Svg {...p}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </Svg>
  ),
  delivery: (p: IconProps) => (
    <Svg {...p}>
      <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </Svg>
  ),
  settings: (p: IconProps) => (
    <Svg {...p}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
    </Svg>
  ),
  account: (p: IconProps) => (
    <Svg {...p}>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </Svg>
  ),
  menu: (p: IconProps) => (
    <Svg {...p}>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </Svg>
  ),
  shop: (p: IconProps) => (
    <Svg {...p}>
      <path d="M4 9 5.5 4h13L20 9" />
      <path d="M4 9h16v2a3 3 0 0 1-5.3 1.9A3 3 0 0 1 12 14a3 3 0 0 1-2.7-1.1A3 3 0 0 1 4 11V9Z" />
      <path d="M5.5 13.5V20h13v-6.5M10 20v-4h4v4" />
    </Svg>
  ),
  logout: (p: IconProps) => (
    <Svg {...p}>
      <path d="M12 3v8" />
      <path d="M6.6 6.6a7.5 7.5 0 1 0 10.8 0" />
    </Svg>
  ),
  pages: (p: IconProps) => (
    <Svg {...p}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 13h8M8 16h5" />
    </Svg>
  ),
  panel: (p: IconProps) => (
    <Svg {...p}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
    </Svg>
  ),
  close: (p: IconProps) => (
    <Svg {...p}>
      <path d="M6 6l12 12M18 6 6 18" />
    </Svg>
  ),
};

const NAV: { href: string; label: string; icon: keyof typeof icons; badge?: keyof Badges; group?: string }[] = [
  { href: "/admin", label: "Overview", icon: "overview" },
  { href: "/admin/orders", label: "Orders", icon: "orders", badge: "orders" },
  { href: "/admin/products", label: "Products", icon: "products", group: "Catalogue" },
  { href: "/admin/stock", label: "Stock", icon: "stock", badge: "lowStock" },
  { href: "/admin/categories", label: "Categories", icon: "categories" },
  { href: "/admin/coupons", label: "Coupons", icon: "coupons" },
  { href: "/admin/customers", label: "Customers", icon: "customers", group: "People" },
  { href: "/admin/reviews", label: "Reviews", icon: "reviews", badge: "reviews" },
  { href: "/admin/inquiries", label: "Inquiries", icon: "inquiries", badge: "inquiries" },
  { href: "/admin/pages", label: "Pages", icon: "pages", group: "Website" },
  { href: "/admin/settings", label: "Site Settings", icon: "settings" },
  { href: "/admin/delivery", label: "Delivery", icon: "delivery", group: "Settings" },
  { href: "/admin/account", label: "Account", icon: "account" },
];

export default function AdminNav({ badges, collapsed: initialCollapsed = false }: { badges: Badges | null; collapsed?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    // remembered across visits; the panel layout reads it so the first paint is right
    document.cookie = `${ADMIN_NAV_COOKIE}=${next ? "collapsed" : "open"}; path=/admin; max-age=31536000; samesite=lax`;
  };
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));
  const current = NAV.find((n) => isActive(n.href));
  const anyBadge = badges ? badges.orders + badges.reviews + badges.inquiries + badges.lowStock > 0 : false;

  // close the drawer after navigating, and on Esc
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const links = (mini: boolean) => (
    <ul className="flex flex-col gap-0.5">
      {NAV.map((n) => {
        const Icon = icons[n.icon];
        const count = n.badge && badges ? badges[n.badge] : 0;
        const badgeTone = n.badge === "lowStock" ? "bg-red-600 text-white" : "bg-gold-400 text-forest-950";
        return (
          <li key={n.href}>
            {n.group &&
              (mini ? (
                <hr className="mx-2 my-3 border-white/15" />
              ) : (
                <p className="mb-1 mt-4 px-3 text-xs font-semibold uppercase tracking-[0.18em] text-cream-100/50">{n.group}</p>
              ))}
            <Link
              href={n.href}
              aria-current={isActive(n.href) ? "page" : undefined}
              title={mini ? (count > 0 ? `${n.label} (${count})` : n.label) : undefined}
              className={`relative flex min-h-11 items-center gap-3 rounded-lg text-[0.95rem] font-medium text-cream-100/85 transition-colors hover:bg-white/10 hover:text-cream-50 aria-[current=page]:bg-white/15 aria-[current=page]:text-cream-50 ${
                mini ? "justify-center px-0" : "px-3"
              }`}
            >
              <Icon className="size-5 shrink-0" />
              <span className={mini ? "sr-only" : "flex-1 truncate"}>{n.label}</span>
              {count > 0 &&
                (mini ? (
                  <span className={`absolute right-1.5 top-1.5 size-2.5 rounded-full ${badgeTone}`}>
                    <span className="sr-only">{count} new</span>
                  </span>
                ) : (
                  <span className={`grid min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold leading-6 tabular-nums ${badgeTone}`}>
                    {count > 99 ? "99+" : count}
                  </span>
                ))}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  const footer = (mini: boolean) => {
    const item = `flex min-h-11 w-full items-center gap-3 rounded-lg text-left text-[0.95rem] font-medium text-cream-100/85 hover:bg-white/10 hover:text-cream-50 ${
      mini ? "justify-center px-0" : "px-3"
    }`;
    const text = mini ? "sr-only" : "";
    return (
      <div className="flex flex-col gap-1 border-t border-white/15 pt-3">
        <a href="/" target="_blank" rel="noopener noreferrer" className={item} title={mini ? "View Shop" : undefined}>
          <icons.shop className="size-5 shrink-0" />
          <span className={text}>View Shop</span>
        </a>
        <form action={adminLogout}>
          <button type="submit" className={item} title={mini ? "Log Out" : undefined}>
            <icons.logout className="size-5 shrink-0" />
            <span className={text}>Log Out</span>
          </button>
        </form>
      </div>
    );
  };

  const brand = (
    <Link href="/admin" className="flex flex-col leading-none text-cream-50">
      <span className="font-serif text-2xl font-extrabold tracking-[0.05em]">VELORA</span>
      <span className="mt-1 text-[0.75rem] font-bold tracking-[0.4em] text-gold-300">ADMIN</span>
    </Link>
  );
  const miniBrand = (
    <Link href="/admin" title="Overview" className="grid size-11 place-items-center rounded-lg font-serif text-2xl font-extrabold text-cream-50 hover:bg-white/10">
      V<span className="sr-only">elora Admin</span>
    </Link>
  );

  return (
    <>
      {/* laptop and up: fixed sidebar */}
      <aside
        className={`sticky top-0 hidden h-dvh flex-col gap-4 thin-scrollbar overflow-y-auto bg-forest-900 py-5 transition-[width] lg:flex print:hidden ${
          collapsed ? "w-[4.75rem] px-3" : "w-64 px-4 3xl:w-72"
        }`}
      >
        <div className={collapsed ? "flex flex-col items-center gap-2" : "flex items-center justify-between gap-2 pl-3"}>
          {collapsed ? miniBrand : brand}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand menu" : "Collapse menu"}
            title={collapsed ? "Expand menu" : "Collapse menu"}
            className="grid size-11 shrink-0 place-items-center rounded-lg text-cream-100/85 hover:bg-white/10 hover:text-cream-50"
          >
            <icons.panel className="size-5" />
          </button>
        </div>
        <nav aria-label="Admin" className="flex-1">
          {links(collapsed)}
        </nav>
        {footer(collapsed)}
      </aside>

      {/* phones and tablets: top bar with a menu drawer */}
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between gap-3 bg-forest-900 px-4 text-cream-50 lg:hidden print:hidden">
        {brand}
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-cream-100/85">{current?.label}</span>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="admin-drawer"
            className="relative grid size-11 place-items-center rounded-lg hover:bg-white/10"
          >
            <icons.menu className="size-6" />
            {anyBadge && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-gold-400" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/40" />
          <div id="admin-drawer" className="absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col gap-4 thin-scrollbar overflow-y-auto bg-forest-900 p-4">
            <div className="flex items-center justify-between px-3">
              {brand}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="grid size-11 place-items-center rounded-lg text-cream-50 hover:bg-white/10"
              >
                <icons.close className="size-6" />
              </button>
            </div>
            <nav aria-label="Admin" className="flex-1">
              {links(false)}
            </nav>
            {footer(false)}
          </div>
        </div>
      )}
    </>
  );
}
