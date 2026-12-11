"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import type { PreviewView } from "@/components/preview/preview-client";
import { discountPct, formatINR } from "@/lib/products";
import type { Category, Product } from "@/lib/types";
import { createProduct, deleteProduct, updateProduct, type ProductInput } from "../../_actions/catalog";
import ImageUploader from "../../_ui/ImageUploader";
import { EditorWithPreview, LivePreview } from "../../_ui/LivePreview";
import { useRunAction } from "../../_ui/Toast";
import { btn, Card, CardTitle, Field, inputCls, textareaCls, Toggle } from "../../_ui/ui";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);

const toLines = (s: string) =>
  s
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

export default function ProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const router = useRouter();
  const run = useRunAction();
  const [pending, start] = useTransition();
  const editing = !!product;

  const [name, setName] = useState(product?.name ?? "");
  const [sizeLabel, setSizeLabel] = useState(product?.sizeLabel ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(editing);
  const [size, setSize] = useState(product?.size ?? "");
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? categories[0]?.id ?? "");
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [price, setPrice] = useState(String(product?.price ?? ""));
  const [mrp, setMrp] = useState(String(product?.mrp || ""));
  const [stock, setStock] = useState("0");
  const [lowStockAt, setLowStockAt] = useState(String(product?.lowStockAt ?? 5));
  const [short, setShort] = useState(product?.short ?? "");
  const [description, setDescription] = useState((product?.description ?? []).join("\n\n"));
  const [highlights, setHighlights] = useState((product?.highlights ?? []).join("\n"));
  const [ingredients, setIngredients] = useState(product?.ingredients ?? "");
  const [isFeatured, setFeatured] = useState(product?.isFeatured ?? true);
  const [isActive, setActive] = useState(product?.isActive ?? true);
  const [sortOrder, setSortOrder] = useState(String(product?.sortOrder ?? 0));

  const autoSlug = (n: string, s: string) => slugify(`${n} ${s}`);
  const off = discountPct({ price: Number(price) || 0, mrp: Number(mrp) || 0 });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const input: ProductInput = {
      name,
      slug,
      size: size || sizeLabel,
      sizeLabel,
      categoryId,
      images,
      price: Number(price),
      mrp: Number(mrp) || 0,
      lowStockAt: Number(lowStockAt),
      short,
      description: description.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean),
      highlights: toLines(highlights),
      ingredients,
      isFeatured,
      isActive,
      sortOrder: Number(sortOrder) || 0,
      ...(editing ? {} : { stock: Number(stock) || 0 }),
    };
    start(async () => {
      if (editing) {
        if (await run(() => updateProduct(product.id, input), "Product saved")) router.refresh();
      } else {
        let id = "";
        const ok = await run(async () => {
          const res = await createProduct(input);
          if (res.ok && res.data) id = res.data.id;
          return res;
        }, "Product added");
        if (ok) router.push(`/admin/products/${id}`);
      }
    });
  };

  // what the product looks like right now, for the live preview
  const [view, setView] = useState<PreviewView>("product");
  const draft = useMemo((): Product => {
    const priceN = Math.max(0, Math.floor(Number(price) || 0));
    return {
      id: product?.id ?? "new-product",
      slug: slug || "new-product",
      name: name || "Product name",
      size: size || sizeLabel,
      sizeLabel,
      categoryId: categoryId || null,
      categoryName: categories.find((c) => c.id === categoryId)?.name ?? "",
      image: images[0] ?? "/images/jar-cream-bg.png",
      images,
      price: priceN,
      mrp: Math.max(0, Math.floor(Number(mrp) || 0)),
      stock: editing ? product.stock : Math.max(0, Math.floor(Number(stock) || 0)),
      lowStockAt: Number(lowStockAt) || 0,
      short,
      description: description.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean),
      highlights: toLines(highlights),
      ingredients,
      isFeatured,
      // shown in the preview even while hidden from the shop
      isActive: true,
      sortOrder: Number(sortOrder) || 0,
      rating: product?.rating,
      reviewCount: product?.reviewCount,
    };
  }, [product, editing, slug, name, size, sizeLabel, categoryId, categories, images, price, mrp, stock, lowStockAt, short, description, highlights, ingredients, isFeatured, sortOrder]);
  const previewDraft = useMemo(() => ({ product: draft }), [draft]);

  const onDelete = () => {
    if (!product || !confirm(`Delete ${product.name} ${product.sizeLabel}? Its reviews are deleted too. Past orders keep their details. To only take it off the shop, use Hide instead.`)) return;
    start(async () => {
      if (await run(() => deleteProduct(product.id), "Product deleted")) router.push("/admin/products");
    });
  };

  return (
    <EditorWithPreview
      preview={
        <LivePreview
          view={view}
          draft={previewDraft}
          section={view === "shop" ? "products" : "top"}
          openHref={editing && product.isActive ? `/products/${product.slug}` : undefined}
          extra={
            <select aria-label="Page to preview" value={view} onChange={(e) => setView(e.target.value as PreviewView)} className="min-h-9 rounded-lg border border-cream-200 bg-white px-2 text-sm font-semibold">
              <option value="product">Product page</option>
              <option value="shop">Shop page</option>
              <option value="home">Home page</option>
            </select>
          }
        />
      }
    >
    <form onSubmit={onSubmit} className="@container flex flex-col gap-6">
      <div className="flex flex-col gap-6">
        <Card className="p-4 sm:p-5 lg:p-6">
          <CardTitle>Basics</CardTitle>
          <div className="grid gap-4 @md:grid-cols-2">
            <Field label="Product name" htmlFor="p-name" hint="Without the size, e.g. A2 Desi Cow Ghee" className="@md:col-span-2">
              <input
                id="p-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(autoSlug(e.target.value, sizeLabel));
                }}
                required
                maxLength={120}
                className={inputCls}
              />
            </Field>
            <Field label="Size" htmlFor="p-size-label" hint="Short, for the size picker and cart, e.g. 1 kg">
              <input
                id="p-size-label"
                value={sizeLabel}
                onChange={(e) => {
                  setSizeLabel(e.target.value);
                  if (!slugTouched) setSlug(autoSlug(name, e.target.value));
                }}
                required
                maxLength={30}
                className={inputCls}
              />
            </Field>
            <Field label="Size on product cards" htmlFor="p-size" hint="e.g. 500g (Trial Pack). Leave empty to use the size." optional>
              <input id="p-size" value={size} onChange={(e) => setSize(e.target.value)} maxLength={60} className={inputCls} />
            </Field>
            <Field label="Category" htmlFor="p-cat" hint={<Link href="/admin/categories" className="underline">Manage categories</Link>}>
              <select id="p-cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputCls}>
                <option value="">No category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.isActive ? "" : " (hidden)"}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Web address" htmlFor="p-slug" hint={`velorafarms.in/products/${slug || "..."}`}>
              <input
                id="p-slug"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugify(e.target.value));
                }}
                required
                maxLength={120}
                className={inputCls}
              />
            </Field>
          </div>
        </Card>

        <Card className="p-4 sm:p-5 lg:p-6">
          <ImageUploader
            value={images}
            onChange={setImages}
            folder="products"
            max={10}
            label="Photos"
            hint="The first photo is shown on product cards and in the cart. Square photos look best. A photo of ghee being poured is added after these on the product page."
          />
        </Card>

        <Card className="p-4 sm:p-5 lg:p-6">
          <CardTitle>Description</CardTitle>
          <div className="flex flex-col gap-4">
            <Field label="Short description" htmlFor="p-short" hint="One or two lines under the price.">
              <textarea id="p-short" value={short} onChange={(e) => setShort(e.target.value)} maxLength={300} rows={2} className={textareaCls} />
            </Field>
            <Field label="Full description" htmlFor="p-desc" hint="Leave an empty line between paragraphs.">
              <textarea id="p-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={7} className={textareaCls} />
            </Field>
            <Field label="Key highlights" htmlFor="p-hl" hint="One per line.">
              <textarea id="p-hl" value={highlights} onChange={(e) => setHighlights(e.target.value)} rows={5} className={textareaCls} />
            </Field>
            <Field label="Ingredients" htmlFor="p-ing">
              <input id="p-ing" value={ingredients} onChange={(e) => setIngredients(e.target.value)} maxLength={300} className={inputCls} />
            </Field>
          </div>
        </Card>
      </div>

      <div className="grid items-start gap-6 @2xl:grid-cols-3">
        <Card className="p-4 sm:p-5">
          <CardTitle>Price</CardTitle>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price (₹)" htmlFor="p-price">
              <input id="p-price" type="number" inputMode="numeric" min={1} step={1} value={price} onChange={(e) => setPrice(e.target.value)} required className={inputCls} />
            </Field>
            <Field label="MRP (₹)" htmlFor="p-mrp" optional>
              <input id="p-mrp" type="number" inputMode="numeric" min={0} step={1} value={mrp} onChange={(e) => setMrp(e.target.value)} className={inputCls} />
            </Field>
          </div>
          <p className="mt-2 text-sm text-ink-muted">
            {off > 0 ? `Shown as ${off}% off (customer saves ${formatINR(Number(mrp) - Number(price))}).` : "MRP is shown struck through when it is higher than the price. Use the MRP printed on the jar."}
          </p>
        </Card>

        <Card className="p-4 sm:p-5">
          <CardTitle hint={editing ? "To add or remove jars, use the Stock page." : undefined}>Stock</CardTitle>
          <div className="grid grid-cols-2 gap-3">
            {editing ? (
              <div>
                <p className="mb-1 text-sm font-semibold text-forest-900">In stock</p>
                <p className="flex min-h-11 items-center text-lg font-bold tabular-nums">{product.stock}</p>
              </div>
            ) : (
              <Field label="Opening stock" htmlFor="p-stock">
                <input id="p-stock" type="number" inputMode="numeric" min={0} step={1} value={stock} onChange={(e) => setStock(e.target.value)} className={inputCls} />
              </Field>
            )}
            <Field label="Low stock alert at" htmlFor="p-low">
              <input id="p-low" type="number" inputMode="numeric" min={0} step={1} value={lowStockAt} onChange={(e) => setLowStockAt(e.target.value)} className={inputCls} />
            </Field>
          </div>
          {editing && (
            <Link href="/admin/stock" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-forest-700 underline">
              Change stock
            </Link>
          )}
        </Card>

        <Card className="flex flex-col gap-1 p-4 sm:p-5">
          <CardTitle>Visibility</CardTitle>
          <Toggle checked={isActive} onChange={setActive} label="Show on the shop" description="Hidden products can't be seen or ordered." />
          <Toggle checked={isFeatured} onChange={setFeatured} label="Feature on the home page" />
          <Field label="Position" htmlFor="p-sort" hint="Lower numbers come first." className="mt-2">
            <input id="p-sort" type="number" inputMode="numeric" step={1} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className={inputCls} />
          </Field>
        </Card>

      </div>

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
