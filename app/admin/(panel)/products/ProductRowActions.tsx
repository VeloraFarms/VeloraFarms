"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setProductGroupActive } from "../../_actions/catalog";
import { useRunAction } from "../../_ui/Toast";

/** Edit / View / Hide for one product (all its sizes). `id` is the product's group key. */
export default function ProductRowActions({ id, slug, active }: { id: string; slug: string; active: boolean }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const link = "inline-flex min-h-11 items-center px-2 text-sm font-semibold text-forest-700 hover:underline disabled:opacity-50";
  return (
    <div className="flex flex-wrap items-center">
      <Link href={`/admin/products/${id}`} className={link}>
        Edit
      </Link>
      {active && (
        <a href={`/products/${slug}`} target="_blank" rel="noopener noreferrer" className={link}>
          View
        </a>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            if (await run(() => setProductGroupActive(id, !active), active ? "Hidden from the shop" : "Shown on the shop")) router.refresh();
          })
        }
        className={link}
      >
        {active ? "Hide" : "Show"}
      </button>
    </div>
  );
}
