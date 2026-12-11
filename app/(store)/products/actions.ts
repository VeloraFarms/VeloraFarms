"use server";

import { currentCustomer } from "@/lib/server/session";
import { db } from "@/lib/server/supabase";

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");

/** A logged-in customer reviews a product. It waits for the admin's approval. */
export async function submitReview(input: {
  productId: string;
  rating: number;
  name: string;
  title: string;
  body: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const customer = await currentCustomer();
  if (!customer) return { ok: false, error: "Please log in again to write a review." };

  const rating = Math.floor(Number(input.rating));
  const name = text(input.name, 60);
  const title = text(input.title, 80);
  const body = typeof input.body === "string" ? input.body.trim().slice(0, 1500) : "";
  if (!(rating >= 1 && rating <= 5)) return { ok: false, error: "Please choose a star rating." };
  if (name.length < 2) return { ok: false, error: "Please enter your name." };
  if (body.length < 10) return { ok: false, error: "Please write a few words about the ghee." };
  if (!/^[0-9a-f-]{36}$/i.test(String(input.productId))) return { ok: false, error: "This product was not found." };

  const { error } = await db().from("reviews").insert({
    product_id: input.productId,
    customer_id: customer.id,
    name,
    title,
    body,
    rating,
  });
  if (error) {
    if (/duplicate|unique/i.test(error.message)) return { ok: false, error: "You have already reviewed this ghee." };
    if (/foreign key/i.test(error.message)) return { ok: false, error: "This product was not found." };
    console.error("[review] insert failed", error.message);
    return { ok: false, error: "We could not save your review. Please try again." };
  }
  return { ok: true };
}
