"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { useSiteData } from "./site-data";
import { SearchIcon } from "./icons";
import { PRODUCT_GRID, ProductCard } from "./product-card";
import { SortMenu, type SortOption } from "./sort-menu";

type Sort = "featured" | "price-asc" | "price-desc";

const SORTS: SortOption<Sort>[] = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

export function ShopBrowser() {
  const { products: PRODUCTS, categories } = useSiteData();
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
    const list = PRODUCTS.filter(
      (p) =>
        (cat === "all" || p.categoryId === cat) &&
        (!q || `${p.name} ${p.size} ${p.categoryName}`.toLowerCase().includes(q)),
    );
    if (sort === "price-asc") return [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [PRODUCTS, cat, sort, q]);

  const reset = () => {
    setCat("all");
    setQuery("");
    setSort("featured");
  };

  return (
    <div>
      <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Filter by type" className="no-scrollbar -mx-[4vw] flex gap-2 overflow-x-auto px-[4vw] lg:mx-0 lg:px-0">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={cat === f.value}
              onClick={() => setCat(f.value)}
              className="min-h-11 shrink-0 whitespace-nowrap rounded-full border border-forest-800/30 bg-white px-5 font-medium text-forest-900 transition-colors hover:border-forest-800 aria-pressed:border-forest-800 aria-pressed:bg-forest-800 aria-pressed:text-cream-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-3 lg:w-[min(100%,34rem)]">
          <label className="relative block">
            <span className="sr-only">Search ghee</span>
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ghee"
              className="block min-h-12 w-full rounded-full border border-cream-200 bg-white pl-11 pr-4 text-base text-ink shadow-sm outline-none placeholder:text-ink-muted/80 focus:border-forest-700 focus:ring-2 focus:ring-forest-700/20"
            />
          </label>
          <SortMenu value={sort} options={SORTS} onChange={setSort} />
        </div>
      </div>

      <p aria-live="polite" className="mt-5 text-ink-muted">
        Showing {results.length} of {PRODUCTS.length} products
      </p>

      {results.length > 0 ? (
        <ul className={`mt-4 ${PRODUCT_GRID}`}>
          {results.map((p, i) => (
            <li key={p.slug} className="min-w-0">
              <ProductCard product={p} headingLevel="h2" eager={i < 2} />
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
