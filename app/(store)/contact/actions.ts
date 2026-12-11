"use server";

import { db } from "@/lib/server/supabase";

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");

const TOPICS = ["General question", "My order", "Bulk or gifting order", "Feedback"];

/** Saves a contact-form message; the admin reads it in Admin > Inquiries. */
export async function sendInquiry(input: {
  name: string;
  phone: string;
  email: string;
  topic: string;
  message: string;
  /** hidden field real visitors leave empty */
  website?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (input.website) return { ok: true }; // a bot filled the hidden field: pretend it worked
  const name = clean(input.name, 80);
  const phone = clean(input.phone, 20);
  const email = clean(input.email, 120).toLowerCase();
  const topic = TOPICS.includes(input.topic) ? input.topic : "General question";
  const message = typeof input.message === "string" ? input.message.trim().slice(0, 3000) : "";
  if (name.length < 2) return { ok: false, error: "Please enter your name." };
  if (!phone && !email) return { ok: false, error: "Please give a phone number or email so we can reply." };
  if (phone && !/^(\+91)?[6-9]\d{9}$/.test(phone.replace(/[\s-]/g, ""))) return { ok: false, error: "Please enter a valid 10-digit mobile number." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (message.length < 5) return { ok: false, error: "Please write your message." };

  const { error } = await db().from("inquiries").insert({ name, phone, email, topic, message });
  if (error) {
    console.error("[inquiry] insert failed", error.message);
    return { ok: false, error: "We could not send your message. Please call or email us instead." };
  }
  return { ok: true };
}
