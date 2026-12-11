import type { Metadata } from "next";
import { Suspense } from "react";
import { adminSettings } from "@/lib/server/admin";
import { PageHeader, Skeleton } from "../../_ui/ui";
import DeliveryForm from "./DeliveryForm";

export const metadata: Metadata = { title: "Delivery" };

export default function DeliveryPage() {
  return (
    <>
      <PageHeader title="Delivery" description="Delivery charges for every order. Changes show on the shop, cart and checkout right away." />
      <Suspense fallback={<Skeleton rows={3} />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  const { delivery } = await adminSettings();
  return <DeliveryForm initial={delivery} />;
}
