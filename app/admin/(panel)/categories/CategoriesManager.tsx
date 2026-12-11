"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Category } from "@/lib/types";
import { deleteCategory, saveCategory } from "../../_actions/catalog";
import { useRunAction } from "../../_ui/Toast";
import { Badge, btn, Card, CardTitle, Field, inputCls, Toggle } from "../../_ui/ui";

type Row = Category & { productCount: number };
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export default function CategoriesManager({ categories }: { categories: Row[] }) {
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <Card className="p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-forest-900">All categories</h2>
          <button type="button" onClick={() => setEditing("new")} className={btn.gold}>
            Add Category
          </button>
        </div>
        {categories.length === 0 ? (
          <p className="text-ink-muted">No categories yet.</p>
        ) : (
          <ul className="divide-y divide-cream-200">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                <span className="min-w-0">
                  <span className="block font-semibold text-forest-900">{c.name}</span>
                  <span className="block text-sm text-ink-muted">
                    {c.productCount} {c.productCount === 1 ? "product" : "products"} · position {c.sortOrder}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  {!c.isActive && <Badge tone="grey">Hidden</Badge>}
                  <button type="button" onClick={() => setEditing(c)} className={btn.secondary}>
                    Edit
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {editing && <CategoryForm key={editing === "new" ? "new" : editing.id} category={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
    </div>
  );
}

function CategoryForm({ category, onDone }: { category: Row | null; onDone: () => void }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [sortOrder, setSortOrder] = useState(String(category?.sortOrder ?? 0));
  const [isActive, setActive] = useState(category?.isActive ?? true);

  return (
    <Card className="p-4 sm:p-5 lg:sticky lg:top-6">
      <CardTitle hint={category && !isActive ? "Its products are hidden from the shop too." : undefined}>{category ? "Edit category" : "New category"}</CardTitle>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            if (await run(() => saveCategory({ id: category?.id, name, slug, sortOrder: Number(sortOrder) || 0, isActive }), "Category saved")) {
              onDone();
              router.refresh();
            }
          });
        }}
      >
        <Field label="Name" htmlFor="c-name" hint="Shown as a filter on the shop, e.g. A2 Desi Cow Ghee">
          <input
            id="c-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!category) setSlug(slugify(e.target.value));
            }}
            required
            maxLength={60}
            className={inputCls}
          />
        </Field>
        <Field label="Short code" htmlFor="c-slug" hint="Small letters, numbers and dashes.">
          <input id="c-slug" value={slug} onChange={(e) => setSlug(slugify(e.target.value))} required maxLength={60} className={inputCls} />
        </Field>
        <Field label="Position" htmlFor="c-sort" hint="Lower numbers come first.">
          <input id="c-sort" type="number" inputMode="numeric" step={1} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className={inputCls} />
        </Field>
        <Toggle checked={isActive} onChange={setActive} label="Show on the shop" />
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={pending} className={`${btn.primary} flex-1`}>
            Save
          </button>
          <button type="button" onClick={onDone} className={btn.secondary}>
            Cancel
          </button>
          {category && (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (!confirm(`Delete the category ${category.name}?`)) return;
                start(async () => {
                  if (await run(() => deleteCategory(category.id), "Category deleted")) {
                    onDone();
                    router.refresh();
                  }
                });
              }}
              className={btn.danger}
            >
              Delete
            </button>
          )}
        </div>
      </form>
    </Card>
  );
}
