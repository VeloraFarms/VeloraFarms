"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { shipSyncAll } from "../../_actions/shipping";
import { useRunAction } from "../../_ui/Toast";
import { btn } from "../../_ui/ui";

/** Pulls the latest Shiprocket status of every order on its way. */
export default function SyncShipmentsButton() {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={btn.secondary}
      onClick={() =>
        start(async () => {
          let changed = 0;
          const ok = await run(async () => {
            const res = await shipSyncAll();
            if (res.ok) changed = res.data ?? 0;
            return res;
          });
          if (!ok) return;
          await run(async () => ({ ok: true }), changed ? `${changed} ${changed === 1 ? "order" : "orders"} updated` : "All shipments are up to date");
          if (changed) router.refresh();
        })
      }
    >
      {pending ? "Syncing..." : "Sync Shipments"}
    </button>
  );
}
