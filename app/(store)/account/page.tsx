import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountSettings } from "@/components/account-settings";
import { ShipmentSync } from "@/components/shipment-sync";
import { PageHeader, btnGold } from "@/components/ui";
import { formatINR } from "@/lib/products";
import { toOrder } from "@/lib/server/mappers";
import { currentCustomer } from "@/lib/server/session";
import { db } from "@/lib/server/supabase";
import type { Order } from "@/lib/types";
import { logoutCustomer, syncMyShipments } from "./actions";

export const metadata: Metadata = {
  title: "My Account",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <main className="flex-1">
      <PageHeader crumbs={[{ href: "/", label: "Home" }, { label: "My Account" }]} title="My Account" />
      <div className="container-main section-y">
        <Suspense fallback={<div aria-busy="true" className="min-h-[50vh] animate-pulse rounded-2xl bg-cream-100" />}>
          <Account />
        </Suspense>
      </div>
    </main>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

const STATUS_TONE: Record<Order["status"], string> = {
  Confirmed: "bg-gold-300/40 text-forest-950",
  Processing: "bg-gold-300/40 text-forest-950",
  Shipped: "bg-forest-800/10 text-forest-900",
  Delivered: "bg-forest-800 text-cream-50",
  Cancelled: "bg-red-100 text-red-800",
};

async function Account() {
  const me = await currentCustomer();
  if (!me) redirect("/login?next=/account");

  const { data } = await db()
    .from("placed_orders")
    .select("*")
    .eq("customer_id", me.id)
    .order("created_at", { ascending: false })
    .limit(50);
  const orders = (data ?? []).map(toOrder);

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-12">
      <section aria-labelledby="my-orders">
        {orders.some((o) => o.shiprocketOrderId && o.status !== "Delivered" && o.status !== "Cancelled") && <ShipmentSync sync={syncMyShipments} />}
        <h2 id="my-orders" className="font-serif text-(length:--text-fluid-h3) font-bold text-forest-900">
          My Orders
        </h2>
        {orders.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-cream-200 bg-cream-100/60 px-6 py-12 text-center">
            <p className="text-(length:--text-fluid-lg) font-semibold text-forest-900">No orders yet</p>
            <p className="mt-1 text-ink-muted">Orders you place while logged in show up here.</p>
            <Link href="/shop" className={`${btnGold} mt-5`}>
              Shop Ghee
            </Link>
          </div>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {orders.map((o) => (
              <li key={o.id} className="rounded-2xl border border-cream-200 bg-white p-4 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold tabular-nums text-forest-900">{o.orderNumber}</p>
                    <p className="text-sm text-ink-muted">Placed {dateFmt.format(new Date(o.createdAt))}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${STATUS_TONE[o.status]}`}>{o.status}</span>
                </div>
                <ul className="mt-3 divide-y divide-cream-200 border-y border-cream-200">
                  {o.items.map((it) => (
                    <li key={it.productId} className="flex justify-between gap-3 py-2 text-ink">
                      <span>
                        {it.name} {it.size} <span className="text-ink-muted">× {it.qty}</span>
                      </span>
                      <span className="whitespace-nowrap tabular-nums">{formatINR(it.price * it.qty)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                  <div className="text-sm text-ink">
                    {o.awbCode || o.courierName ? (
                      <p>
                        {o.courierName && <span className="font-semibold">{o.courierName}</span>}
                        {o.awbCode && <span className="tabular-nums"> · AWB {o.awbCode}</span>}
                        {o.trackingUrl && (
                          <>
                            {" · "}
                            <a href={o.trackingUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-forest-700 underline">
                              Track Parcel
                            </a>
                          </>
                        )}
                      </p>
                    ) : (
                      o.status !== "Cancelled" && o.status !== "Delivered" && <p className="text-ink-muted">Tracking details appear here once your order ships.</p>
                    )}
                  </div>
                  <p className="font-bold tabular-nums text-forest-900">
                    {formatINR(o.total)} <span className="text-sm font-medium text-ink-muted">({o.paymentMethod === "COD" ? "Cash on Delivery" : "Paid online"})</span>
                  </p>
                </div>
                <div className="mt-3 flex justify-end border-t border-cream-200 pt-3">
                  <Link
                    href={`/account/orders/${o.id}/invoice`}
                    className="inline-flex min-h-11 items-center justify-center rounded-full border-2 border-forest-800 px-5 font-semibold text-forest-900 transition-colors hover:bg-forest-800 hover:text-cream-50 max-sm:w-full"
                  >
                    View Invoice
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <aside className="flex flex-col gap-5">
        <AccountSettings name={me.name} email={me.email} phone={me.phone} />
        <form action={logoutCustomer}>
          <button type="submit" className="min-h-11 w-full rounded-full border-2 border-forest-800 font-semibold text-forest-900 hover:bg-forest-800 hover:text-cream-50">
            Log Out
          </button>
        </form>
      </aside>
    </div>
  );
}
