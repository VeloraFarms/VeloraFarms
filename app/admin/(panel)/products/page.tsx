import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { discountPct, formatINR } from "@/lib/products";
import { adminProducts } from "@/lib/server/admin";
import { Badge, btn, EmptyState, PageHeader, Skeleton, StockBadge } from "../../_ui/ui";
import ProductRowActions from "./ProductRowActions";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <>
      <PageHeader
        title="Products"
        description="Each jar size is its own product. Sizes in the same category appear together as a size picker on the shop."
        actions={
          <Link href="/admin/products/new" className={btn.gold}>
            Add Product
          </Link>
        }
      />
      <Suspense fallback={<Skeleton rows={6} />}>
        <Products />
      </Suspense>
    </>
  );
}

async function Products() {
  const products = await adminProducts();
  if (products.length === 0) {
    return (
      <EmptyState title="No products yet">
        <Link href="/admin/products/new" className="font-semibold text-forest-700 underline">
          Add your first product
        </Link>
      </EmptyState>
    );
  }
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
      {products.map((p) => {
        const off = discountPct(p);
        return (
          <li key={p.id} className="flex gap-3 rounded-xl border border-cream-200 bg-white p-3 sm:p-4">
            <Link href={`/admin/products/${p.id}`} className="relative size-20 shrink-0 overflow-hidden rounded-lg border border-cream-200 bg-cream-100 sm:size-24">
              <Image src={p.image} alt="" fill sizes="96px" className="object-cover" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/admin/products/${p.id}`} className="min-w-0 font-semibold leading-snug text-forest-900 hover:underline">
                  {p.name} {p.sizeLabel}
                  <span className="block truncate text-sm font-normal text-ink-muted">{p.categoryName || "No category"}</span>
                </Link>
                {!p.isActive ? <Badge tone="grey">Hidden</Badge> : p.isFeatured ? <Badge tone="amber">Featured</Badge> : null}
              </div>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-2 tabular-nums">
                <span className="font-bold">{formatINR(p.price)}</span>
                {off > 0 && (
                  <>
                    <s className="text-sm text-ink-muted">{formatINR(p.mrp)}</s>
                    <span className="text-sm font-semibold text-forest-700">{off}% off</span>
                  </>
                )}
              </p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                <StockBadge stock={p.stock} lowAt={p.lowStockAt} />
                <ProductRowActions id={p.id} slug={p.slug} active={p.isActive} />
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
