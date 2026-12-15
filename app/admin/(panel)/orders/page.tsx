import type { Metadata } from "next";
import Link from "next/link";
import { RowLink } from "../../_ui/RowLink";
import { Suspense } from "react";
import { formatINR } from "@/lib/products";
import { ShipmentSync } from "@/components/shipment-sync";
import { adminOrderCounts, adminOrders, ORDERS_PER_PAGE } from "@/lib/server/admin";
import { shiprocketEnabled } from "@/lib/server/shiprocket";
import { shipSyncAll } from "../../_actions/shipping";
import SyncShipmentsButton from "./SyncShipmentsButton";
import { Badge, btn, EmptyState, FilterTabs, formatDate, inputCls, orderStatusTone, PageHeader, Skeleton } from "../../_ui/ui";

const jars = (n: number) => `${n} ${n === 1 ? "jar" : "jars"}`;

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <PageHeader
        title="Orders"
        description="Every order placed on the shop. Open one to change its status or ship it."
        actions={shiprocketEnabled() ? <SyncShipmentsButton /> : undefined}
      />
      <Suspense fallback={<Skeleton rows={8} />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const TABS = [
  { key: "open", label: "To pack" },
  { key: "all", label: "All" },
  { key: "Confirmed", label: "Confirmed" },
  { key: "Processing", label: "Processing" },
  { key: "Shipped", label: "Shipped" },
  { key: "Delivered", label: "Delivered" },
  { key: "Cancelled", label: "Cancelled" },
] as const;

async function Orders({ searchParams }: Pick<PageProps<"/admin/orders">, "searchParams">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const status = one(sp.status) || "all";
  const q = one(sp.q);
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const [{ orders, total }, counts] = await Promise.all([adminOrders({ status, q, page }), adminOrderCounts()]);
  const pages = Math.max(1, Math.ceil(total / ORDERS_PER_PAGE));
  const href = (p: Record<string, string | number>) => {
    const u = new URLSearchParams();
    const merged = { status, q, page: 1, ...p };
    if (merged.status && merged.status !== "all") u.set("status", String(merged.status));
    if (merged.q) u.set("q", String(merged.q));
    if (Number(merged.page) > 1) u.set("page", String(merged.page));
    const s = u.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };

  return (
    <>
      {shiprocketEnabled() && <ShipmentSync sync={shipSyncAll} />}
      <FilterTabs
        label="Order status"
        items={TABS.map((t) => ({ href: href({ status: t.key }), label: t.label, count: counts[t.key], active: status === t.key }))}
      />
      <form action="/admin/orders" className="mb-4 flex gap-2">
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        <label htmlFor="order-q" className="sr-only">
          Search orders
        </label>
        <input id="order-q" name="q" defaultValue={q} placeholder="Search by order no., name, phone, city or pincode" className={`${inputCls} max-w-xl`} type="search" />
        <button type="submit" className={btn.secondary}>
          Search
        </button>
      </form>

      {orders.length === 0 ? (
        <EmptyState title={q ? "No orders match your search" : "No orders here yet"}>
          {q ? "Try a different word or number." : "New orders appear here as soon as customers check out."}
        </EmptyState>
      ) : (
        <>
          {/* phones: cards */}
          <ul className="flex flex-col gap-3 md:hidden">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="block rounded-xl border border-cream-200 bg-white p-4 hover:border-forest-700">
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-forest-900">{o.customerName}</span>
                      <span className="block text-sm text-ink-muted">{o.orderNumber}</span>
                    </span>
                    <Badge tone={orderStatusTone[o.status]}>{o.status}</Badge>
                  </div>
                  <div className="mt-2 flex items-end justify-between gap-3 text-sm">
                    <span className="text-ink-muted">
                      {o.city} · {jars(o.items.reduce((a, i) => a + i.qty, 0))}
                      <span className="block">{formatDate(o.createdAt, true)}</span>
                    </span>
                    <span className="text-base font-bold tabular-nums">{formatINR(o.total)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* tablet and up: table */}
          <div className="hidden overflow-x-auto rounded-xl border border-cream-200 bg-white md:block">
            <table className="w-full text-left">
              <thead className="border-b border-cream-200 bg-cream-50 text-sm text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="hidden px-4 py-3 font-semibold lg:table-cell">Items</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="hidden px-4 py-3 font-semibold xl:table-cell">Placed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {orders.map((o) => (
                  <RowLink key={o.id} href={`/admin/orders/${o.id}`} className="transition-colors hover:bg-cream-100/70">
                    <td className="px-4 py-3">
                      <Link href={`/admin/orders/${o.id}`} className="font-semibold text-forest-800 underline-offset-2 hover:underline">
                        {o.orderNumber}
                      </Link>
                      {o.couponCode && <span className="block text-sm text-ink-muted">{o.couponCode}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="block font-medium">{o.customerName}</span>
                      <span className="block text-sm text-ink-muted">
                        {o.phone} · {o.city}
                      </span>
                    </td>
                    <td className="hidden max-w-xs px-4 py-3 text-sm lg:table-cell">
                      {o.items.map((i) => `${i.name} ${i.size} × ${i.qty}`).join(", ")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold tabular-nums">
                      {formatINR(o.total)}
                      <span className="block text-sm font-normal text-ink-muted">{o.paymentMethod} · {o.paymentStatus}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={orderStatusTone[o.status]}>{o.status}</Badge>
                    </td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-sm text-ink-muted xl:table-cell">{formatDate(o.createdAt, true)}</td>
                  </RowLink>
                ))}
              </tbody>
            </table>
          </div>

          {pages > 1 && (
            <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3">
              {page > 1 ? (
                <Link href={href({ page: page - 1 })} className={btn.secondary}>
                  Newer
                </Link>
              ) : (
                <span />
              )}
              <span className="text-sm text-ink-muted">
                Page {page} of {pages} · {total} {total === 1 ? "order" : "orders"}
              </span>
              {page < pages ? (
                <Link href={href({ page: page + 1 })} className={btn.secondary}>
                  Older
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      )}
    </>
  );
}
