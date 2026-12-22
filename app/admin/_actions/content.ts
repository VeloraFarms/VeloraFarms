"use server";

import { cleanPage, PAGE_KEYS } from "@/lib/pages";
import { cleanContent, cleanDelivery, cleanStore } from "@/lib/settings";
import { requireAdmin } from "@/lib/server/session";
import { db, must } from "@/lib/server/supabase";
import type { ContentSettings, DeliverySettings, PageContent, PageKey, StoreSettings } from "@/lib/types";
import { attempt, fail, refreshShop, type ActionResult } from "./shared";

// ---------------- settings ----------------

async function saveSetting(key: "store" | "delivery" | "content" | PageKey, value: unknown) {
  must(await db().from("settings").upsert({ key, value }).select("key").single());
  refreshShop("settings");
}

/** Store details, plus the private email that gets new-order alerts (empty = the store email). */
export async function saveStoreSettings(input: StoreSettings, orderAlertEmail: string): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const v = cleanStore(input);
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return fail("Please enter a valid email address.");
    if (v.phone && v.phone.replace(/\D/g, "").length < 10) return fail("Please enter a valid phone number.");
    if (v.phone2 && v.phone2.replace(/\D/g, "").length < 10) return fail("Please enter a valid secondary phone number.");
    for (const [k, label] of [["instagram", "Instagram"], ["facebook", "Facebook"], ["youtube", "YouTube"]] as const) {
      const raw = String(input[k] ?? "").trim();
      if (raw && !v[k]) return fail(`The ${label} link must start with https://`);
    }
    const alert = String(orderAlertEmail ?? "").trim().toLowerCase().slice(0, 120);
    if (alert && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(alert)) return fail("Please enter a valid order alert email.");
    // saved next to the store details; the public settings (cleanStore) never include it
    await saveSetting("store", { ...v, orderAlertEmail: alert });
    return { ok: true };
  });
}

export async function saveDeliverySettings(input: DeliverySettings): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const v = cleanDelivery(input);
    if (!Number.isInteger(Number(input.flatFee)) || Number(input.flatFee) < 0) return fail("Delivery charge must be a whole number of rupees.");
    if (!Number.isInteger(Number(input.freeAbove)) || Number(input.freeAbove) < 0) return fail("Free delivery amount must be a whole number of rupees.");
    await saveSetting("delivery", v);
    return { ok: true };
  });
}

export async function saveContentSettings(input: ContentSettings): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    await saveSetting("content", cleanContent(input));
    return { ok: true };
  });
}

// ---------------- page content (Admin > Pages) ----------------

export async function savePage<K extends PageKey>(key: K, input: PageContent[K]): Promise<ActionResult<PageContent[K]>> {
  return attempt<PageContent[K]>(async () => {
    await requireAdmin();
    if (!PAGE_KEYS.includes(key)) return fail("Unknown page.");
    const value = cleanPage(key, input);
    await saveSetting(key, value);
    return { ok: true, data: value };
  });
}

// ---------------- reviews ----------------

export async function setReviewStatus(id: string, status: "approved" | "rejected" | "pending"): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (!["approved", "rejected", "pending"].includes(status)) return fail("Unknown status.");
    const patch = status === "approved" ? { status } : { status, is_featured: false };
    must(await db().from("reviews").update(patch).eq("id", id).select("id").single());
    refreshShop("reviews");
    return { ok: true };
  });
}

export async function setReviewFeatured(id: string, featured: boolean): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const { data } = await db().from("reviews").select("status").eq("id", id).single();
    if (featured && data?.status !== "approved") return fail("Approve the review first.");
    must(await db().from("reviews").update({ is_featured: featured }).eq("id", id).select("id").single());
    refreshShop("reviews");
    return { ok: true };
  });
}

export async function deleteReview(id: string): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    must(await db().from("reviews").delete().eq("id", id).select("id").single());
    refreshShop("reviews");
    return { ok: true };
  });
}

// ---------------- inquiries ----------------

export async function setInquiryStatus(id: string, status: "resolved" | "unresolved"): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (status !== "resolved" && status !== "unresolved") return fail("Unknown status.");
    must(await db().from("inquiries").update({ status }).eq("id", id).select("id").single());
    return { ok: true };
  });
}

export async function deleteInquiry(id: string): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    must(await db().from("inquiries").delete().eq("id", id).select("id").single());
    return { ok: true };
  });
}

// ---------------- customers ----------------

export async function setCustomerBlocked(id: string, blocked: boolean): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    must(await db().from("customers").update({ is_blocked: blocked }).eq("id", id).select("id").single());
    return { ok: true };
  });
}
