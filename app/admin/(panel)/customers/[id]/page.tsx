import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatINR } from "@/lib/products";
import { adminCustomer } from "@/lib/server/admin";
import { Badge, Card, CardTitle, formatDate, orderStatusTone, PageHeader, Skeleton } from "../../../_ui/ui";
import BlockButton from "../BlockButton";

export const metadata: Metadata = { title: "Customer" };

const REVIEW_TONE: Record<string, "amber" | "green" | "red"> = { pending: "amber", approved: "green", rejected: "red" };
const REVIEW_LABEL: Record<string, string> = { pending: "To check", approved: "Approved", rejected: "Rejected" };

export default function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  return (
    <Suspense fallback={<Skeleton rows={6} />}>
      <CustomerView params={params} />
    </Suspense>
  );
}

async function CustomerView({ params }: Pick<PageProps<"/admin/customers/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const c = await adminCustomer(id);
  if (!c) notFound();
  const a = c.address;
  const hasAddress = !!(a.address || a.city || a.pincode);
  const phone = a.phone || c.phone;

  return (
    <>
      <div className="mb-3">
        <Link href="/admin/customers" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-700 hover:underline">
          All customers
        </Link>
      </div>
      <PageHeader
        title={c.name}
        description={`Customer since ${formatDate(c.createdAt)} · last login ${c.lastLoginAt ? formatDate(c.lastLoginAt, true) : "never"}`}
        actions={
          <>
            {c.isBlocked ? <Badge tone="red">Blocked</Badge> : <Badge tone="green">Active</Badge>}
            <BlockButton id={c.id} blocked={c.isBlocked} name={c.name} />
          </>
        }
      />

      {/* totals */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Orders", value: String(c.orders) },
          { label: "Spent", value: formatINR(c.spent) },
          { label: "Average order", value: c.orders ? formatINR(Math.round(c.spent / c.orders)) : "-" },
          { label: "Reviews", value: String(c.reviews.length) },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-cream-200 bg-white p-3 sm:p-4">
            <p className="text-sm text-ink-muted">{s.label}</p>
            <p className="mt-1 truncate text-[clamp(1.25rem,1rem+1vw,1.75rem)] font-bold tabular-nums text-forest-900">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-8">
        <div className="flex flex-col gap-6">
          <Card className="p-4 sm:p-5 lg:p-6">
            <CardTitle hint="Cancelled orders are not counted in the totals.">Orders</CardTitle>
            {c.orderList.length === 0 ? (
              <p className="text-ink-muted">No orders yet.</p>
            ) : (
              <ul className="divide-y divide-cream-200">
                {c.orderList.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className="flex min-h-11 items-center justify-between gap-3 py-2.5 hover:underline">
                      <span className="min-w-0">
                        <span className="block font-semibold text-forest-900">{o.orderNumber}</span>
                        <span className="block text-sm text-ink-muted">
                          {formatDate(o.createdAt, true)} · {o.items} {o.items === 1 ? "jar" : "jars"}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="font-semibold tabular-nums">{formatINR(o.total)}</span>
                        <Badge tone={orderStatusTone[o.status]}>{o.status}</Badge>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-4 sm:p-5 lg:p-6">
            <CardTitle>Reviews</CardTitle>
            {c.reviews.length === 0 ? (
              <p className="text-ink-muted">No reviews yet.</p>
            ) : (
              <ul className="divide-y divide-cream-200">
                {c.reviews.map((r) => (
                  <li key={r.id}>
                    <Link href={`/admin/reviews/${r.id}`} className="flex min-h-11 items-center justify-between gap-3 py-2.5 hover:underline">
                      <span className="min-w-0">
                        <span className="block font-semibold text-forest-900">{r.productName}</span>
                        <span className="block text-sm text-ink-muted">{formatDate(r.createdAt)}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span role="img" aria-label={`${r.rating} out of 5 stars`} className="whitespace-nowrap text-gold-600">
                          {"★".repeat(r.rating)}
                          <span className="text-cream-200">{"★".repeat(5 - r.rating)}</span>
                        </span>
                        <Badge tone={REVIEW_TONE[r.status] ?? "amber"}>{REVIEW_LABEL[r.status] ?? r.status}</Badge>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card className="p-4 sm:p-5">
            <CardTitle>Contact</CardTitle>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
              <dt className="text-ink-muted">Email</dt>
              <dd className="break-all">
                <a href={`mailto:${c.email}`} className="text-forest-700 underline">
                  {c.email}
                </a>
              </dd>
              <dt className="text-ink-muted">Mobile</dt>
              <dd>
                {phone ? (
                  <a href={`tel:+91${phone}`} className="text-forest-700 underline">
                    +91 {phone}
                  </a>
                ) : (
                  "-"
                )}
              </dd>
            </dl>
          </Card>

          <Card className="p-4 sm:p-5">
            <CardTitle hint="Saved from their last order.">Address</CardTitle>
            {hasAddress ? (
              <address className="not-italic leading-relaxed">
                {a.address}
                {a.landmark && (
                  <>
                    <br />
                    Near {a.landmark}
                  </>
                )}
                <br />
                {[a.city, a.state].filter(Boolean).join(", ")} {a.pincode}
              </address>
            ) : (
              <p className="text-ink-muted">No address saved yet.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
