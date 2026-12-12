import Link from "next/link";
import { Suspense } from "react";
import { formatINR } from "@/lib/products";
import { adminOverview } from "@/lib/server/admin";
import { Badge, Card, CardTitle, compactINR, formatDate, orderStatusTone, PageHeader, Skeleton, StockBadge } from "../_ui/ui";

export default function OverviewPage() {
  return (
    <>
      <PageHeader title="Overview" description="Your shop at a glance." />
      <Suspense fallback={<Skeleton rows={6} />}>
        <Overview />
      </Suspense>
    </>
  );
}

const orders = (n: number) => `${n} ${n === 1 ? "order" : "orders"}`;

async function Overview() {
  const s = await adminOverview();

  const stats: { label: string; value: string; full?: string; href?: string; note?: string }[] = [
    { label: "Orders today", value: String(s.todayOrders), href: "/admin/orders" },
    { label: "Sales today", value: compactINR(s.todayRevenue), full: formatINR(s.todayRevenue) },
    { label: "Sales this month", value: compactINR(s.monthRevenue), full: formatINR(s.monthRevenue), note: orders(s.monthOrders) },
    { label: "Orders to pack", value: String(s.toPack), href: "/admin/orders?status=open", note: "Confirmed or processing" },
    { label: "All orders", value: String(s.totalOrders), href: "/admin/orders" },
    { label: "Customers", value: String(s.customers), href: "/admin/customers", note: "With an account" },
    { label: "Low on stock", value: String(s.lowStock.length), href: "/admin/products", note: "Jars to restock" },
    {
      label: "Average order",
      value: s.monthOrders ? compactINR(Math.round(s.monthRevenue / s.monthOrders)) : "₹0",
      note: "This month",
    },
  ];

  const max = Math.max(1, ...s.days.map((d) => d.total));
  const dayLabel = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
  const fortnight = s.days.reduce((a, d) => a + d.total, 0);

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      {/* 2 columns on phones, 4 from laptop up */}
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
        {stats.map((st) => {
          const body = (
            <>
              <p className="text-sm font-medium text-ink-muted">{st.label}</p>
              <p className="mt-1 truncate text-[clamp(1.25rem,1rem+1.5vw,2rem)] font-bold tabular-nums text-forest-900" title={st.full}>
                {st.value}
              </p>
              {st.note && <p className="text-sm leading-snug text-ink-muted">{st.note}</p>}
            </>
          );
          const cls = "block h-full rounded-xl border border-cream-200 bg-white p-3 sm:p-4 lg:p-5";
          return (
            <li key={st.label}>
              {st.href ? (
                <Link href={st.href} className={`${cls} transition-colors hover:border-forest-700`}>
                  {body}
                </Link>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      <Card className="p-4 sm:p-5 lg:p-6">
        <CardTitle hint={`${formatINR(fortnight)} in the last 14 days, not counting cancelled orders.`}>Sales, last 14 days</CardTitle>
        <ol className="flex h-48 items-end gap-1 sm:gap-2" aria-label="Sales per day">
          {s.days.map((d) => (
            <li key={d.date} className="flex h-full min-w-0 flex-1 flex-col justify-end">
              <span className="sr-only">
                {dayLabel(d.date)}: {formatINR(d.total)}, {orders(d.orders)}
              </span>
              <span
                aria-hidden="true"
                title={`${dayLabel(d.date)}: ${formatINR(d.total)} (${orders(d.orders)})`}
                className={`block w-full rounded-t ${d.total > 0 ? "bg-forest-700" : "bg-cream-200"}`}
                style={{ height: `${Math.max(2, (d.total / max) * 100)}%` }}
              />
            </li>
          ))}
        </ol>
        <div aria-hidden="true" className="mt-2 flex justify-between text-sm text-ink-muted">
          <span>{dayLabel(s.days[0].date)}</span>
          <span>Today</span>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-8">
        <Card className="p-4 sm:p-5 lg:p-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-forest-900">Recent orders</h2>
            <Link href="/admin/orders" className="min-h-11 content-center text-sm font-semibold text-forest-700 hover:underline">
              See all orders
            </Link>
          </div>
          {s.recent.length === 0 ? (
            <p className="text-ink-muted">No orders yet. They will show up here as soon as customers check out.</p>
          ) : (
            <ul className="divide-y divide-cream-200 max-h-[min(26rem,60vh)] overflow-y-auto overscroll-contain scroll-light pr-1" tabIndex={0} aria-label="Recent orders">
              {s.recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-cream-50">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-forest-900">{o.customerName}</span>
                      <span className="block truncate text-sm text-ink-muted">
                        {o.orderNumber} · {formatDate(o.createdAt, true)}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <span className="font-semibold tabular-nums">{formatINR(o.total)}</span>
                      <Badge tone={orderStatusTone[o.status]}>{o.status}</Badge>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="p-4 sm:p-5 lg:p-6">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-forest-900">Low on stock</h2>
              <Link href="/admin/products" className="min-h-11 content-center text-sm font-semibold text-forest-700 hover:underline">
                All products
              </Link>
            </div>
            {s.lowStock.length === 0 ? (
              <p className="text-ink-muted">Every jar is well stocked.</p>
            ) : (
              <ul className="divide-y divide-cream-200 max-h-[min(16rem,45vh)] overflow-y-auto overscroll-contain scroll-light pr-1" tabIndex={0} aria-label="Low on stock">
                {s.lowStock.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-1">
                    <Link href={`/admin/products/${p.groupId ?? p.id}`} className="flex min-h-11 min-w-0 items-center truncate hover:underline">
                      {p.name} {p.sizeLabel}
                    </Link>
                    <StockBadge stock={p.stock} lowAt={p.lowStockAt} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-4 sm:p-5 lg:p-6">
            <h2 className="mb-3 text-lg font-semibold text-forest-900">Best sellers this month</h2>
            {s.bestSellers.length === 0 ? (
              <p className="text-ink-muted">No sales yet this month.</p>
            ) : (
              <ol className="divide-y divide-cream-200 max-h-[min(16rem,45vh)] overflow-y-auto overscroll-contain scroll-light pr-1" tabIndex={0} aria-label="Best sellers this month">
                {s.bestSellers.map((b) => (
                  <li key={b.name} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0 truncate">{b.name}</span>
                    <span className="shrink-0 text-right tabular-nums">
                      <span className="font-semibold">
                        {b.qty} {b.qty === 1 ? "jar" : "jars"}
                      </span>
                      <span className="block text-sm text-ink-muted">{formatINR(b.revenue)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
