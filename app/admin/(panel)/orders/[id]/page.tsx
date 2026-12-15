import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderInvoice } from "@/components/order-invoice";
import { formatINR } from "@/lib/products";
import { adminOrder, adminOrdersByPhone } from "@/lib/server/admin";
import { getSettings } from "@/lib/server/catalog";
import { shiprocketEnabled } from "@/lib/server/shiprocket";
import {
  Badge,
  Card,
  CardTitle,
  formatDate,
  orderStatusTone,
  PageHeader,
  Skeleton,
} from "../../../_ui/ui";
import OrderPanel from "./OrderPanel";
import PrintButton from "./PrintButton";

export const metadata: Metadata = { title: "Order" };

export default function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<Skeleton rows={6} />}>
      <OrderView params={params} />
    </Suspense>
  );
}

async function OrderView({
  params,
}: Pick<PageProps<"/admin/orders/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const o = await adminOrder(id);
  if (!o) notFound();
  const [others, { store }] = await Promise.all([
    adminOrdersByPhone(o.phone, o.id),
    getSettings(),
  ]);
  const jars = o.items.reduce((a, i) => a + i.qty, 0);

  return (
    <>
      <OrderInvoice order={o} store={store} audience="admin" printOnly />
      {/* the admin screen; printing shows the invoice above instead */}
      <div className="print:hidden">
        <div className="mb-3">
          <Link
            href="/admin/orders"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-700 hover:underline"
          >
            All orders
          </Link>
        </div>
        <PageHeader
          title={`Order ${o.orderNumber}`}
          description={`Placed ${formatDate(o.createdAt, true)}`}
          actions={
            <>
              <Badge tone={orderStatusTone[o.status]}>{o.status}</Badge>
              <PrintButton />
            </>
          }
        />

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-8">
          {/* Laptop and up: order details stay in view while the actions on the right scroll
              (scrolls on its own only if it is taller than the screen). Normal flow in print. */}
          <div className="flex flex-col gap-6 lg:sticky lg:top-8 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto thin-scrollbar print:static print:max-h-none print:overflow-visible">
            <Card className="p-4 sm:p-5 lg:p-6">
              <CardTitle hint={`${jars} ${jars === 1 ? "jar" : "jars"}`}>
                Items
              </CardTitle>
              <ul className="divide-y divide-cream-200">
                {o.items.map((it) => (
                  <li
                    key={it.productId}
                    className="flex items-center gap-3 py-3"
                  >
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-cream-200 bg-cream-100 print:hidden">
                      {it.image && (
                        <Image
                          src={it.image}
                          alt=""
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-forest-900">
                        {it.name} {it.size}
                      </span>
                      <span className="block text-sm text-ink-muted">
                        {formatINR(it.price)} × {it.qty}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatINR(it.price * it.qty)}
                    </span>
                  </li>
                ))}
              </ul>
              <dl className="mt-2 flex flex-col gap-1.5 border-t border-cream-200 pt-3">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Subtotal</dt>
                  <dd className="tabular-nums">{formatINR(o.subtotal)}</dd>
                </div>
                {o.discount > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-ink-muted">Coupon {o.couponCode}</dt>
                    <dd className="tabular-nums text-forest-700">
                      -{formatINR(o.discount)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-ink-muted">Delivery</dt>
                  <dd className="tabular-nums">
                    {o.deliveryFee ? formatINR(o.deliveryFee) : "Free"}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-cream-200 pt-2 text-lg font-bold text-forest-900">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatINR(o.total)}</dd>
                </div>
                <div className="flex justify-between text-sm">
                  <dt className="text-ink-muted">Payment</dt>
                  <dd>
                    {o.paymentMethod === "COD" ? "Cash on Delivery" : "Online (Razorpay)"}{" "}
                    · {o.paymentStatus}
                  </dd>
                </div>
                {o.razorpayPaymentId && (
                  <div className="flex justify-between gap-3 text-sm">
                    <dt className="text-ink-muted">Razorpay payment ID</dt>
                    <dd className="select-all break-all text-right font-mono">{o.razorpayPaymentId}</dd>
                  </div>
                )}
              </dl>
            </Card>

            <Card className="p-4 sm:p-5 lg:p-6">
              <CardTitle>Customer and delivery address</CardTitle>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-forest-900">
                    {o.customerName}
                  </p>
                  <p>
                    <a
                      href={`tel:+91${o.phone}`}
                      className="text-forest-700 underline"
                    >
                      +91 {o.phone}
                    </a>
                  </p>
                  {o.email && (
                    <p className="break-all">
                      <a
                        href={`mailto:${o.email}`}
                        className="text-forest-700 underline"
                      >
                        {o.email}
                      </a>
                    </p>
                  )}
                  <p className="mt-1 text-sm text-ink-muted">
                    {o.customerId ? "Has an account" : "Guest checkout"}
                  </p>
                </div>
                <address className="not-italic leading-relaxed">
                  {o.address}
                  {o.landmark && (
                    <>
                      <br />
                      Near {o.landmark}
                    </>
                  )}
                  <br />
                  {o.city}, {o.state} {o.pincode}
                </address>
              </div>
              {o.notes && (
                <p className="mt-4 rounded-lg bg-gold-300/25 px-3 py-2">
                  <span className="font-semibold">Customer note:</span>{" "}
                  {o.notes}
                </p>
              )}
            </Card>

            {others.length > 0 && (
              <Card className="p-4 sm:p-5 lg:p-6 print:hidden">
                <CardTitle hint="Earlier orders from the same mobile number.">
                  Repeat customer
                </CardTitle>
                <ul className="divide-y divide-cream-200">
                  {others.map((x) => (
                    <li key={x.id}>
                      <Link
                        href={`/admin/orders/${x.id}`}
                        className="flex items-center justify-between gap-3 py-2.5 hover:underline"
                      >
                        <span>
                          {x.orderNumber}{" "}
                          <span className="text-sm text-ink-muted">
                            · {formatDate(x.createdAt)}
                          </span>
                        </span>
                        <span className="flex items-center gap-2">
                          <span className="tabular-nums">
                            {formatINR(x.total)}
                          </span>
                          <Badge tone={orderStatusTone[x.status]}>
                            {x.status}
                          </Badge>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>

          <div className="print:hidden">
            {/* key: new tracking from Shiprocket refills the form */}
            <OrderPanel key={`${o.status}-${o.awbCode}-${o.courierName}`} order={o} shiprocket={shiprocketEnabled()} />
          </div>
        </div>
      </div>
    </>
  );
}
