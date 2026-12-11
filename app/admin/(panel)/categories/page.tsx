import type { Metadata } from "next";
import { Suspense } from "react";
import { adminCategories } from "@/lib/server/admin";
import { PageHeader, Skeleton } from "../../_ui/ui";
import CategoriesManager from "./CategoriesManager";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <>
      <PageHeader
        title="Categories"
        description="Categories are the filters on the shop page. Jar sizes in the same category are shown together as a size picker."
      />
      <Suspense fallback={<Skeleton rows={3} />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  return <CategoriesManager categories={await adminCategories()} />;
}
