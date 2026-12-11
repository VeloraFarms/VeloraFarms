"use server";

import { redirect } from "next/navigation";
import {
  checkPassword,
  currentCustomer,
  endCustomerSession,
  hashPassword,
  passwordProblem,
  startCustomerSession,
} from "@/lib/server/session";
import { db } from "@/lib/server/supabase";

export type AuthResult = { ok: true } | { ok: false; error: string; field?: string };

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Only same-site paths, never another website. */
const safeNext = (v: unknown) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/admin") ? s : "/account";
};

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

export async function changeCustomerPassword(input: { current: string; next: string }): Promise<AuthResult> {
  const me = await currentCustomer();
  if (!me) return { ok: false, error: "Please log in again." };
  const { data } = await db().from("customers").select("password_hash").eq("id", me.id).single();
  if (!data || !(await checkPassword(String(input.current ?? "").slice(0, 128), data.password_hash))) {
    return { ok: false, error: "Your current password is not right.", field: "current" };
  }
  const pwErr = passwordProblem(String(input.next ?? ""));
  if (pwErr) return { ok: false, error: pwErr, field: "next" };
  // Logins from before now stop working (other devices are signed out)...
  await db()
    .from("customers")
    .update({ password_hash: await hashPassword(input.next), password_changed_at: new Date().toISOString() })
    .eq("id", me.id);
  // ...so give this device a fresh one (issued in the same second or later, which still counts).
  await startCustomerSession(me.id);
  return { ok: true };
}
