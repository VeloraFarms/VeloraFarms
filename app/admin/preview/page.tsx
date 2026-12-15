import type { Metadata } from "next";
import { Suspense } from "react";
import PreviewClient, { type PreviewView } from "@/components/preview/preview-client";
import { PLACEHOLDER_TESTIMONIALS } from "@/components/views/home-view";
import { adminPages, adminSettings } from "@/lib/server/admin";
import { getCatalog, getTestimonials } from "@/lib/server/catalog";
import { POLICY_KEYS } from "@/lib/types";

export const metadata: Metadata = { title: "Preview" };

const VIEWS: PreviewView[] = ["home", "about", "benefits", "shop", "contact", "product", ...POLICY_KEYS];

/**
 * The live preview shown inside the admin editors (in an iframe). It renders the
 * real storefront pages from saved data; the editor then sends its unsaved
 * changes with postMessage. Admin only: the proxy and adminSettings() check the session.
 */
export default function PreviewPage({ searchParams }: PageProps<"/admin/preview">) {
  return (
    <Suspense>
      <Preview searchParams={searchParams} />
    </Suspense>
  );
}

async function Preview({ searchParams }: Pick<PageProps<"/admin/preview">, "searchParams">) {
  const sp = await searchParams;
  const view = VIEWS.find((v) => v === sp.view) ?? "home";
  const [settings, pages, { products, categories }, featured] = await Promise.all([
    adminSettings(),
    adminPages(),
    getCatalog(),
    getTestimonials(),
  ]);
  return (
    <PreviewClient
      initial={{
        view,
        settings,
        pages,
        products,
        categories,
        testimonials: featured.length > 0 ? featured : PLACEHOLDER_TESTIMONIALS,
      }}
    />
  );
}
