import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { adminPages } from "@/lib/server/admin";
import type { PageKey } from "@/lib/types";
import { FilterTabs, PageHeader, Skeleton } from "../../../_ui/ui";
import PageEditor from "./PageEditor";

const TABS: { key: PageKey; label: string }[] = [
  { key: "home", label: "Home" },
  { key: "about", label: "About" },
  { key: "benefits", label: "Benefits" },
  { key: "shop", label: "Shop" },
  { key: "contact", label: "Contact" },
  { key: "policies", label: "Policies" },
];

export async function generateMetadata({ params }: PageProps<"/admin/pages/[page]">): Promise<Metadata> {
  const { page } = await params;
  const tab = TABS.find((t) => t.key === page);
  return { title: tab ? `${tab.label} Page` : "Pages" };
}

export default function PagesPage({ params }: PageProps<"/admin/pages/[page]">) {
  return (
    <>
      <PageHeader title="Pages" description="Change the words, pictures and sections of every page. The preview shows your changes as you type; Save puts them on the site." />
      <Suspense fallback={<Skeleton rows={6} />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/pages/[page]">, "params">) {
  const { page } = await params;
  const tab = TABS.find((t) => t.key === page);
  if (!tab) notFound();
  const pages = await adminPages();
  return (
    <>
      <FilterTabs label="Pages" items={TABS.map((t) => ({ href: `/admin/pages/${t.key}`, label: t.label, active: t.key === tab.key }))} />
      {/* keyed so switching tabs starts a fresh editor */}
      <PageEditor key={tab.key} page={tab.key} pages={pages} />
    </>
  );
}
