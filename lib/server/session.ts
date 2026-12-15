import "server-only";
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { SignJWT, jwtVerify } from "jose";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, CUSTOMER_COOKIE } from "../auth-cookies";
import { env } from "./env";
import { db } from "./supabase";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

const ADMIN_DAYS = 7;
const CUSTOMER_DAYS = 30;

const key = () => new TextEncoder().encode(env.jwtSecret);

async function sign(payload: Record<string, unknown>, days: number) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${days}d`)
    .sign(key());
}

async function verify(token: string | undefined) {
  if (!token) return null;
  // jwtVerify reads the clock (expiry): keep it at request time, out of the prerender.
  await io();
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload;
  } catch {
    return null;
  }
}

const cookieOptions = (days: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: days * 24 * 60 * 60,
});

/** A login made before the password was last changed no longer counts. */
const issuedBefore = (iat: number, changedAt: string | null) =>
  !!changedAt && iat < Math.floor(new Date(changedAt).getTime() / 1000);

// ---------- passwords ----------

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function checkPassword(password: string, stored: string) {
  const [algo, saltHex, hashHex] = stored.split("$");
  if (algo !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

/** Same rule for every password the site accepts. */
export function passwordProblem(pw: string) {
  if (pw.length < 8) return "Use at least 8 characters.";
  if (pw.length > 128) return "That password is too long.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Use at least one letter and one number.";
  return null;
}

// ---------- password reset links ----------

export const RESET_MINUTES = 30;

/**
 * Ties a reset link to the password it replaces: once the password changes
 * (by this link or any other way) the link stops working, so it works once.
 */
const resetFingerprint = (passwordHash: string) => createHmac("sha256", key()).update(`reset:${passwordHash}`).digest("hex").slice(0, 32);

export async function createResetToken(customerId: string, passwordHash: string) {
  return new SignJWT({ role: "reset", sub: customerId, fp: resetFingerprint(passwordHash) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${RESET_MINUTES}m`)
    .sign(key());
}

/** The customer a reset link is for, if it is unexpired and their password has not changed since. */
export async function readResetToken(token: string): Promise<{ id: string; name: string; email: string } | null> {
  const payload = await verify(token.slice(0, 2000));
  if (payload?.role !== "reset" || typeof payload.sub !== "string" || typeof payload.fp !== "string") return null;
  const { data } = await db().from("customers").select("id, name, email, password_hash, is_blocked").eq("id", payload.sub).maybeSingle();
  if (!data || data.is_blocked) return null;
  const a = Buffer.from(resetFingerprint(data.password_hash));
  const b = Buffer.from(payload.fp);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return { id: data.id, name: data.name, email: data.email };
}

// ---------- admin ----------

export async function startAdminSession(adminId: string) {
  const token = await sign({ role: "admin", sub: adminId }, ADMIN_DAYS);
  (await cookies()).set(ADMIN_COOKIE, token, cookieOptions(ADMIN_DAYS));
}

export async function endAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

/** The logged-in admin, checked against the database. */
export async function currentAdmin(): Promise<{ id: string; email: string } | null> {
  const payload = await verify((await cookies()).get(ADMIN_COOKIE)?.value);
  if (payload?.role !== "admin" || typeof payload.sub !== "string") return null;
  const { data } = await db()
    .from("admin_users")
    .select("id, email, password_changed_at")
    .eq("id", payload.sub)
    .maybeSingle();
  if (!data || issuedBefore(payload.iat ?? 0, data.password_changed_at)) return null;
  return { id: data.id, email: data.email };
}

/** Call first in every admin Server Action and admin read. */
export async function requireAdmin() {
  const admin = await currentAdmin();
  if (!admin) throw new Error("Please log in to the admin panel again.");
  return admin;
}

// ---------- customers ----------

export async function startCustomerSession(customerId: string) {
  const token = await sign({ role: "customer", sub: customerId }, CUSTOMER_DAYS);
  (await cookies()).set(CUSTOMER_COOKIE, token, cookieOptions(CUSTOMER_DAYS));
}

export async function endCustomerSession() {
  (await cookies()).delete(CUSTOMER_COOKIE);
}

export type SessionCustomer = { id: string; name: string; email: string; phone: string; address: Record<string, string> };

/** The logged-in customer, if the account still exists and is not blocked. */
export async function currentCustomer(): Promise<SessionCustomer | null> {
  const payload = await verify((await cookies()).get(CUSTOMER_COOKIE)?.value);
  if (payload?.role !== "customer" || typeof payload.sub !== "string") return null;
  const { data } = await db()
    .from("customers")
    .select("id, name, email, phone, address, is_blocked, password_changed_at")
    .eq("id", payload.sub)
    .maybeSingle();
  if (!data || data.is_blocked || issuedBefore(payload.iat ?? 0, data.password_changed_at)) return null;
  return { id: data.id, name: data.name, email: data.email, phone: data.phone, address: data.address ?? {} };
}
