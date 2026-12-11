import type { Metadata } from "next";
import { Suspense } from "react";
import { formatINR } from "@/lib/products";
import { adminCustomers } from "@/lib/server/admin";
import { Badge, btn, EmptyState, formatDate, inputCls, PageHeader, Skeleton } from "../../_ui/ui";
import BlockButton from "./BlockButton";

export const metadata: Metadata = { title: "Customers" };

export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <>
      <PageHeader title="Customers" description="People who created an account. Guest orders are on the Orders page." />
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
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {customers.map((c) => (
            <li key={c.id} className="flex flex-col rounded-xl border border-cream-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-forest-900">{c.name}</span>
                  <a href={`mailto:${c.email}`} className="block truncate text-sm text-forest-700 underline">
                    {c.email}
                  </a>
                  {c.phone && <span className="block text-sm text-ink-muted">+91 {c.phone}</span>}
                </span>
                {c.isBlocked && <Badge tone="red">Blocked</Badge>}
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-ink-muted">Orders</dt>
                  <dd className="font-semibold tabular-nums">{c.orders}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Spent</dt>
                  <dd className="font-semibold tabular-nums">{formatINR(c.spent)}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Joined</dt>
                  <dd>{formatDate(c.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-ink-muted">Last login</dt>
                  <dd>{c.lastLoginAt ? formatDate(c.lastLoginAt) : "Never"}</dd>
                </div>
              </dl>
              <div className="mt-auto flex flex-wrap gap-2 pt-3">
                {c.phone && (
                  <a href={`/admin/orders?q=${encodeURIComponent(c.phone)}`} className={`${btn.secondary} flex-1`}>
                    See Orders
                  </a>
                )}
                <BlockButton id={c.id} blocked={c.isBlocked} name={c.name} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
