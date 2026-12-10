import type { Metadata } from "next";
import { OrderConfirmation } from "@/components/order-confirmation";

export const metadata: Metadata = {
  title: "Order Confirmed",
  robots: { index: false },
};

export default function OrderConfirmedPage() {
  return (
    <main className="flex-1 bg-cream-100/50">
      <div className="container-main section-y">
        <OrderConfirmation />
      </div>
    </main>
  );
}
