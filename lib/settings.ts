// Turns whatever is stored in the settings table into well-formed settings,
// with sensible defaults. Used when reading and when the admin saves.
import type { ContentSettings, DeliverySettings, IconKey, StoreSettings } from "./types";

export const ICON_KEYS: { key: IconKey; label: string }[] = [
  { key: "truck", label: "Truck" },
  { key: "wallet", label: "Wallet" },
  { key: "leaf", label: "Leaf" },
  { key: "ban", label: "No additives" },
  { key: "sprout", label: "Sprout" },
  { key: "cow", label: "Cow" },
  { key: "flask", label: "Lab flask" },
  { key: "shield", label: "Shield" },
  { key: "heart", label: "Heart" },
  { key: "star", label: "Star" },
  { key: "check", label: "Tick" },
  { key: "pin", label: "Location pin" },
  { key: "bolt", label: "Energy" },
  { key: "brain", label: "Brain" },
  { key: "lotus", label: "Lotus" },
  { key: "milk", label: "Milk can" },
  { key: "bowl", label: "Bowl" },
  { key: "churn", label: "Bilona churn" },
  { key: "flame", label: "Flame" },
  { key: "jar", label: "Ghee jar" },
  { key: "phone", label: "Phone" },
  { key: "mail", label: "Email" },
];

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const str = (v: unknown, max = 300, fallback = "") => (typeof v === "string" ? v.trim().slice(0, max) : fallback);
const num = (v: unknown, max = 1_000_000) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0;
};
const icon = (v: unknown, fallback: IconKey): IconKey =>
  ICON_KEYS.some((k) => k.key === v) ? (v as IconKey) : fallback;
const list = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max) : []);
const url = (v: unknown) => {
  const s = str(v, 300);
  return /^https:\/\/[^\s]+$/.test(s) ? s : "";
};

export const DEFAULT_STORE: StoreSettings = {
  name: "Farmly Farms",
  tagline: "Traditional A2 Bilona Ghee from our family farm in Kemthal, Aligarh.",
  phone: "",
  phone2: "",
  email: "",
  addressLine1: "",
  addressLine2: "",
  instagram: "https://www.instagram.com/farmly_farm/",
  facebook: "https://www.facebook.com/profile.php?id=61597935051866",
  youtube: "",
};

export function cleanStore(v: unknown): StoreSettings {
  const o = obj(v);
  return {
    name: str(o.name, 80) || DEFAULT_STORE.name,
    tagline: str(o.tagline, 200),
    phone: str(o.phone, 20),
    phone2: str(o.phone2, 20),
    email: str(o.email, 120).toLowerCase(),
    addressLine1: str(o.addressLine1, 120),
    addressLine2: str(o.addressLine2, 120),
    instagram: url(o.instagram),
    facebook: url(o.facebook),
    youtube: url(o.youtube),
  };
}

/**
 * Where new-order and payment alerts go. Kept in the same saved "store" value
 * but never in StoreSettings, which the storefront sends to the browser.
 * Empty or never set: the store email (the one in the footer).
 */
export function cleanAlertEmail(v: unknown): string {
  const o = obj(v);
  return (str(o.orderAlertEmail, 120) || str(o.email, 120)).toLowerCase();
}

export function cleanDelivery(v: unknown): DeliverySettings {
  const o = obj(v);
  return { flatFee: num(o.flatFee, 10_000), freeAbove: num(o.freeAbove), estimate: str(o.estimate, 160) };
}

export function cleanContent(v: unknown): ContentSettings {
  const o = obj(v);
  return {
    announcements: list(o.announcements, 8)
      .map((a) => ({ icon: icon(obj(a).icon, "leaf"), text: str(obj(a).text, 60) }))
      .filter((a) => a.text),
    trust: list(o.trust, 4)
      .map((t) => ({ icon: icon(obj(t).icon, "leaf"), title: str(obj(t).title, 40), sub: str(obj(t).sub, 50) }))
      .filter((t) => t.title),
    faqs: list(o.faqs, 30)
      .map((f) => ({ q: str(obj(f).q, 200), a: str(obj(f).a, 1500) }))
      .filter((f) => f.q && f.a),
  };
}

/** "+91 92597 45644" -> "tel:+919259745644" */
export const phoneHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
