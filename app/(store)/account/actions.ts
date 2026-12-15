"use server";

import { redirect } from "next/navigation";
import { safeNext } from "@/lib/safe-next";
import {
  checkPassword,
  createResetToken,
  currentCustomer,
  endCustomerSession,
  hashPassword,
  passwordProblem,
  readResetToken,
  RESET_MINUTES,
  startCustomerSession,
} from "@/lib/server/session";
import { emailEnabled, sendPasswordReset, sendWelcome } from "@/lib/server/email";
import { SITE_URL } from "@/lib/site";
import { shiprocketEnabled } from "@/lib/server/shiprocket";
import { syncOpenShipments } from "@/lib/server/shipping";
import { db } from "@/lib/server/supabase";

export type AuthResult = { ok: true } | { ok: false; error: string; field?: string };

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// A stored hash to compare against when the email is unknown, so a wrong
// email takes as long as a wrong password.
const DUMMY_HASH = "scrypt$00000000000000000000000000000000$" + "0".repeat(128);

export async function registerCustomer(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  next?: string;
}): Promise<AuthResult> {
  const name = clean(input.name, 80);
  const email = clean(input.email, 120).toLowerCase();
  const phone = clean(input.phone, 20).replace(/[\s-]/g, "").replace(/^(\+91|0)/, "");
  const password = typeof input.password === "string" ? input.password : "";

  if (name.length < 2) return { ok: false, error: "Please enter your full name.", field: "name" };
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Enter a valid email address.", field: "email" };
  if (phone && !/^[6-9]\d{9}$/.test(phone)) return { ok: false, error: "Enter a valid 10-digit mobile number.", field: "phone" };
  const pwErr = passwordProblem(password);
  if (pwErr) return { ok: false, error: pwErr, field: "password" };

  const { data, error } = await db()
    .from("customers")
    .insert({ name, email, phone, password_hash: await hashPassword(password), last_login_at: new Date().toISOString() })
    .select("id")
    .single();
  if (error) {
    if (/duplicate|unique/i.test(error.message)) {
      return { ok: false, error: "An account with this email already exists. Please log in.", field: "email" };
    }
    console.error("[account] register failed", error.message);
    return { ok: false, error: "We could not create your account. Please try again." };
  }
  sendWelcome({ name, email });
  await startCustomerSession(data.id);
  redirect(safeNext(input.next));
}

export async function loginCustomer(input: { email: string; password: string; next?: string }): Promise<AuthResult> {
  const email = clean(input.email, 120).toLowerCase();
  const password = typeof input.password === "string" ? input.password.slice(0, 128) : "";
  if (!EMAIL_RE.test(email) || !password) return { ok: false, error: "Enter your email and password." };

  const { data } = await db()
    .from("customers")
    .select("id, password_hash, is_blocked")
    .eq("email", email)
    .maybeSingle();
  const ok = await checkPassword(password, data?.password_hash ?? DUMMY_HASH);
  if (!data || !ok) return { ok: false, error: "That email and password don't match." };
  if (data.is_blocked) return { ok: false, error: "This account is blocked. Please contact us." };

  await db().from("customers").update({ last_login_at: new Date().toISOString() }).eq("id", data.id);
  await startCustomerSession(data.id);
  redirect(safeNext(input.next));
}

export async function logoutCustomer() {
  await endCustomerSession();
  redirect("/");
}

export async function updateProfile(input: { name: string; phone: string }): Promise<AuthResult> {
  const me = await currentCustomer();
  if (!me) return { ok: false, error: "Please log in again." };
  const name = clean(input.name, 80);
  const phone = clean(input.phone, 20).replace(/[\s-]/g, "").replace(/^(\+91|0)/, "");
  if (name.length < 2) return { ok: false, error: "Please enter your full name.", field: "name" };
  if (phone && !/^[6-9]\d{9}$/.test(phone)) return { ok: false, error: "Enter a valid 10-digit mobile number.", field: "phone" };
  const { error } = await db().from("customers").update({ name, phone }).eq("id", me.id);
  if (error) return { ok: false, error: "We could not save your details. Please try again." };
  return { ok: true };
}

// ---------- forgot password ----------

const RESET_GAP_MS = 2 * 60 * 1000; // one email per account every 2 minutes

/**
 * Emails a reset link if the address belongs to an account. The answer is the
 * same either way, so the form can't be used to find out who has an account.
 */
export async function requestPasswordReset(input: { email: string }): Promise<AuthResult> {
  const email = clean(input.email, 120).toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Enter a valid email address.", field: "email" };
  if (!emailEnabled()) return { ok: false, error: "We can't send emails right now. Please contact us and we will help you log in." };

  // Claim the send atomically: only if the last one went out over 2 minutes ago.
  const now = new Date();
  const cutoff = new Date(now.getTime() - RESET_GAP_MS).toISOString();
  const { data, error } = await db()
    .from("customers")
    .update({ reset_sent_at: now.toISOString() })
    .eq("email", email)
    .eq("is_blocked", false)
    .or(`reset_sent_at.is.null,reset_sent_at.lt."${cutoff}"`)
    .select("id, name, email, password_hash")
    .maybeSingle();
  if (error) {
    console.error("[account] reset request failed", error.message);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  if (data) {
    const token = await createResetToken(data.id, data.password_hash);
    sendPasswordReset({ name: data.name, email: data.email }, `${SITE_URL}/reset-password?token=${encodeURIComponent(token)}`, RESET_MINUTES);
  }
  return { ok: true };
}

/** Sets a new password from a reset link, logs out every other device and logs this one in. */
export async function resetPassword(input: { token: string; password: string }): Promise<AuthResult> {
  const who = await readResetToken(String(input.token ?? ""));
  if (!who) return { ok: false, error: "This reset link has expired or was already used. Please ask for a new one." };
  const password = typeof input.password === "string" ? input.password : "";
  const pwErr = passwordProblem(password);
  if (pwErr) return { ok: false, error: pwErr, field: "password" };

  const { error } = await db()
    .from("customers")
    .update({ password_hash: await hashPassword(password), password_changed_at: new Date().toISOString(), reset_sent_at: null })
    .eq("id", who.id);
  if (error) {
    console.error("[account] reset failed", error.message);
    return { ok: false, error: "We could not change your password. Please try again." };
  }
  // the session is issued after password_changed_at, so it still counts
  await startCustomerSession(who.id);
  redirect("/account");
}

/** Pulls the latest courier status of the customer's orders on their way. Returns how many changed. */
export async function syncMyShipments(): Promise<number> {
  const me = await currentCustomer();
  if (!me || !shiprocketEnabled()) return 0;
  try {
    return await syncOpenShipments(me.id);
  } catch (e) {
    console.error("[shiprocket] customer sync failed", e);
    return 0;
  }
}
