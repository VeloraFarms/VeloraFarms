import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { couponLabel, formatINR } from "@/lib/products";
import type { Coupon } from "@/lib/types";
import { adminCoupons } from "@/lib/server/admin";
import { RowLink } from "../../_ui/RowLink";
import { Badge, btn, EmptyState, formatDate, PageHeader, Skeleton } from "../../_ui/ui";
import { couponState } from "./couponState";

export const metadata: Metadata = { title: "Coupons" };

export default function CouponsPage() {
  return (
    <>
      <PageHeader
        title="Coupons"
        description="Discount codes for checkout. Open a coupon to change or delete it. Turn on “Suggest at checkout” to show a coupon to every customer as an offer they can apply with one tap."
        actions={
          <Link href="/admin/coupons/new" className={btn.gold}>
            Add Coupon
          </Link>
        }
      />
      <Suspense fallback={<Skeleton rows={4} />}>
        <List />
      </Suspense>
    </>
  );
}

const uses = (c: Coupon) => `${c.usedCount}${c.usageLimit !== null ? ` of ${c.usageLimit}` : ""}`;

function dates(c: Coupon) {
  if (c.startsAt && c.expiresAt) return `${formatDate(c.startsAt)} to ${formatDate(c.expiresAt)}`;
  if (c.startsAt) return `From ${formatDate(c.startsAt)}`;
  if (c.expiresAt) return `Until ${formatDate(c.expiresAt)}`;
  return "Always";
}

async function List() {
  const coupons = await adminCoupons();

  if (coupons.length === 0) {
    return <EmptyState title="No coupons yet">Create one, like WELCOME10 for 10% off a first order.</EmptyState>;
  }

  return (
    <>
      {/* phones: one card per coupon */}
      <ul className="flex flex-col gap-3 md:hidden">
        {coupons.map((c) => {
          const s = couponState(c);
          return (
            <li key={c.id}>
              <Link href={`/admin/coupons/${c.id}`} className="block rounded-xl border border-cream-200 bg-white p-4 hover:border-forest-700">
                <div className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate font-mono text-lg font-bold tracking-wide text-forest-900">{c.code}</span>
                    <span className="block text-ink">{couponLabel(c)}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone={s.tone}>{s.label}</Badge>
                    {c.showAtCheckout && <Badge tone="dark">Suggested</Badge>}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink-muted">
                  Used {uses(c)} · {dates(c)}
                  {c.minOrder > 0 ? ` · Orders from ${formatINR(c.minOrder)}` : ""}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* tablet and up: table, the whole row opens the coupon */}
      <div className="hidden overflow-x-auto rounded-xl border border-cream-200 bg-white md:block">
        <table className="w-full text-left">
          <thead className="border-b border-cream-200 bg-cream-50 text-sm text-ink-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Code</th>
              <th className="px-4 py-3 font-semibold">Discount</th>
              <th className="hidden px-4 py-3 font-semibold lg:table-cell">Min order</th>
              <th className="px-4 py-3 font-semibold">Used</th>
              <th className="hidden px-4 py-3 font-semibold xl:table-cell">Valid</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-200">
            {coupons.map((c) => {
              const s = couponState(c);
              return (
                <RowLink key={c.id} href={`/admin/coupons/${c.id}`} className="transition-colors hover:bg-cream-100/70">
                  <td className="px-4 py-3">
                    <Link href={`/admin/coupons/${c.id}`} className="font-mono font-bold tracking-wide text-forest-800 underline-offset-2 hover:underline">
                      {c.code}
                    </Link>
                    {c.description && <span className="block max-w-[28ch] truncate text-sm text-ink-muted">{c.description}</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{couponLabel(c)}</td>
                  <td className="hidden whitespace-nowrap px-4 py-3 tabular-nums lg:table-cell">{c.minOrder > 0 ? formatINR(c.minOrder) : "None"}</td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums">{uses(c)}</td>
                  <td className="hidden whitespace-nowrap px-4 py-3 text-sm text-ink-muted xl:table-cell">{dates(c)}</td>
                  <td className="px-4 py-3">
                    <span className="flex flex-wrap gap-1.5">
                      <Badge tone={s.tone}>{s.label}</Badge>
                      {c.showAtCheckout && <Badge tone="dark">Suggested</Badge>}
                    </span>
                  </td>
                </RowLink>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
