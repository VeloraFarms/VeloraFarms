import type { Metadata } from "next";
import { Suspense } from "react";
import { adminInquiries } from "@/lib/server/admin";
import { FilterTabs, PageHeader, Skeleton } from "../../_ui/ui";
import InquiriesManager from "./InquiriesManager";

export const metadata: Metadata = { title: "Inquiries" };

export default function InquiriesPage({ searchParams }: PageProps<"/admin/inquiries">) {
  return (
    <>
      <PageHeader title="Inquiries" description="Messages sent from the Contact page." />
      <Suspense fallback={<Skeleton rows={4} />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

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
      <InquiriesManager items={items} />
    </>
  );
}
