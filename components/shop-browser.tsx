"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { groupProducts } from "@/lib/products";
import { useSiteData } from "./site-data";
import { GheeJarIcon, SearchIcon } from "./icons";
import { ProductCard } from "./product-card";
import { PRODUCT_GRID } from "./product-grid";
import { SortMenu, type SortOption } from "./sort-menu";

type Sort = "featured" | "price-asc" | "price-desc";

const SORTS: SortOption<Sort>[] = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

export function ShopBrowser() {
  const { products: PRODUCTS, categories } = useSiteData();
  // one card per kind of ghee; its sizes are picked on the product page
  const GROUPS = useMemo(() => groupProducts(PRODUCTS), [PRODUCTS]);
  // only categories that have something to show
  const FILTERS = [
    { value: "all", label: "All Ghee" },
    ...categories
      .filter((c) => PRODUCTS.some((p) => p.categoryId === c.id))
      .map((c) => ({ value: c.id, label: c.name })),
  ];
  const [cat, setCat] = useState<string>("all");
  const [sort, setSort] = useState<Sort>("featured");
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query.trim().toLowerCase());

  const results = useMemo(() => {
    const list = GROUPS.filter(
      ({ variants: [p] }) =>
        (cat === "all" || p.categoryId === cat) &&
        (!q || `${p.name} ${p.categoryName}`.toLowerCase().includes(q)),
    );
    // by the price shown on the card (the smallest jar)
    const price = (g: (typeof list)[number]) => g.variants[0].price;
    if (sort === "price-asc") return [...list].sort((a, b) => price(a) - price(b));
    if (sort === "price-desc") return [...list].sort((a, b) => price(b) - price(a));
    return list;
  }, [GROUPS, cat, sort, q]);

  const reset = () => {
    setCat("all");
    setQuery("");
    setSort("featured");
  };

  return (
    <div>
      {/* mobile/tablet: search on top, type and sort side by side; laptop+: type left, search and sort right */}
      <div className="grid grid-cols-2 gap-[clamp(0.5rem,0.4rem+0.4vw,1rem)] lg:grid-cols-[minmax(0,clamp(15rem,17vw,24rem))_minmax(0,1fr)_minmax(0,clamp(18rem,22vw,32rem))_minmax(0,clamp(14rem,15vw,22rem))]">
        <label className="relative col-span-2 block lg:col-span-1 lg:col-start-3 lg:row-start-1">
          <span className="sr-only">Search ghee</span>
          <SearchIcon className="pointer-events-none absolute left-[clamp(0.875rem,0.7rem+0.6vw,1.5rem)] top-1/2 size-[var(--control-icon)] -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ghee"
            className="block min-h-[var(--control-h)] w-full rounded-full border border-cream-200 bg-white pl-[calc(clamp(0.875rem,0.7rem+0.6vw,1.5rem)+var(--control-icon)+0.625rem)] pr-[clamp(0.875rem,0.7rem+0.6vw,1.5rem)] text-[length:var(--control-text)] text-ink shadow-sm outline-none placeholder:text-ink-muted/80 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
          />
        </label>
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <SortMenu value={cat} options={FILTERS} onChange={setCat} label="Type of ghee" prefix="Type" icon={GheeJarIcon} align="left" />
        </div>
        <div className="min-w-0 lg:col-start-4 lg:row-start-1">
          <SortMenu value={sort} options={SORTS} onChange={setSort} />
        </div>
      </div>

      <p aria-live="polite" className="mt-5 text-ink-muted">
        Showing {results.length} of {GROUPS.length} products
      </p>

      {results.length > 0 ? (
        <ul className={`mt-4 ${PRODUCT_GRID}`}>
          {results.map((g, i) => (
            <li key={g.key} className="min-w-0">
              <ProductCard variants={g.variants} headingLevel="h2" eager={i < 2} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-cream-200 bg-cream-100/60 px-6 py-14 text-center">
          <p className="text-(length:--text-fluid-lg) font-semibold text-forest-900">No ghee matches your search</p>
          <p className="mt-1 text-ink-muted">Try another word, or see all our ghee.</p>
          <button
            type="button"
            onClick={reset}
            className="mt-5 inline-flex min-h-12 items-center rounded-full bg-forest-800 px-6 font-semibold text-cream-50 hover:bg-forest-700"
          >
            Show All Ghee
          </button>
        </div>
      )}
    </div>
  );
}
