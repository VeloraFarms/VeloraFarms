"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createCategory, deleteCategory, renameCategory, setCategoryActive, setCategoryOrder } from "../../_actions/catalog";
import { useRunAction } from "../../_ui/Toast";
import { Badge, btn, Card, EmptyState, inputCls } from "../../_ui/ui";

export type ProductChip = { key: string; name: string; image: string; shown: boolean; sizes: number };

export type CategoryRow = {
  id: string;
  name: string;
  isActive: boolean;
  products: ProductChip[];
};

const linkBase = "inline-flex min-h-11 items-center px-2 text-sm font-semibold hover:underline disabled:pointer-events-none disabled:opacity-40";
const link = `${linkBase} text-forest-700`;

export default function CategoriesManager({ rows: initial, uncategorised }: { rows: CategoryRow[]; uncategorised: ProductChip[] }) {
  const router = useRouter();
  const run = useRunAction();
  const [rows, setRows] = useState(initial);
  const [pending, start] = useTransition();
  const [newName, setNewName] = useState("");
  // a refreshed list from the server replaces ours
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setRows(initial);
  }

  const move = (i: number, to: number) => {
    const before = rows;
    const next = [...rows];
    const [r] = next.splice(i, 1);
    next.splice(to, 0, r);
    setRows(next); // show the new order straight away
    start(async () => {
      if (await run(() => setCategoryOrder(next.map((x) => x.id)), "Order saved")) router.refresh();
      else setRows(before);
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <Card className="p-4 sm:p-5">
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              if (await run(() => createCategory(newName), "Category added")) {
                setNewName("");
                router.refresh();
              }
            });
          }}
        >
          <div className="min-w-0 flex-1 basis-64">
            <label htmlFor="new-cat" className="block text-sm font-semibold text-forest-900">
              New category
            </label>
            <input
              id="new-cat"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. A2 Gir Cow Bilona Ghee"
              maxLength={120}
              required
              className={`${inputCls} mt-1.5`}
            />
          </div>
          <button type="submit" disabled={pending || newName.trim().length < 2} className={btn.gold}>
            Add Category
          </button>
        </form>
      </Card>

      {rows.length === 0 ? (
        <EmptyState title="No categories yet">Add one above, then choose it for your products in the product editor.</EmptyState>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink-muted">The shop&apos;s Type filter, and the products under All Ghee, follow this order, top first.</p>
          <ol className="flex flex-col gap-3">
            {rows.map((r, i) => (
              <Row key={r.id} row={r} index={i} count={rows.length} busy={pending} onMove={move} />
            ))}
          </ol>
        </div>
      )}

      {uncategorised.length > 0 && (
        <section aria-labelledby="no-cat-title" className="rounded-xl border border-dashed border-gold-500/60 bg-gold-300/10 p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 id="no-cat-title" className="text-lg font-semibold leading-snug text-forest-900">
              Without a category
            </h2>
            <Badge tone="grey">
              {uncategorised.length} {uncategorised.length === 1 ? "product" : "products"}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-ink">
            These show on the shop under All Ghee only, not in the Type filter. Open a product and pick a category for it in the product editor.
          </p>
          <ProductChips products={uncategorised} />
        </section>
      )}
    </div>
  );
}

