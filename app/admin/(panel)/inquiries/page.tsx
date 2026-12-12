import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { adminInquiries } from "@/lib/server/admin";
import { RowLink } from "../../_ui/RowLink";
import { Badge, EmptyState, FilterTabs, formatDate, PageHeader, Skeleton } from "../../_ui/ui";

export const metadata: Metadata = { title: "Inquiries" };

export default function InquiriesPage({ searchParams }: PageProps<"/admin/inquiries">) {
  return (
    <>
      <PageHeader title="Inquiries" description="Messages sent from the Contact page. Open one to read it in full and reply." />
      <Suspense fallback={<Skeleton rows={4} />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const StatusBadge = ({ status }: { status: "unresolved" | "resolved" }) => (
  <Badge tone={status === "resolved" ? "green" : "amber"}>{status === "resolved" ? "Done" : "New"}</Badge>
);

async function List({ searchParams }: Pick<PageProps<"/admin/inquiries">, "searchParams">) {
  const sp = await searchParams;
  const status = (Array.isArray(sp.status) ? sp.status[0] : sp.status) || "unresolved";
  const items = await adminInquiries(status);
  return (
    <>
      <FilterTabs
        label="Inquiry status"
        items={[
          { key: "unresolved", label: "New" },
          { key: "resolved", label: "Done" },
          { key: "all", label: "All" },
        ].map((t) => ({ href: `/admin/inquiries?status=${t.key}`, label: t.label, active: status === t.key }))}
      />

      {items.length === 0 ? (
        <EmptyState title={status === "unresolved" ? "No new messages" : "No messages here"}>
          {status === "unresolved" ? "Messages from the Contact page show up here." : undefined}
        </EmptyState>
      ) : (
        <>
          {/* phones: one card per message */}
          <ul className="flex flex-col gap-3 md:hidden">
            {items.map((m) => (
              <li key={m.id}>
                <Link href={`/admin/inquiries/${m.id}`} className="block rounded-xl border border-cream-200 bg-white p-4 hover:border-forest-700">
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className={`block truncate text-forest-900 ${m.status === "unresolved" ? "font-bold" : "font-semibold"}`}>{m.name}</span>
                      <span className="block text-sm text-ink-muted">
                        {m.topic} · {formatDate(m.createdAt, true)}
                      </span>
                    </span>
                    <StatusBadge status={m.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* tablet and up: table, the whole row opens the message */}
          <div className="hidden overflow-x-auto rounded-xl border border-cream-200 bg-white md:block">
            <table className="w-full text-left">
              <thead className="border-b border-cream-200 bg-cream-50 text-sm text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">From</th>
                  <th className="px-4 py-3 font-semibold">Topic</th>
                  <th className="px-4 py-3 font-semibold">Received</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {items.map((m) => (
                  <RowLink key={m.id} href={`/admin/inquiries/${m.id}`} className="transition-colors hover:bg-cream-100/70">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/inquiries/${m.id}`}
                        className={`text-forest-800 underline-offset-2 hover:underline ${m.status === "unresolved" ? "font-bold" : "font-semibold"}`}
                      >
                        {m.name}
                      </Link>
                      <span className="block text-sm text-ink-muted">{m.phone || m.email}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm">{m.topic}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-ink-muted">{formatDate(m.createdAt, true)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={m.status} />
                    </td>
                  </RowLink>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
