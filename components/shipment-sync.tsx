"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Runs a shipment sync once when the page opens and reloads the page's data
 * if any order changed. Silent: on failure the saved status stays.
 */
export function ShipmentSync({ sync }: { sync: () => Promise<number | { ok: boolean; data?: number }> }) {
  const router = useRouter();
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    sync()
      .then((r) => {
        const n = typeof r === "number" ? r : r.ok ? (r.data ?? 0) : 0;
        if (n > 0) router.refresh();
      })
      .catch(() => {});
  }, [router, sync]);
  return null;
}
