import type { Metadata } from "next";
import { Suspense } from "react";
import { adminCategoryList, adminNextPosition } from "@/lib/server/admin";
import { PageHeader, Skeleton } from "../../../_ui/ui";
import ProductForm from "../ProductForm";

export const metadata: Metadata = { title: "Add Product" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader title="Add Product" description="Add a kind of ghee with all its sizes. Each size gets its own photos, price and stock." />
      <Suspense fallback={<Skeleton rows={6} />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  const [position, categories] = await Promise.all([adminNextPosition(), adminCategoryList()]);
  return <ProductForm position={position} categories={categories} />;
}
