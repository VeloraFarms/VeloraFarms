import "server-only";
import { env } from "./env";

// Shiprocket's REST API (https://apidocs.shiprocket.in). One API user logs in;
// its token lasts 10 days, we keep it for 6 hours per server instance.

const API = "https://apiv2.shiprocket.in/v1/external";
const TOKEN_TTL_MS = 6 * 60 * 60 * 1000;

export const shiprocketEnabled = () =>
  Boolean(env.shiprocketEmail && env.shiprocketPassword && env.shiprocketPickupLocation);

let token: { value: string; expires: number } | null = null;

type Json = Record<string, unknown>;

function errorText(body: unknown, status: number) {
  if (typeof body === "string" && body) return body.slice(0, 300);
  const b = body as Json | null;
  if (b?.message) return String(b.message);
  if (b?.errors) return JSON.stringify(b.errors).slice(0, 300);
  return `Shiprocket request failed (${status})`;
}

async function readBody(res: Response): Promise<unknown> {
  const t = await res.text();
  if (!t) return null;
  try {
    return JSON.parse(t);
  } catch {
    return t;
  }
}

async function login(): Promise<string> {
  if (token && token.expires > Date.now()) return token.value;
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: env.shiprocketEmail, password: env.shiprocketPassword }),
    cache: "no-store",
  });
  const body = (await readBody(res)) as Json | null;
  if (!res.ok || typeof body?.token !== "string") throw new Error(`Shiprocket login failed: ${errorText(body, res.status)}`);
  token = { value: body.token, expires: Date.now() + TOKEN_TTL_MS };
  return token.value;
}

async function call<T = Json>(method: "GET" | "POST", path: string, body?: object, retry = true): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await login()}` },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  // a cached token can be revoked: log in again and retry once
  if (res.status === 401 && retry) {
    token = null;
    return call<T>(method, path, body, false);
  }
  const data = await readBody(res);
  if (!res.ok) throw new ShiprocketError(errorText(data, res.status));
  return data as T;
}

/** An error whose message Shiprocket wrote for people (e.g. "Insufficient wallet balance"). */
export class ShiprocketError extends Error {}

export const trackingUrl = (awb: string) => `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`;

// ---------------------------------------------------------------- calls

export type ShiprocketOrderPayload = Json;

export const createOrder = (payload: ShiprocketOrderPayload) =>
  call<{ order_id?: number; shipment_id?: number; status?: string; message?: string }>("POST", "/orders/create/adhoc", payload);

/** Without a courier id Shiprocket picks the recommended one (Settings > Courier Priority). */
export const assignAwb = (shipmentId: number) =>
  call<{
    awb_assign_status?: number;
    message?: string;
    response?: { data?: { awb_code?: string; courier_name?: string; courier_company_id?: number } };
  }>("POST", "/courier/assign/awb", { shipment_id: shipmentId });

export const requestPickup = (shipmentId: number) =>
  call<{ pickup_status?: number; message?: string; response?: { pickup_scheduled_date?: string; pickup_token_number?: string; data?: string } }>(
    "POST",
    "/courier/generate/pickup",
    { shipment_id: [shipmentId] },
  );

export const generateLabel = (shipmentId: number) =>
  call<{ label_created?: number; label_url?: string; response?: string }>("POST", "/courier/generate/label", { shipment_id: [shipmentId] });

export const cancelOrder = (shiprocketOrderId: number) => call("POST", "/orders/cancel", { ids: [shiprocketOrderId] });

export type Scan = { date: string; status: string; activity: string; location: string };

/** Live tracking of a shipment that has an AWB. */
export async function trackAwb(awb: string) {
  const data = await call<{
    tracking_data?: {
      shipment_track?: { current_status?: string; courier_name?: string }[];
      shipment_track_activities?: { date?: string; status?: string; activity?: string; location?: string }[] | null;
    };
  }>("GET", `/courier/track/awb/${encodeURIComponent(awb)}`);
  const track = data.tracking_data?.shipment_track?.[0];
  const scans: Scan[] = (data.tracking_data?.shipment_track_activities ?? []).map((a) => ({
    date: String(a.date ?? ""),
    status: String(a.status ?? ""),
    activity: String(a.activity ?? ""),
    location: String(a.location ?? ""),
  }));
  return { status: track?.current_status ? String(track.current_status) : null, courier: track?.courier_name ?? null, scans };
}

/** A booking as Shiprocket sees it: its status, and the AWB if a courier was picked in the Shiprocket dashboard. */
export async function showOrder(shiprocketOrderId: string) {
  const data = await call<{ data?: Json }>("GET", `/orders/show/${encodeURIComponent(shiprocketOrderId)}`);
  const o = data.data ?? {};
  const s = (Array.isArray(o.shipments) ? o.shipments[0] : o.shipments) as Json | undefined;
  const awb = s?.awb ?? s?.awb_code ?? o.awb_code ?? null;
  const courier = s?.courier ?? s?.courier_name ?? o.courier_name ?? null;
  return {
    status: o.status ? String(o.status) : null,
    awb: awb ? String(awb) : null,
    courier: courier ? String(courier) : null,
  };
}
