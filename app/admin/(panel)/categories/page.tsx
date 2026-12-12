import type { Metadata } from "next";
import { Suspense } from "react";
import { adminCategories } from "@/lib/server/admin";
import { PageHeader, Skeleton } from "../../_ui/ui";
import CategoriesManager, { type CategoryRow } from "./CategoriesManager";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <>
      <PageHeader
        title="Categories"
        description="The choices in the shop's Type filter. Set their order, rename or hide them here; pick each product's category in the product editor."
      />
      <Suspense fallback={<Skeleton rows={4} />}>
        <Categories />
      </Suspense>
    </>
  );
}

async function Categories() {
  const list = await adminCategories();
  const rows: CategoryRow[] = list.map(({ category: c, products }) => ({
    id: c.id,
    name: c.name,
    isActive: c.isActive,
    products: products.map((g) => ({
      key: g.key,
      name: g.group?.name ?? g.variants[0].name,
      image: g.variants[0].image,
      shown: g.group ? g.group.isActive : g.variants[0].isActive,
      sizes: g.variants.length,
    })),
  }));
  return <CategoriesManager rows={rows} />;
}
