"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { adjustStock, setLowStockAt } from "../../_actions/catalog";
import { useRunAction } from "../../_ui/Toast";
import { Badge, btn, EmptyState, inputCls, StockBadge } from "../../_ui/ui";

type Row = { id: string; name: string; image: string; stock: number; lowStockAt: number; isActive: boolean };
type Mode = "add" | "remove" | "set";

export default function StockManager({ products }: { products: Row[] }) {
  if (products.length === 0) return <EmptyState title="No products yet">Add a product first, then set its stock here.</EmptyState>;
  // the ones that need attention first
  const sorted = [...products].sort((a, b) => Number(a.stock > a.lowStockAt) - Number(b.stock > b.lowStockAt) || a.stock - b.stock);
  return (
    <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-4 3xl:grid-cols-3">
      {sorted.map((p) => (
        <StockRow key={p.id} p={p} />
      ))}
    </ul>
  );
}

function StockRow({ p }: { p: Row }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<Mode>("add");
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [low, setLow] = useState(String(p.lowStockAt));

  const n = Number(qty);
  const preview = qty === "" || !Number.isInteger(n) || n < 0 ? null : mode === "add" ? p.stock + n : mode === "remove" ? p.stock - n : n;

  const save = () =>
    start(async () => {
      const ok = await run(() => adjustStock({ productId: p.id, mode, value: n, note }), "Stock updated");
      if (ok) {
        setQty("");
        setNote("");
        router.refresh();
      }
    });

  return (
    <li className="rounded-xl border border-cream-200 bg-white p-4">
      <div className="flex items-center gap-3">
        <span className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-cream-200 bg-cream-100">
          <Image src={p.image} alt="" fill sizes="56px" className="object-cover" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-forest-900">{p.name}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <StockBadge stock={p.stock} lowAt={p.lowStockAt} />
            {!p.isActive && <Badge tone="grey">Hidden</Badge>}
          </div>
        </div>
        <p className="text-right">
          <span className="block text-[clamp(1.5rem,1.2rem+1vw,2rem)] font-bold leading-none tabular-nums text-forest-900">{p.stock}</span>
          <span className="text-sm text-ink-muted">jars</span>
        </p>
      </div>

      <form
        className="mt-4 flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div role="radiogroup" aria-label={`Change stock of ${p.name}`} className="grid grid-cols-3 rounded-lg border border-cream-200 bg-cream-50 p-1">
          {(
            [
              ["add", "Add"],
              ["remove", "Remove"],
              ["set", "Set to"],
            ] as [Mode, string][]
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className="min-h-11 rounded-md text-sm font-semibold text-ink-muted aria-checked:bg-forest-800 aria-checked:text-cream-50"
            >
              {label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-2">
          <label className="sr-only" htmlFor={`q-${p.id}`}>
            Number of jars
          </label>
          <input
            id={`q-${p.id}`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder="Jars"
            required
            className={inputCls}
          />
          <label className="sr-only" htmlFor={`n-${p.id}`}>
            Reason
          </label>
          <input
            id={`n-${p.id}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={200}
            placeholder={mode === "add" ? "e.g. New batch made" : mode === "remove" ? "e.g. Jar broke" : "e.g. Counted the store"}
            className={inputCls}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-ink-muted" aria-live="polite">
            {preview !== null && (preview < 0 ? "Stock can't go below 0." : `New stock: ${preview}`)}
          </p>
          <button type="submit" disabled={pending || preview === null || preview < 0} className={btn.primary}>
            Save
          </button>
        </div>
      </form>

      <details className="mt-2">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-forest-700">Low stock alert: {p.lowStockAt} jars</summary>
        <div className="flex items-end gap-2 pb-1">
          <div className="flex-1">
            <label htmlFor={`l-${p.id}`} className="mb-1 block text-sm text-ink-muted">
              Warn me when stock is at or below
            </label>
            <input id={`l-${p.id}`} type="number" inputMode="numeric" min={0} step={1} value={low} onChange={(e) => setLow(e.target.value)} className={inputCls} />
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                if (await run(() => setLowStockAt(p.id, Number(low)), "Alert level saved")) router.refresh();
              })
            }
            className={btn.secondary}
          >
            Save
          </button>
        </div>
      </details>
    </li>
  );
}
