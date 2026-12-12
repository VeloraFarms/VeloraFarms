"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import type { PreviewView } from "@/components/preview/preview-client";
import { discountPct, formatINR } from "@/lib/products";
import type { AdminGroup } from "@/lib/server/admin";
import type { Category, Product } from "@/lib/types";
import { deleteProductGroup, deleteVariant, saveProductGroup, type ProductGroupInput } from "../../_actions/catalog";
import ImageUploader from "../../_ui/ImageUploader";
import { RowLink } from "../../_ui/RowLink";
import { EditorWithPreview, LivePreview } from "../../_ui/LivePreview";
import { useRunAction } from "../../_ui/Toast";
import { Badge, btn, Card, CardTitle, Field, inputCls, StockBadge, textareaCls, Toggle } from "../../_ui/ui";

/** One size as the editor holds it (numbers as typed). */
type Row = {
  /** stable key for React; the product id for saved sizes */
  key: string;
  id: string | null;
  slug: string;
  sizeLabel: string;
  images: string[];
  price: string;
  mrp: string;
  /** stock when the page loaded (saved sizes) */
  savedStock: number;
  /** what the admin wants the stock to be */
  stock: string;
  lowStockAt: string;
  isActive: boolean;
};

const toLines = (s: string) =>
  s
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
const toParagraphs = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean);
const whole = (s: string) => (s.trim() === "" ? NaN : Number(s));

const rowFrom = (p: Product): Row => ({
  key: p.id,
  id: p.id,
  slug: p.slug,
  sizeLabel: p.sizeLabel,
  images: p.images,
  price: String(p.price),
  mrp: p.mrp ? String(p.mrp) : "",
  savedStock: p.stock,
  stock: String(p.stock),
  lowStockAt: String(p.lowStockAt),
  isActive: p.isActive,
});

/** An empty size. Keys are counted per form, so the server and the browser give the first one the same field ids. */
const blankRow = (n: number): Row => ({
  key: `new-${n}`,
  id: null,
  slug: "",
  sizeLabel: "",
  images: [],
  price: "",
  mrp: "",
  savedStock: 0,
  stock: "0",
  lowStockAt: "5",
  isActive: true,
});

export type StockHistoryRow = { id: string; size: string; change: number; stockAfter: number; reason: string; note: string; orderId: string | null; orderNumber: string | null; createdAt: string };

/**
 * The product editor: one kind of ghee with all its jar sizes on one screen.
 * Shared details are written to every size; each size has its own photos,
 * price and stock. One Save button saves everything together.
 */
