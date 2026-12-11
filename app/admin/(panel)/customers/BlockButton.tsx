"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setCustomerBlocked } from "../../_actions/content";
import { useRunAction } from "../../_ui/Toast";
import { btn } from "../../_ui/ui";

export default function BlockButton({ id, blocked, name }: { id: string; blocked: boolean; name: string }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!blocked && !confirm(`Block ${name}? They are logged out and can't log in again until you unblock them.`)) return;
        start(async () => {
          if (await run(() => setCustomerBlocked(id, !blocked), blocked ? "Customer unblocked" : "Customer blocked")) router.refresh();
        });
      }}
      className={blocked ? btn.secondary : btn.danger}
    >
      {blocked ? "Unblock" : "Block"}
    </button>
  );
}
