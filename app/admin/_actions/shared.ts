import "server-only";
import { revalidateTag } from "next/cache";
import { TAGS } from "@/lib/server/catalog";
import { env } from "@/lib/server/env";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

export const fail = (error: string): ActionResult<never> => ({ ok: false, error });

/** Runs an admin action and turns thrown errors into a message for the form. */
export async function attempt<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await fn();
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (/duplicate key|unique/i.test(msg)) return fail("That name, link or code is already used. Please choose another.");
    // Messages written for people by the database functions (schema.sql).
    const i = msg.indexOf("ORDER: ");
    if (i >= 0) return fail(msg.slice(i + 7));
    if (msg.startsWith("Please log in")) return fail(msg);
    console.error("Admin action failed", e);
    return fail("Something went wrong. Please try again.");
  }
}

/** The storefront shows admin changes on its next request. */
export const refreshShop = (...tags: (keyof typeof TAGS)[]) => tags.forEach((t) => revalidateTag(TAGS[t], { expire: 0 }));

export const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export const int = (v: unknown, min = 0, max = 10_000_000) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Only images the site can show: its own /images or ImageKit. */
export function isImageUrl(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 1000) return false;
  if (/^\/images\/[\w.-]+$/.test(v)) return true;
  try {
    const u = new URL(v);
    const endpoint = new URL(env.imagekitUrlEndpoint);
    return u.protocol === "https:" && (u.hostname === "ik.imagekit.io" || u.hostname === endpoint.hostname);
  } catch {
    return false;
  }
}

export const imageList = (v: unknown, max: number) => (Array.isArray(v) ? v.filter(isImageUrl).slice(0, max) : []);

export const lines = (v: unknown, maxItems: number, maxLen: number) =>
  (Array.isArray(v) ? v : [])
    .map((x) => text(x, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
