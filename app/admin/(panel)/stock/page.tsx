import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { adminProducts, adminStockMovements } from "@/lib/server/admin";
import { Card, CardTitle, formatDate, PageHeader, Skeleton } from "../../_ui/ui";
import StockManager from "./StockManager";

export const metadata: Metadata = { title: "Stock" };

export default function StockPage() {
  return (
    <>
      <PageHeader
        title="Stock"
        description="Jars in stock for each product. Orders take stock out automatically, and cancelling an order puts it back."
      />
      <Suspense fallback={<Skeleton rows={6} />}>
        <Stock />
      </Suspense>
    </>
  );
}

const REASON: Record<string, string> = {
  order: "Order",
  cancel: "Order cancelled",
  reopen: "Order reopened",
  restock: "Restocked",
  adjust: "Adjusted",
  initial: "Opening stock",
};

async function Stock() {
  const [products, moves] = await Promise.all([adminProducts(), adminStockMovements()]);
  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      <StockManager
        products={products.map((p) => ({
          id: p.id,
          name: `${p.name} ${p.sizeLabel}`,
          image: p.image,
          stock: p.stock,
          lowStockAt: p.lowStockAt,
          isActive: p.isActive,
        }))}
      />

      <Card className="p-4 sm:p-5 lg:p-6">
        <CardTitle hint="The latest 60 changes, newest first.">Stock history</CardTitle>
        {moves.length === 0 ? (
          <p className="text-ink-muted">No stock changes yet.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[36rem] text-left">
              <thead className="border-b border-cream-200 text-sm text-ink-muted">
                <tr>
                  <th className="px-4 py-2 font-semibold sm:pl-0">When</th>
                  <th className="px-4 py-2 font-semibold">Product</th>
                  <th className="px-4 py-2 text-right font-semibold">Change</th>
                  <th className="px-4 py-2 text-right font-semibold">After</th>
                  <th className="px-4 py-2 font-semibold">Why</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {moves.map((m) => (
                  <tr key={m.id}>
                    <td className="whitespace-nowrap px-4 py-2.5 text-sm text-ink-muted sm:pl-0">{formatDate(m.createdAt, true)}</td>
                    <td className="px-4 py-2.5">{m.productName}</td>
                    <td className={`px-4 py-2.5 text-right font-semibold tabular-nums ${m.change > 0 ? "text-forest-700" : "text-red-700"}`}>
                      {m.change > 0 ? `+${m.change}` : m.change}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{m.stockAfter}</td>
                    <td className="px-4 py-2.5 text-sm">
                      {REASON[m.reason] ?? m.reason}
                      {m.orderId && m.orderNumber && (
                        <>
                          {" "}
                          <Link href={`/admin/orders/${m.orderId}`} className="font-semibold text-forest-700 underline">
                            {m.orderNumber}
                          </Link>
                        </>
                      )}
                      {m.note && <span className="block text-ink-muted">{m.note}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
