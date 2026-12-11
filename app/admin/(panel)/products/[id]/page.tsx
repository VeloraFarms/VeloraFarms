import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { adminCategories, adminProduct } from "@/lib/server/admin";
import { PageHeader, Skeleton } from "../../../_ui/ui";
import ProductForm from "../ProductForm";

export const metadata: Metadata = { title: "Edit Product" };

export default function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<Skeleton rows={6} />}>
      <Form params={params} />
    </Suspense>
  );
}

async function Form({ params }: Pick<PageProps<"/admin/products/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [product, categories] = await Promise.all([adminProduct(id), adminCategories()]);
  if (!product) notFound();
  return (
    <>
      <PageHeader title={`${product.name} ${product.sizeLabel}`} description="Edit the details shown on the shop. Stock is changed on the Stock page." />
      <ProductForm product={product} categories={categories} />
    </>
  );
}