export default function ProductForm({
  groupKey,
  group,
  categories,
  variants,
  position: initialPosition,
  history = [],
}: {
  /** the group id (or a lone product's id); empty when adding */
  groupKey?: string;
  group?: AdminGroup | null;
  /** every category, for the picker */
  categories: Category[];
  variants?: Product[];
  position: number;
  history?: StockHistoryRow[];
}) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const first = variants?.[0];
  const editing = !!groupKey;

  const [name, setName] = useState(group?.name ?? first?.name ?? "");
  const [categoryId, setCategoryId] = useState(group?.categoryId ?? first?.categoryId ?? "");
  const [short, setShort] = useState(first?.short ?? "");
  const [description, setDescription] = useState((first?.description ?? []).join("\n\n"));
  const [highlights, setHighlights] = useState((first?.highlights ?? []).join("\n"));
  const [ingredients, setIngredients] = useState(first?.ingredients ?? "");
  const [isFeatured, setFeatured] = useState(first?.isFeatured ?? true);
  const [isActive, setActive] = useState(group ? group.isActive : (first?.isActive ?? true));
  const [position, setPosition] = useState(String(group?.sortOrder ?? initialPosition));
  const [rows, setRows] = useState<Row[]>(() => (variants?.length ? variants.map(rowFrom) : [blankRow(1)]));
  const added = useRef(1);
  const [stockNote, setStockNote] = useState("");
  // which size the live preview shows
  const [shown, setShown] = useState(0);

  const update = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const move = (i: number, by: -1 | 1) =>
    setRows((rs) => {
      const j = i + by;
      if (j < 0 || j >= rs.length) return rs;
      const next = [...rs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const stockChanged = rows.some((r) => whole(r.stock) !== r.savedStock);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const bad = rows.find((r) => !Number.isInteger(whole(r.stock)) || whole(r.stock) < 0);
    if (bad) {
      run(async () => ({ ok: false, error: `Stock of ${bad.sizeLabel || "a size"} must be 0 or more.` }));
      return;
    }
    if (categories.length > 0 && !categoryId) {
      run(async () => ({ ok: false, error: "Please choose a category." }));
      document.getElementById("p-cat")?.focus();
      return;
    }
    const input: ProductGroupInput = {
      groupId: group?.id ?? null,
      categoryId: categoryId || null,
      name,
      short,
      description: toParagraphs(description),
      highlights: toLines(highlights),
      ingredients,
      isFeatured,
      isActive,
      position: Number(position) || 0,
      stockNote,
      variants: rows.map((r) => ({
        id: r.id,
        sizeLabel: r.sizeLabel,
        images: r.images,
        price: whole(r.price),
        mrp: Number(r.mrp) || 0,
        lowStockAt: whole(r.lowStockAt),
        isActive: r.isActive,
        stockChange: whole(r.stock) - r.savedStock,
      })),
    };
    start(async () => {
      let id = "";
      const ok = await run(async () => {
        const res = await saveProductGroup(input);
        if (res.ok && res.data) id = res.data.id;
        return res;
      }, editing ? "Product saved" : "Product added");
      if (!ok) return;
      setStockNote("");
      if (editing && id === groupKey) router.refresh();
      else router.push(`/admin/products/${id}`);
    });
  };

  const removeRow = (r: Row) => {
    if (rows.length <= 1) return;
    if (!r.id) {
      setRows((rs) => rs.filter((x) => x.key !== r.key));
      setShown(0);
      return;
    }
    if (!confirm(`Delete the ${r.sizeLabel} size? Its reviews are deleted too. Past orders keep their details. To only take it off the shop, turn off "Show on the shop" for this size instead.`)) return;
    start(async () => {
      if (await run(() => deleteVariant(r.id!), `${r.sizeLabel} deleted`)) {
        setRows((rs) => rs.filter((x) => x.key !== r.key));
        setShown(0);
        router.refresh();
      }
    });
  };

  const onDelete = () => {
    if (!groupKey || !confirm(`Delete ${name} and all its sizes? Their reviews are deleted too. Past orders keep their details. To only take it off the shop, turn off "Show on the shop" instead.`)) return;
    start(async () => {
      if (await run(() => deleteProductGroup(groupKey), "Product deleted")) router.push("/admin/products");
    });
  };

  // what the product looks like right now, for the live preview
  const [view, setView] = useState<PreviewView>("product");
  const draftGroup = useMemo((): Product[] => {
    const groupId = group?.id ?? first?.groupId ?? "new-product";
    const categoryName = categories.find((c) => c.id === categoryId)?.name ?? "";
    return rows.map((r, i) => {
      const images = r.images;
      return {
        id: r.id ?? r.key,
        slug: r.slug || r.key,
        name: name || "Product name",
        size: r.sizeLabel,
        sizeLabel: r.sizeLabel || "Size",
        groupId,
        categoryId: categoryId || null,
        categoryName,
        image: images[0] ?? "/images/jar-cream-bg.png",
        images,
        price: Math.max(0, Math.floor(Number(r.price) || 0)),
        mrp: Math.max(0, Math.floor(Number(r.mrp) || 0)),
        stock: Math.max(0, Math.floor(whole(r.stock) || 0)),
        lowStockAt: Number(r.lowStockAt) || 0,
        short,
        description: toParagraphs(description),
        highlights: toLines(highlights),
        ingredients,
        isFeatured,
        // the whole product shows in the preview even while hidden from the shop
        isActive: r.isActive || !isActive,
        sortOrder: i,
        rating: variants?.find((v) => v.id === r.id)?.rating,
        reviewCount: variants?.find((v) => v.id === r.id)?.reviewCount,
      };
    });
  }, [rows, name, short, description, highlights, ingredients, isFeatured, isActive, group, first, variants, categoryId, categories]);
  const previewProduct = draftGroup[Math.min(shown, draftGroup.length - 1)];
  const previewDraft = useMemo(() => ({ product: { ...previewProduct, isActive: true }, group: draftGroup }), [previewProduct, draftGroup]);
  const liveRow = rows.find((r) => r.id && r.isActive);

  return (
    <EditorWithPreview
      preview={
        <LivePreview
          view={view}
          draft={previewDraft}
          section={view === "shop" ? "products" : "top"}
          openHref={editing && isActive && liveRow ? `/products/${liveRow.slug}` : undefined}
          extra={
            <div className="flex flex-wrap gap-1.5">
              <select aria-label="Page to preview" value={view} onChange={(e) => setView(e.target.value as PreviewView)} className="min-h-9 rounded-lg border border-cream-200 bg-white px-2 text-sm font-semibold">
                <option value="product">Product page</option>
                <option value="shop">Shop page</option>
                <option value="home">Home page</option>
              </select>
              {view === "product" && rows.length > 1 && (
                <select aria-label="Size to preview" value={shown} onChange={(e) => setShown(Number(e.target.value))} className="min-h-9 rounded-lg border border-cream-200 bg-white px-2 text-sm font-semibold">
                  {rows.map((r, i) => (
                    <option key={r.key} value={i}>
                      {r.sizeLabel || `Size ${i + 1}`}
                    </option>
                  ))}
                </select>
              )}
            </div>
          }
        />
      }
    >
      <form onSubmit={onSubmit} className="@container flex flex-col gap-6">
        <Card className="p-4 sm:p-5 lg:p-6">
          <CardTitle hint="Shown for every size of this product.">Product details</CardTitle>
          <div className="flex flex-col gap-4">
            <Field label="Product name" htmlFor="p-name" hint="Without the size, e.g. A2 Cow Bilona Ghee.">
              <input id="p-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} className={inputCls} />
            </Field>
            <Field
              label="Category"
              htmlFor="p-cat"
              hint={
                <>
                  The choice it appears under in the shop&apos;s Type filter.{" "}
                  <Link href="/admin/categories" className="font-semibold text-forest-700 underline">
                    Manage categories
                  </Link>
                </>
              }
            >
              {categories.length === 0 ? (
                <p className="rounded-lg border border-dashed border-cream-200 bg-cream-50 px-3 py-2.5 text-sm text-ink-muted">
                  No categories yet. Add one on the Categories page; until then this product shows only under All Ghee.
                </p>
              ) : (
                <select id="p-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required className={`${inputCls} max-w-md`}>
                  <option value="" disabled>
                    Choose a category
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.isActive ? "" : " (hidden)"}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Short description" htmlFor="p-short" hint="One or two lines under the price.">
              <textarea id="p-short" value={short} onChange={(e) => setShort(e.target.value)} maxLength={300} rows={2} className={textareaCls} />
            </Field>
            <Field label="Full description" htmlFor="p-desc" hint="Leave an empty line between paragraphs.">
              <textarea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={6} className={textareaCls} />
            </Field>
            <Field label="Key highlights" htmlFor="p-hl" hint="One per line.">
              <textarea id="p-hl" value={highlights} onChange={(e) => setHighlights(e.target.value)} rows={5} className={textareaCls} />
            </Field>
            <Field label="Ingredients" htmlFor="p-ing">
              <input id="p-ing" value={ingredients} onChange={(e) => setIngredients(e.target.value)} maxLength={300} className={inputCls} />
            </Field>
          </div>
        </Card>

        <section aria-labelledby="sizes-title" className="flex flex-col gap-3">
          <div>
            <h2 id="sizes-title" className="text-lg font-semibold text-forest-900">
              Sizes, prices and stock
            </h2>
            <p className="text-sm text-ink-muted">The first size is the one shown on the shop card. Customers pick the others on the product page.</p>
          </div>

          {rows.map((r, i) => (
            <VariantCard
              key={r.key}
              row={r}
              index={i}
              count={rows.length}
              busy={pending}
              onFocus={() => setShown(i)}
              onChange={(patch) => update(r.key, patch)}
              onMove={(by) => {
                move(i, by);
                setShown(i + by);
              }}
              onRemove={() => removeRow(r)}
            />
          ))}

          <button
            type="button"
            onClick={() => {
              added.current += 1;
              const row = blankRow(added.current);
              setRows((rs) => [...rs, row]);
              setShown(rows.length);
            }}
            className={`${btn.secondary} self-start`}
          >
            Add Size
          </button>

          {stockChanged && (
            <Card className="p-4 sm:p-5">
              <Field label="Why did the stock change?" htmlFor="p-note" hint="Saved in the stock history with each change." optional>
                <input id="p-note" value={stockNote} onChange={(e) => setStockNote(e.target.value)} maxLength={200} placeholder="e.g. New batch made, or Jar broke" className={inputCls} />
              </Field>
            </Card>
          )}
        </section>

        <Card className="flex flex-col gap-1 p-4 sm:p-5">
          <CardTitle>Visibility</CardTitle>
          <Toggle checked={isActive} onChange={setActive} label="Show on the shop" description="Hidden products can't be seen or ordered. To hide only one size, turn it off in that size above." />
          <Toggle checked={isFeatured} onChange={setFeatured} label="Feature on the home page" />
          <Field label="Position in its category" htmlFor="p-pos" hint="Lower numbers come first. Categories keep the order set on the Categories page." className="mt-2 max-w-64">
            <input id="p-pos" type="number" inputMode="numeric" step={1} value={position} onChange={(e) => setPosition(e.target.value)} className={inputCls} />
          </Field>
        </Card>

        {editing && history.length > 0 && <History rows={history} />}

        <div className="sticky bottom-0 z-20 flex flex-wrap gap-2 rounded-xl border border-cream-200 bg-white/95 p-3 shadow-[0_-4px_16px_rgba(15,42,23,0.08)] backdrop-blur">
          <button type="submit" disabled={pending} className={`${btn.primary} flex-1`}>
            {pending ? "Saving..." : editing ? "Save Product" : "Add Product"}
          </button>
          {editing && (
            <button type="button" disabled={pending} onClick={onDelete} className={btn.danger}>
              Delete
            </button>
          )}
        </div>
      </form>
    </EditorWithPreview>
  );
}

function VariantCard({
  row: r,
  index,
  count,
  busy,
  onFocus,
  onChange,
  onMove,
  onRemove,
}: {
  row: Row;
  index: number;
  count: number;
  busy: boolean;
  onFocus: () => void;
  onChange: (patch: Partial<Row>) => void;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
}) {
  const id = r.key;
  const target = whole(r.stock);
  const diff = Number.isInteger(target) ? target - r.savedStock : 0;
  const off = discountPct({ price: Number(r.price) || 0, mrp: Number(r.mrp) || 0 });
  const small = "inline-flex min-h-11 items-center px-2 text-sm font-semibold text-forest-700 hover:underline disabled:opacity-40 disabled:hover:no-underline";

  return (
    <Card className="p-4 sm:p-5" onFocusCapture={onFocus}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold text-forest-900">{r.sizeLabel || "New size"}</h3>
          {index === 0 && <Badge tone="green">On the shop card</Badge>}
          {!r.id && <Badge tone="amber">Not saved yet</Badge>}
          {r.id && <StockBadge stock={r.savedStock} lowAt={Number(r.lowStockAt) || 0} />}
        </div>
        <div className="flex flex-wrap items-center">
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} className={small}>
            Move up
          </button>
          <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} className={small}>
            Move down
          </button>
          <button type="button" onClick={onRemove} disabled={count <= 1 || busy} className={`${small} text-red-700`}>
            {r.id ? "Delete size" : "Remove"}
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 @lg:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
        <ImageUploader
          value={r.images}
          onChange={(images) => onChange({ images })}
          folder="products"
          max={6}
          label="Photos"
          hint="The first photo is shown on the shop card and in the cart."
        />

        <div className="grid content-start gap-3 @sm:grid-cols-2">
          <Field label="Size" htmlFor={`${id}-size`} hint="e.g. 0.5 L, 1 L, 5 L">
            <input id={`${id}-size`} value={r.sizeLabel} onChange={(e) => onChange({ sizeLabel: e.target.value })} required maxLength={30} className={inputCls} />
          </Field>
          <div className="flex items-end pb-1">
            <Toggle checked={r.isActive} onChange={(isActive) => onChange({ isActive })} label="Show on the shop" />
          </div>
          <Field label="Price (₹)" htmlFor={`${id}-price`}>
            <input id={`${id}-price`} type="number" inputMode="numeric" min={1} step={1} value={r.price} onChange={(e) => onChange({ price: e.target.value })} required className={inputCls} />
          </Field>
          <Field label="MRP (₹)" htmlFor={`${id}-mrp`} optional hint={off > 0 ? `${off}% off, saves ${formatINR(Number(r.mrp) - Number(r.price))}` : "The MRP printed on the jar."}>
            <input id={`${id}-mrp`} type="number" inputMode="numeric" min={0} step={1} value={r.mrp} onChange={(e) => onChange({ mrp: e.target.value })} className={inputCls} />
          </Field>
          <Field
            label={r.id ? "Jars in stock" : "Opening stock"}
            htmlFor={`${id}-stock`}
            hint={r.id ? (diff === 0 ? `Saved: ${r.savedStock}. Orders take stock out on their own.` : `Saved: ${r.savedStock}, will ${diff > 0 ? `add ${diff}` : `take out ${-diff}`}.`) : "Jars ready to sell."}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`One less jar of ${r.sizeLabel || "this size"}`}
                onClick={() => onChange({ stock: String(Math.max(0, (Number.isInteger(target) ? target : r.savedStock) - 1)) })}
                className={`${btn.secondary} w-11 shrink-0 px-0`}
              >
                −
              </button>
              <input id={`${id}-stock`} type="number" inputMode="numeric" min={0} step={1} value={r.stock} onChange={(e) => onChange({ stock: e.target.value })} required className={`${inputCls} text-center tabular-nums`} />
              <button
                type="button"
                aria-label={`One more jar of ${r.sizeLabel || "this size"}`}
                onClick={() => onChange({ stock: String((Number.isInteger(target) ? target : r.savedStock) + 1) })}
                className={`${btn.secondary} w-11 shrink-0 px-0`}
              >
                +
              </button>
            </div>
          </Field>
          <Field label="Low stock alert at" htmlFor={`${id}-low`} hint="Warn me when stock is at or below this.">
            <input id={`${id}-low`} type="number" inputMode="numeric" min={0} step={1} value={r.lowStockAt} onChange={(e) => onChange({ lowStockAt: e.target.value })} required className={inputCls} />
          </Field>
        </div>
      </div>
    </Card>
  );
}

