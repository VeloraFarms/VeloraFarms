"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { Drawers } from "@/components/drawers";
import { MobileTabBar } from "@/components/mobile-tabbar";
import { Navbar } from "@/components/navbar";
import { PolicyView } from "@/components/policy-page";
import { ReviewLoginPrompt } from "@/components/product-reviews";
import { SiteFooter, TopBar } from "@/components/site-chrome";
import { SiteDataProvider } from "@/components/site-data";
import { StoreProvider } from "@/components/store";
import { AboutView } from "@/components/views/about-view";
import { BenefitsView } from "@/components/views/benefits-view";
import { ContactView } from "@/components/views/contact-view";
import { HomeView } from "@/components/views/home-view";
import { ProductView } from "@/components/views/product-view";
import { ShopView } from "@/components/views/shop-view";
import { richVars } from "@/lib/pages";
import type { Category, PageContent, PolicyKey, Product, SiteSettings, Testimonial } from "@/lib/types";

/**
 * Everything a preview needs. The admin editor posts a partial copy with its
 * draft (unsaved) values; the rest stays as saved.
 */
export type PreviewData = {
  view: PreviewView;
  settings: SiteSettings;
  pages: PageContent;
  products: Product[];
  categories: Category[];
  testimonials: Testimonial[];
  /** the product being edited (product views) */
  product?: Product;
  /** all sizes of the product being edited; they replace its saved sizes */
  group?: Product[];
};
export type PreviewView = "home" | "about" | "benefits" | "shop" | "contact" | PolicyKey | "product";

export type PreviewMessage =
  | { type: "vf-preview:data"; data: Partial<PreviewData> }
  | { type: "vf-preview:scroll"; section: string };

export const PREVIEW_READY = "vf-preview:ready";

export default function PreviewClient({ initial }: { initial: PreviewData }) {
  const [data, setData] = useState(initial);
  // scrolling waits for the render that may come with it (a new page, say)
  const [scrollTo, setScrollTo] = useState<{ section: string } | null>(null);

  // Listen to the admin page that holds this frame (same origin only).
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      const msg = e.data as PreviewMessage;
      if (msg?.type === "vf-preview:data") setData((d) => ({ ...d, ...msg.data }));
      if (msg?.type === "vf-preview:scroll") setScrollTo({ section: msg.section });
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: PREVIEW_READY }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!scrollTo) return;
    const el = scrollTo.section === "top" ? null : document.querySelector(`[data-section="${CSS.escape(scrollTo.section)}"]`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  }, [scrollTo]);

  // A preview is for looking: links don't navigate, forms don't send, and the
  // cart / wishlist change only in memory (not the browser's saved cart).
  useLayoutEffect(() => {
    const stop = (e: Event) => {
      const t = e.target as Element | null;
      if (e.type === "submit" || t?.closest("a[href]")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("click", stop, true);
    window.addEventListener("submit", stop, true);
    // (patched on this frame's own Storage prototype; the admin page is untouched)
    const proto = window.Storage.prototype;
    const setItem = proto.setItem;
    proto.setItem = function (key: string, value: string) {
      if (this === window.localStorage && key === "velora-store-v1") return;
      setItem.call(this, key, value);
    };
    return () => {
      window.removeEventListener("click", stop, true);
      window.removeEventListener("submit", stop, true);
      proto.setItem = setItem;
    };
  }, []);

  const { settings, pages, products, categories } = data;
  const product = data.product;
  // the product being edited takes its place in the catalogue (or joins it)
  let catalogue =
    product && (data.view === "product" || data.view === "shop")
      ? products.some((p) => p.id === product.id)
        ? products.map((p) => (p.id === product.id ? product : p)).filter((p) => p.isActive)
        : product.isActive
          ? [...products, product]
          : products
      : products;

  // the product editor sends every size: they take the place of the saved ones
  if (data.group && data.group.length && (data.view === "product" || data.view === "shop" || data.view === "home")) {
    const ids = new Set(data.group.map((p) => p.id));
    const sizes = data.group.filter((p) => p.isActive);
    const at = catalogue.findIndex((p) => ids.has(p.id));
    const rest = catalogue.filter((p) => !ids.has(p.id));
    catalogue = at < 0 ? [...rest, ...sizes] : [...rest.slice(0, at), ...sizes, ...rest.slice(at)];
  }

  let body;
  switch (data.view) {
    case "home":
      body = (
        <HomeView
          home={pages.home}
          trust={settings.content.trust}
          faqs={settings.content.faqs}
          products={catalogue}
          testimonials={data.testimonials}
        />
      );
      break;
    case "about":
      body = <AboutView about={pages.about} steps={pages.home.process.steps} />;
      break;
    case "benefits":
      body = <BenefitsView page={pages.benefits} />;
      break;
    case "shop":
      body = <ShopView shop={pages.shop} trust={settings.content.trust} />;
      break;
    case "contact":
      body = <ContactView contact={pages.contact} store={settings.store} faqs={settings.content.faqs} />;
      break;
    case "product":
      body = product ? (
        <ProductView
          product={product}
          products={catalogue.some((p) => p.id === product.id) ? catalogue : [...catalogue, product]}
          delivery={settings.delivery}
          reviews={[]}
          reviewSlot={<ReviewLoginPrompt slug={product.slug} />}
        />
      ) : null;
      break;
    default:
      body = <PolicyView policies={pages.policies} which={data.view} vars={richVars(settings)} />;
  }

  return (
    <SiteDataProvider value={{ products: catalogue, categories, settings }}>
      <StoreProvider>
        {/* the frame shows the page only: no scrollbar */}
        <style>{`html{scrollbar-width:none}html::-webkit-scrollbar{display:none}[data-section]{scroll-margin-top:clamp(80px,6.5vw,116px)}`}</style>
        <TopBar items={settings.content.announcements} />
        <Navbar />
        <div className="flex flex-1 flex-col">{body}</div>
        <div data-section="footer">
          <SiteFooter settings={settings} />
        </div>
        {/* the product page has its own bottom bar on phones */}
        {data.view !== "product" && <MobileTabBar />}
        <Drawers />
      </StoreProvider>
    </SiteDataProvider>
  );
}
