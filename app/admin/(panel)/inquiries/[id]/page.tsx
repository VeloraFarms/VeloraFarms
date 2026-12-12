import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatINR } from "@/lib/products";
import { adminInquiry, adminOrdersByPhone } from "@/lib/server/admin";
import { Badge, Card, CardTitle, formatDate, orderStatusTone, PageHeader, Skeleton } from "../../../_ui/ui";
import InquiryActions from "./InquiryActions";

export const metadata: Metadata = { title: "Inquiry" };

export default function InquiryPage({ params }: PageProps<"/admin/inquiries/[id]">) {
  return (
    <Suspense fallback={<Skeleton rows={5} />}>
      <InquiryView params={params} />
    </Suspense>
  );
}

async function InquiryView({ params }: Pick<PageProps<"/admin/inquiries/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const m = await adminInquiry(id);
  if (!m) notFound();
  // orders placed with the same mobile number (saved as 10 digits)
  const mobile = m.phone.replace(/\D/g, "").slice(-10);
  const orders = mobile.length === 10 ? await adminOrdersByPhone(mobile) : [];

  return (
    <>
      <div className="mb-3">
        <Link href="/admin/inquiries" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest-700 hover:underline">
          All inquiries
        </Link>
      </div>
      <PageHeader
        title={m.name}
        description={`${m.topic} · Received ${formatDate(m.createdAt, true)}`}
        actions={<Badge tone={m.status === "resolved" ? "green" : "amber"}>{m.status === "resolved" ? "Done" : "New"}</Badge>}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-8">
        <Card className="p-4 sm:p-5 lg:p-6">
          <CardTitle>Message</CardTitle>
          <p className="max-w-[65ch] whitespace-pre-line text-[1.05rem] leading-relaxed text-ink">{m.message}</p>
          <div className="mt-6 border-t border-cream-200 pt-4">
            <InquiryActions id={m.id} status={m.status} phone={m.phone} email={m.email} topic={m.topic} name={m.name} />
          </div>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="p-4 sm:p-5">
            <CardTitle>Contact</CardTitle>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
              <dt className="text-ink-muted">Name</dt>
              <dd className="font-semibold text-forest-900">{m.name}</dd>
              <dt className="text-ink-muted">Mobile</dt>
              <dd>
                {m.phone ? (
                  <a href={`tel:${m.phone.replace(/[^\d+]/g, "")}`} className="text-forest-700 underline">
                    {m.phone}
                  </a>
                ) : (
                  "-"
                )}
              </dd>
              <dt className="text-ink-muted">Email</dt>
              <dd className="break-all">
                {m.email ? (
                  <a href={`mailto:${m.email}`} className="text-forest-700 underline">
                    {m.email}
                  </a>
                ) : (
                  "-"
                )}
              </dd>
              <dt className="text-ink-muted">Topic</dt>
              <dd>{m.topic}</dd>
            </dl>
          </Card>

          <Card className="p-4 sm:p-5">
            <CardTitle hint={mobile.length === 10 ? "Placed with the same mobile number." : "No mobile number to look up orders."}>Their orders</CardTitle>
            {orders.length === 0 ? (
              <p className="text-ink-muted">No orders found.</p>
            ) : (
              <ul className="divide-y divide-cream-200">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className="flex min-h-11 items-center justify-between gap-3 py-2 hover:underline">
                      <span>
                        <span className="font-semibold text-forest-900">{o.orderNumber}</span>
                        <span className="block text-sm text-ink-muted">{formatDate(o.createdAt)}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="tabular-nums">{formatINR(o.total)}</span>
                        <Badge tone={orderStatusTone[o.status]}>{o.status}</Badge>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
