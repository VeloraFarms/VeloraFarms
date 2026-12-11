"use server";

import { redirect } from "next/navigation";
import {
  checkPassword,
  endAdminSession,
  hashPassword,
  passwordProblem,
  requireAdmin,
  startAdminSession,
} from "@/lib/server/session";
import { db } from "@/lib/server/supabase";
import { attempt, fail, type ActionResult } from "./shared";

const DUMMY_HASH = "scrypt$00000000000000000000000000000000$" + "0".repeat(128);

// Slows down password guessing: a few wrong tries from anywhere lock logins for a while.
// (Per server instance; enough for a one-admin shop.)
const failures: number[] = [];
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;

const safeFrom = (v: unknown) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/admin") && !s.startsWith("/admin/login") && !s.startsWith("//") ? s : "/admin";
};

export async function adminLogin(input: { email: string; password: string; from?: string }): Promise<ActionResult> {
  const now = Date.now();
  while (failures.length && failures[0] < now - WINDOW_MS) failures.shift();
  if (failures.length >= MAX_FAILURES) return fail("Too many wrong tries. Please wait 15 minutes and try again.");

  const email = typeof input.email === "string" ? input.email.trim().toLowerCase().slice(0, 120) : "";
  const password = typeof input.password === "string" ? input.password.slice(0, 128) : "";
  if (!email || !password) return fail("Enter your email and password.");

  const { data } = await db().from("admin_users").select("id, password_hash").eq("email", email).maybeSingle();
  const ok = await checkPassword(password, data?.password_hash ?? DUMMY_HASH);
  if (!data || !ok) {
    failures.push(now);
    return fail("That email and password don't match.");
  }
  await db().from("admin_users").update({ last_login_at: new Date().toISOString() }).eq("id", data.id);
  await startAdminSession(data.id);
  redirect(safeFrom(input.from));
}

export async function adminLogout() {
  await endAdminSession();
  redirect("/admin/login");
}

export async function changeAdminPassword(input: { current: string; next: string }): Promise<ActionResult> {
  return attempt(async () => {
    const admin = await requireAdmin();
    const { data } = await db().from("admin_users").select("password_hash").eq("id", admin.id).single();
    if (!data || !(await checkPassword(String(input.current ?? "").slice(0, 128), data.password_hash))) {
      return fail("Your current password is not right.");
    }
    const next = String(input.next ?? "");
    const problem = passwordProblem(next);
    if (problem) return fail(problem);
    if (next === input.current) return fail("Choose a new password that is different from the current one.");
    await db()
      .from("admin_users")
      .update({ password_hash: await hashPassword(next), password_changed_at: new Date().toISOString() })
      .eq("id", admin.id);
    // Every other device is now logged out; keep this one logged in.
    await startAdminSession(admin.id);
    return { ok: true };
  });
}
