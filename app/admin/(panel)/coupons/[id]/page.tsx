import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { couponLabel, formatINR } from "@/lib/products";
import { adminCoupon } from "@/lib/server/admin";
import { Badge, Card, CardTitle, formatDate, PageHeader, Skeleton } from "../../../_ui/ui";
import CouponForm from "../CouponForm";
import { couponState } from "../couponState";

export const metadata: Metadata = { title: "Coupon" };

export default function CouponPage({ params }: PageProps<"/admin/coupons/[id]">) {
  return (
    <Suspense fallback={<Skeleton rows={5} />}>
      <CouponView params={params} />
    </Suspense>
  );
}

async function CouponView({ params }: Pick<PageProps<"/admin/coupons/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const c = await adminCoupon(id);
  if (!c) notFound();
  const s = couponState(c);

  const rows: [string, string][] = [
    ["Discount", couponLabel(c)],
    ["Min order", c.minOrder > 0 ? formatINR(c.minOrder) : "None"],
    ["Used", `${c.usedCount}${c.usageLimit !== null ? ` of ${c.usageLimit}` : ""} times`],
    ["Starts", c.startsAt ? formatDate(c.startsAt) : "Right away"],
    ["Ends", c.expiresAt ? formatDate(c.expiresAt) : "Never"],
  ];

  return (
    <>
      <div className="mb-3">
        <Link href="/admin/coupons" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-700 hover:underline">
          All coupons
        </Link>
      </div>
      <PageHeader
        title={c.code}
        description={c.description || couponLabel(c)}
        actions={
          <span className="flex flex-wrap gap-1.5">
            <Badge tone={s.tone}>{s.label}</Badge>
            {c.showAtCheckout && <Badge tone="dark">Suggested at checkout</Badge>}
          </span>
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-8">
        <CouponForm key={c.id} coupon={c} />
        <Card className="p-4 sm:p-5">
          <CardTitle>Summary</CardTitle>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
            {rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-ink-muted">{k}</dt>
                <dd className="font-medium tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </>
  );
}
