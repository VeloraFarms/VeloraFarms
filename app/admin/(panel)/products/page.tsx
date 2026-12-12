import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { discountPct, formatINR } from "@/lib/products";
import { adminProductGroups } from "@/lib/server/admin";
import { Badge, btn, EmptyState, PageHeader, Skeleton, StockBadge } from "../../_ui/ui";
import ProductRowActions from "./ProductRowActions";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <>
      <PageHeader
        title="Products"
        description="Each product has its sizes inside it. Open a product to change its details, prices, photos and stock in one place."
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
  const groups = await adminProductGroups();
  if (groups.length === 0) {
    return (
      <EmptyState title="No products yet">
        <Link href="/admin/products/new" className="font-semibold text-forest-700 underline">
          Add your first product
        </Link>
      </EmptyState>
    );
  }
  return (
    <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2 3xl:grid-cols-3">
      {groups.map(({ key, group, variants }) => {
        const first = variants[0];
        const shown = group ? group.isActive : first.isActive;
        const live = variants.find((v) => v.isActive);
        const low = variants.filter((v) => v.isActive && v.stock <= v.lowStockAt).length;
        const href = `/admin/products/${key}`;
        return (
          <li key={key} className="flex flex-col rounded-xl border border-cream-200 bg-white p-3 sm:p-4">
            <div className="flex gap-3">
              <Link href={href} className="relative size-16 shrink-0 overflow-hidden rounded-lg border border-cream-200 bg-cream-100 sm:size-20">
                <Image src={first.image} alt="" fill sizes="80px" className="object-cover" />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <Link href={href} className="min-w-0 text-lg font-semibold leading-snug text-forest-900 hover:underline">
                    {group?.name ?? first.name}
                  </Link>
                  <div className="flex flex-wrap gap-1.5">
                    {!shown ? <Badge tone="grey">Hidden</Badge> : first.isFeatured ? <Badge tone="amber">Featured</Badge> : null}
                    {low > 0 && <Badge tone="red">{low === 1 ? "1 size low" : `${low} sizes low`}</Badge>}
                  </div>
                </div>
                <p className="mt-0.5 text-sm text-ink-muted">
                  {first.categoryName || "No category"} · {variants.length === 1 ? "1 size" : `${variants.length} sizes`} · from{" "}
                  {formatINR(Math.min(...variants.map((v) => v.price)))}
                </p>
              </div>
            </div>

            <div className="-mx-3 mt-3 overflow-x-auto sm:mx-0">
              <table className="w-full min-w-[26rem] text-left text-sm">
                <thead className="border-b border-cream-200 text-ink-muted">
                  <tr>
                    <th className="px-3 py-1.5 font-semibold sm:pl-0">Size</th>
                    <th className="px-3 py-1.5 text-right font-semibold">Price</th>
                    <th className="px-3 py-1.5 text-right font-semibold">MRP</th>
                    <th className="px-3 py-1.5 font-semibold sm:pr-0">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {variants.map((v) => {
                    const off = discountPct(v);
                    return (
                      <tr key={v.id}>
                        <td className="whitespace-nowrap px-3 py-2 font-semibold text-forest-900 sm:pl-0">
                          {v.sizeLabel}
                          {!v.isActive && <span className="ml-1.5 font-normal text-ink-muted">(hidden)</span>}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums">{formatINR(v.price)}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-ink-muted">
                          {off > 0 ? (
                            <>
                              <s>{formatINR(v.mrp)}</s> <span className="font-semibold text-forest-700">{off}%</span>
                            </>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-3 py-2 sm:pr-0">
                          <StockBadge stock={v.stock} lowAt={v.lowStockAt} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-auto flex justify-end pt-2">
              <ProductRowActions id={key} slug={live?.slug ?? first.slug} active={shown} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
