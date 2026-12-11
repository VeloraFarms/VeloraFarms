import { currentCustomer } from "@/lib/server/session";
import { db } from "@/lib/server/supabase";
import { ReviewLoginPrompt } from "./product-reviews";
import { ReviewForm } from "./review-form";

/** The write-a-review box: a login prompt, the form, or a note that they already reviewed. */
export async function ReviewComposer({ productId, productName, slug }: { productId: string; productName: string; slug: string }) {
  const customer = await currentCustomer();
  if (!customer) return <ReviewLoginPrompt slug={slug} />;

  const { data } = await db()
    .from("reviews")
    .select("status")
    .eq("customer_id", customer.id)
    .eq("product_id", productId)
    .maybeSingle();
  if (data) {
    return (
      <p className="rounded-2xl border border-cream-200 bg-cream-100 px-5 py-4 text-ink">
        {data.status === "approved"
          ? "Thank you, your review of this ghee is published below."
          : data.status === "pending"
            ? "Thank you for your review. It will appear here once we have checked it."
            : "You have already reviewed this ghee."}
      </p>
    );
  }
  return <ReviewForm productId={productId} productName={productName} defaultName={customer.name} />;
}
