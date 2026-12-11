import type { Metadata } from "next";
import { Suspense } from "react";
import { adminCategories } from "@/lib/server/admin";
import { PageHeader, Skeleton } from "../../../_ui/ui";
import ProductForm from "../ProductForm";

export const metadata: Metadata = { title: "Add Product" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader title="Add Product" description="Add one jar size. For another size of the same ghee, add another product in the same category." />
      <Suspense fallback={<Skeleton rows={6} />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  const categories = await adminCategories();
  return <ProductForm categories={categories} />;
}
