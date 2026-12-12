import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { adminCategoryList, adminProductGroup, adminStockMovements } from "@/lib/server/admin";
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
  const group = await adminProductGroup(id);
  if (!group) notFound();
  // a link to one size (old bookmark, low stock list) opens its product
  if (group.key !== id) redirect(`/admin/products/${group.key}`);
  const [moves, categories] = await Promise.all([adminStockMovements(group.variants.map((v) => v.id), 40), adminCategoryList()]);
  const sizeOf = new Map(group.variants.map((v) => [v.id, v.sizeLabel]));
  const name = group.group?.name ?? group.variants[0].name;
  // the form starts again from the saved values after a save that changed stock or sizes
  const formKey = group.variants.map((v) => `${v.id}:${v.stock}`).join(",");
  return (
    <>
      <PageHeader title={name} description="Everything about this product in one place: details, each size's photos, price and stock. One Save button saves it all." />
      <ProductForm
        key={formKey}
        groupKey={group.key}
        group={group.group}
        categories={categories}
        variants={group.variants}
        position={group.group?.sortOrder ?? 0}
        history={moves.map((m) => ({
          id: m.id,
          size: sizeOf.get(m.productId) ?? "",
          change: m.change,
          stockAfter: m.stockAfter,
          reason: m.reason,
          note: m.note,
          orderId: m.orderId,
          orderNumber: m.orderNumber,
          createdAt: m.createdAt,
        }))}
      />
    </>
  );
}
