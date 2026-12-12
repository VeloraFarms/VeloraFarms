import type { Coupon } from "@/lib/types";

/** Whether a coupon works right now, as a badge. */
export function couponState(c: Coupon, now = Date.now()): { label: string; tone: "green" | "grey" | "amber" | "red" } {
  if (!c.isActive) return { label: "Off", tone: "grey" };
  if (c.expiresAt && new Date(c.expiresAt).getTime() < now) return { label: "Expired", tone: "red" };
  if (c.startsAt && new Date(c.startsAt).getTime() > now) return { label: "Scheduled", tone: "amber" };
  if (c.usageLimit !== null && c.usedCount >= c.usageLimit) return { label: "Used up", tone: "red" };
  return { label: "Live", tone: "green" };
}
