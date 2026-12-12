import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { formatINR } from "@/lib/products";
import { adminCustomers } from "@/lib/server/admin";
import { RowLink } from "../../_ui/RowLink";
import { Badge, btn, EmptyState, formatDate, inputCls, PageHeader, Skeleton } from "../../_ui/ui";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <>
      <PageHeader title="Customers" description="People who created an account. Open one to see their address, orders and reviews. Guest orders are on the Orders page." />
      <Suspense fallback={<Skeleton rows={6} />}>
        <Customers searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Customers({ searchParams }: Pick<PageProps<"/admin/customers">, "searchParams">) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? "";
  const customers = await adminCustomers(q);
  return (
    <>
      <form action="/admin/customers" className="mb-4 flex gap-2">
        <label htmlFor="cust-q" className="sr-only">
          Search customers
        </label>
        <input id="cust-q" name="q" type="search" defaultValue={q} placeholder="Search by name, email or phone" className={`${inputCls} max-w-xl`} />
        <button type="submit" className={btn.secondary}>
          Search
        </button>
      </form>

      {customers.length === 0 ? (
        <EmptyState title={q ? "No customers match your search" : "No customer accounts yet"} />
      ) : (
        <>
          {/* phones: one card per customer */}
          <ul className="flex flex-col gap-3 md:hidden">
            {customers.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/customers/${c.id}`} className="block rounded-xl border border-cream-200 bg-white p-4 hover:border-forest-700">
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-forest-900">{c.name}</span>
                      <span className="block truncate text-sm text-ink-muted">{c.email}</span>
                    </span>
                    {c.isBlocked && <Badge tone="red">Blocked</Badge>}
                  </div>
                  <div className="mt-2 flex items-end justify-between gap-3 text-sm">
                    <span className="text-ink-muted">
                      {c.orders} {c.orders === 1 ? "order" : "orders"} · joined {formatDate(c.createdAt)}
                    </span>
                    <span className="text-base font-bold tabular-nums">{formatINR(c.spent)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* tablet and up: table, the whole row opens the customer */}
          <div className="hidden overflow-x-auto rounded-xl border border-cream-200 bg-white md:block">
            <table className="w-full text-left">
              <thead className="border-b border-cream-200 bg-cream-50 text-sm text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="hidden px-4 py-3 font-semibold lg:table-cell">Mobile</th>
                  <th className="px-4 py-3 text-right font-semibold">Orders</th>
                  <th className="px-4 py-3 text-right font-semibold">Spent</th>
                  <th className="hidden px-4 py-3 font-semibold xl:table-cell">Joined</th>
                  <th className="hidden px-4 py-3 font-semibold xl:table-cell">Last login</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {customers.map((c) => (
                  <RowLink key={c.id} href={`/admin/customers/${c.id}`} className="transition-colors hover:bg-cream-100/70">
                    <td className="px-4 py-3">
                      <Link href={`/admin/customers/${c.id}`} className="font-semibold text-forest-800 underline-offset-2 hover:underline">
                        {c.name}
                      </Link>
                      <span className="block break-all text-sm text-ink-muted">{c.email}</span>
                    </td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-sm lg:table-cell">{c.phone ? `+91 ${c.phone}` : "-"}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{c.orders}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">{formatINR(c.spent)}</td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-sm text-ink-muted xl:table-cell">{formatDate(c.createdAt)}</td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-sm text-ink-muted xl:table-cell">{c.lastLoginAt ? formatDate(c.lastLoginAt) : "Never"}</td>
                    <td className="px-4 py-3">{c.isBlocked ? <Badge tone="red">Blocked</Badge> : <Badge tone="green">Active</Badge>}</td>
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