const REASON: Record<string, string> = {
  order: "Order",
  cancel: "Order cancelled",
  reopen: "Order reopened",
  restock: "Restocked",
  adjust: "Adjusted",
  initial: "Opening stock",
};

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

function Change({ n }: { n: number }) {
  return <span className={`font-semibold tabular-nums ${n > 0 ? "text-forest-700" : "text-red-700"}`}>{n > 0 ? `+${n}` : n}</span>;
}

/** Latest stock changes of this product. A change made by an order opens that order. */
function History({ rows }: { rows: StockHistoryRow[] }) {
  return (
    <Card className="@container p-4 sm:p-5">
      <CardTitle hint={`Latest ${rows.length} changes. A change from an order opens that order.`}>Stock history</CardTitle>

      {/* narrow (phones, or beside the preview): one card per change */}
      <ul className="scroll-light -mx-1 flex max-h-[min(32rem,70vh)] flex-col gap-2 overflow-y-auto overscroll-contain px-1 @2xl:hidden" tabIndex={0} aria-label="Stock history">
        {rows.map((m) => {
          const body = (
            <>
              <span className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block font-semibold text-forest-900">
                    {REASON[m.reason] ?? m.reason}
                    {m.orderNumber && <span className="whitespace-nowrap font-mono text-forest-700"> {m.orderNumber}</span>}
                  </span>
                  <span className="block text-sm text-ink-muted">
                    {m.size} · {when(m.createdAt)}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <Change n={m.change} />
                  <span className="block text-sm text-ink-muted tabular-nums">Now {m.stockAfter}</span>
                </span>
              </span>
              {m.note && <span className="mt-1 block text-sm text-ink-muted">{m.note}</span>}
            </>
          );
          return (
            <li key={m.id}>
              {m.orderId ? (
                <Link href={`/admin/orders/${m.orderId}`} className="block rounded-xl border border-cream-200 bg-white p-3 hover:border-forest-700">
                  {body}
                </Link>
              ) : (
                <div className="rounded-xl border border-cream-200 bg-white p-3">{body}</div>
              )}
            </li>
          );
        })}
      </ul>

      {/* wide: table, a row from an order opens it */}
      <div className="scroll-light hidden max-h-[min(36rem,70vh)] overflow-auto overscroll-contain rounded-xl border border-cream-200 @2xl:block" tabIndex={0} aria-label="Stock history">
        <table className="w-full text-left">
          <thead className="sticky top-0 border-b border-cream-200 bg-cream-50 text-sm text-ink-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">When</th>
              <th className="px-4 py-3 font-semibold">Size</th>
              <th className="px-4 py-3 font-semibold">Why</th>
              <th className="px-4 py-3 text-right font-semibold">Change</th>
              <th className="px-4 py-3 text-right font-semibold">Stock after</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-200 bg-white">
            {rows.map((m) => {
              const cells = (
                <>
                  <td className="whitespace-nowrap px-4 py-3 text-sm text-ink-muted">{when(m.createdAt)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{m.size}</td>
                  <td className="px-4 py-3">
                    {REASON[m.reason] ?? m.reason}
                    {m.orderId && m.orderNumber && (
                      <>
                        {" "}
                        <Link href={`/admin/orders/${m.orderId}`} className="whitespace-nowrap font-mono font-semibold text-forest-800 underline-offset-2 hover:underline">
                          {m.orderNumber}
                        </Link>
                      </>
                    )}
                    {m.note && <span className="block max-w-[40ch] text-sm text-ink-muted">{m.note}</span>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Change n={m.change} />
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{m.stockAfter}</td>
                </>
              );
              return m.orderId ? (
                <RowLink key={m.id} href={`/admin/orders/${m.orderId}`} className="transition-colors hover:bg-cream-100/70">
                  {cells}
                </RowLink>
              ) : (
                <tr key={m.id}>{cells}</tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
