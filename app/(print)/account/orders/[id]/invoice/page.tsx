import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { OrderInvoice } from "@/components/order-invoice";
import { PrintButton } from "@/components/print-button";
import { btnForest } from "@/components/ui";
import { getSettings } from "@/lib/server/catalog";
import { toOrder } from "@/lib/server/mappers";
import { currentCustomer } from "@/lib/server/session";
import { db } from "@/lib/server/supabase";

export const metadata: Metadata = {
  title: "Invoice",
  robots: { index: false },
};

/**
 * A customer's invoice for one of their orders, from My Orders. Outside the store
 * layout on purpose: no header, footer or tab bar, so it prints as a clean A4 page.
 */
export default function InvoicePage({ params }: PageProps<"/account/orders/[id]/invoice">) {
  return (
    <main className="min-h-dvh bg-cream-100/70 print:bg-white">
      <Suspense fallback={<div aria-busy="true" className="mx-auto mt-24 h-[70vh] w-[min(100%-2rem,210mm)] animate-pulse rounded-2xl bg-white" />}>
        <Invoice params={params} />
      </Suspense>
    </main>
  );
}

async function Invoice({ params }: Pick<PageProps<"/account/orders/[id]/invoice">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const me = await currentCustomer();
  if (!me) redirect(`/login?next=/account/orders/${id}/invoice`);

  // only the customer's own orders
  const [{ data }, { store }] = await Promise.all([
    db().from("placed_orders").select("*").eq("id", id).eq("customer_id", me.id).maybeSingle(),
    getSettings(),
  ]);
  if (!data) notFound();
  const order = toOrder(data);

  return (
    <>
      <div className="sticky top-0 z-10 border-b border-cream-200 bg-cream-50/95 backdrop-blur print:hidden">
        <div className="container-main flex min-h-[clamp(64px,5vw,80px)] flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
          <Link href="/account" className="inline-flex min-h-11 items-center font-semibold text-forest-800 underline-offset-4 hover:underline">
            Back to My Orders
          </Link>
          <PrintButton className={btnForest} />
        </div>
      </div>
      <div className="mx-auto my-[clamp(1rem,3vw,2.5rem)] w-[min(100%-1.5rem,210mm)] rounded-2xl bg-white p-[clamp(1rem,4vw,12mm)] shadow-sm ring-1 ring-cream-200 print:m-0 print:w-auto print:rounded-none print:p-0 print:shadow-none print:ring-0">
        <OrderInvoice order={order} store={store} audience="customer" />
      </div>
      <p className="mx-auto mb-10 max-w-[60ch] px-4 text-center text-ink-muted print:hidden">
        Choose &ldquo;Save as PDF&rdquo; in the print window to keep a copy.
      </p>
    </>
  );
}