/** Links to the products, each with its picture and number of sizes. */
function ProductChips({ products }: { products: ProductChip[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {products.map((p) => (
        <li key={p.key}>
          <Link
            href={`/admin/products/${p.key}`}
            className="flex min-h-11 items-center gap-2 rounded-lg border border-cream-200 bg-white py-1 pl-1 pr-3 text-sm hover:border-forest-700"
          >
            <span className="relative size-9 shrink-0 overflow-hidden rounded-md bg-cream-100">
              <Image src={p.image} alt="" fill sizes="36px" className="object-cover" />
            </span>
            <span className="min-w-0">
              <span className="block font-semibold text-forest-900">{p.name}</span>
              <span className="block text-xs text-ink-muted">
                {p.sizes} {p.sizes === 1 ? "size" : "sizes"}
                {!p.shown && " · hidden"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Row({
  row: r,
  index,
  count,
  busy,
  onMove,
}: {
  row: CategoryRow;
  index: number;
  count: number;
  busy: boolean;
  onMove: (from: number, to: number) => void;
}) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(r.name);
  const empty = r.products.length === 0;

  const save = () =>
    start(async () => {
      if (name.trim() === r.name) return setEditing(false);
      if (await run(() => renameCategory(r.id, name), "Category renamed")) {
        setEditing(false);
        router.refresh();
      }
    });

  const moveBtn = (to: number, label: string, cls: string) => (
    <button type="button" disabled={busy || to < 0 || to >= count} onClick={() => onMove(index, to)} className={cls} aria-label={`${label} ${r.name}`}>
      {label}
    </button>
  );

  return (
    <li className={`rounded-xl border p-3 sm:p-4 ${r.isActive ? "border-cream-200 bg-white" : "border-dashed border-cream-200 bg-cream-50"}`}>
      <div className="flex gap-3 sm:gap-4">
        <span aria-hidden="true" className="hidden size-9 shrink-0 place-items-center self-start rounded-full bg-cream-100 text-sm font-bold tabular-nums text-forest-800 sm:grid">
          {index + 1}
        </span>

        <div className="min-w-0 flex-1">
          {editing ? (
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <label htmlFor={`cat-${r.id}`} className="sr-only">
                Category name
              </label>
              <input
                id={`cat-${r.id}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setName(r.name);
                    setEditing(false);
                  }
                }}
                maxLength={120}
                autoFocus
                className={`${inputCls} max-w-md flex-1 basis-56`}
              />
              <button type="submit" disabled={pending} className={btn.primary}>
                {pending ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setName(r.name);
                  setEditing(false);
                }}
                className={btn.ghost}
              >
                Cancel
              </button>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="min-w-0 text-lg font-semibold leading-snug text-forest-900">
                <span className="sr-only">{index + 1}. </span>
                {r.name}
              </h2>
              {r.isActive ? <Badge tone="green">On the shop</Badge> : <Badge tone="grey">Hidden</Badge>}
            </div>
          )}

          {/* the products in this category */}
          {empty ? (
            <p className="mt-1 text-sm text-ink-muted">No products yet. Choose this category for a product in the product editor.</p>
          ) : (
            <ProductChips products={r.products} />
          )}

          <div className="-ml-2 mt-1 flex flex-wrap items-center">
            {!editing && (
              <button type="button" onClick={() => setEditing(true)} className={link}>
                Rename
              </button>
            )}
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  if (await run(() => setCategoryActive(r.id, !r.isActive), r.isActive ? "Category hidden" : "Category shown")) router.refresh();
                })
              }
              className={link}
              title={r.isActive ? "Hides it from the Type filter, with its products" : undefined}
            >
              {r.isActive ? "Hide" : "Show"}
            </button>
            {moveBtn(index - 1, "Move Up", `${link} sm:hidden`)}
            {moveBtn(index + 1, "Move Down", `${link} sm:hidden`)}
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                const n = r.products.length;
                const warning = empty
                  ? `Delete the category "${r.name}"?`
                  : `Delete the category "${r.name}"?\n\nIts ${n} ${n === 1 ? "product is" : "products are"} not deleted. ${n === 1 ? "It stays" : "They stay"} on the shop under All Ghee, without a category, until you pick a new one in the product editor.`;
                if (!confirm(warning)) return;
                start(async () => {
                  if (await run(() => deleteCategory(r.id), "Category deleted")) router.refresh();
                });
              }}
              className={`${linkBase} text-red-700`}
              aria-label={`Delete ${r.name}`}
            >
              Delete
            </button>
          </div>
        </div>

        <div className="hidden shrink-0 flex-col gap-1.5 self-start sm:flex">
          {moveBtn(index - 1, "Move Up", `${btn.secondary} px-3 text-sm`)}
          {moveBtn(index + 1, "Move Down", `${btn.secondary} px-3 text-sm`)}
        </div>
      </div>
    </li>
  );
}
