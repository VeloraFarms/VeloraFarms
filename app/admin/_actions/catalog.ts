"use server";

import { imagekitUploadAuth } from "@/lib/server/imagekit";
import { requireAdmin } from "@/lib/server/session";
import { db, must } from "@/lib/server/supabase";
import { attempt, fail, imageList, int, lines, refreshShop, text, UUID_RE, type ActionResult } from "./shared";

export async function getUploadAuth() {
  await requireAdmin();
  return imagekitUploadAuth();
}

// ---------------- products ----------------
// A product is one kind of ghee: a product group holding the shared details and
// its category (the shop's Type filter), with each jar size as its own product
// row (own price, photos and stock).

export type VariantInput = {
  /** empty for a size added in the editor */
  id: string | null;
  sizeLabel: string;
  images: string[];
  price: number;
  mrp: number;
  lowStockAt: number;
  isActive: boolean;
  /** jars to add (+) or take out (-); for a new size, its opening stock */
  stockChange: number;
};

export type ProductGroupInput = {
  /** empty when adding a product */
  groupId: string | null;
  /** the shop's Type filter; empty for none */
  categoryId: string | null;
  name: string;
  short: string;
  description: string[];
  highlights: string[];
  ingredients: string;
  isFeatured: boolean;
  isActive: boolean;
  position: number;
  /** why the stock changed, kept in the stock history */
  stockNote: string;
  /** in the order the sizes appear on the shop; the first one is on the shop card */
  variants: VariantInput[];
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

/** "0.5 L" -> "500ml", "1 L" -> "1l", "2 kg" -> "2kg", anything else slugified. */
function sizeSlug(label: string) {
  const m = label.trim().toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(l|ltr|litre|liter|kg|g|gm|ml)$/);
  if (!m) return slugify(label) || "size";
  const n = Number(m[1]);
  const unit = { ltr: "l", litre: "l", liter: "l", gm: "g" }[m[2]] ?? m[2];
  if (unit === "l" && n < 1) return `${Math.round(n * 1000)}ml`;
  if (unit === "kg" && n < 1) return `${Math.round(n * 1000)}g`;
  return `${String(n).replace(".", "-")}${unit}`;
}

/** base, base-2, base-3... the first not in `taken` */
function freeSlug(base: string, taken: Set<string>) {
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  taken.add(slug);
  return slug;
}

export async function saveProductGroup(input: ProductGroupInput): Promise<ActionResult<{ id: string }>> {
  return attempt<{ id: string }>(async () => {
    await requireAdmin();
    const name = text(input.name, 120);
    const position = int(input.position ?? 0, -10_000, 10_000);
    if (name.length < 2) return fail("Please enter the product name.");
    if (position === null) return fail("Position must be a whole number.");
    const groupId = input.groupId && UUID_RE.test(input.groupId) ? input.groupId : null;
    const categoryId = input.categoryId && UUID_RE.test(input.categoryId) ? input.categoryId : null;
    if (!Array.isArray(input.variants) || input.variants.length === 0) return fail("Add at least one size.");
    if (input.variants.length > 20) return fail("A product can have up to 20 sizes.");

    const variants = [];
    const seen = new Set<string>();
    for (const v of input.variants) {
      const sizeLabel = text(v.sizeLabel, 30);
      const label = sizeLabel || "a size";
      if (!sizeLabel) return fail("Please enter every size, e.g. 1 L.");
      if (seen.has(sizeLabel.toLowerCase())) return fail(`The size ${sizeLabel} is listed twice.`);
      seen.add(sizeLabel.toLowerCase());
      const price = int(v.price, 1, 10_000_000);
      const mrp = int(v.mrp ?? 0, 0, 10_000_000);
      const lowStockAt = int(v.lowStockAt, 0, 100_000);
      const stockChange = int(v.stockChange ?? 0, -1_000_000, 1_000_000);
      if (price === null) return fail(`Please enter the price of ${label} in whole rupees.`);
      if (mrp === null) return fail(`MRP of ${label} must be a whole number of rupees (or empty).`);
      if (mrp > 0 && mrp < price) return fail(`MRP of ${label} can't be lower than its price.`);
      if (lowStockAt === null) return fail(`The low stock alert of ${label} must be a whole number.`);
      if (stockChange === null) return fail(`Stock of ${label} must be a whole number.`);
      const images = imageList(v.images, 10);
      if (images.length === 0) return fail(`Please add a photo for ${label}.`);
      const id = v.id && UUID_RE.test(v.id) ? v.id : null;
      variants.push({ id, size_label: sizeLabel, images, price, mrp, low_stock_at: lowStockAt, is_active: !!v.isActive, stock_change: stockChange, slug: "" });
    }

    // web addresses: a new product gets one from its name, a new size from the product and size
    const sb = db();
    const [grps, prods] = await Promise.all([sb.from("product_groups").select("id, slug"), sb.from("products").select("slug")]);
    const groupSlugs = new Set(must(grps).map((g) => g.slug as string));
    const productSlugs = new Set(must(prods).map((p) => p.slug as string));
    const base = groupId ? (must(grps).find((g) => g.id === groupId)?.slug ?? slugify(name)) : freeSlug(slugify(name) || "ghee", groupSlugs);
    for (const v of variants) if (!v.id) v.slug = freeSlug(`${base}-${sizeSlug(v.size_label)}`.slice(0, 120), productSlugs);

    const { data, error } = await sb.rpc("save_product_group", {
      p: {
        group: { id: groupId, slug: base, sort_order: position, is_active: !!input.isActive },
        category_id: categoryId,
        name,
        short: text(input.short, 300),
        description: lines(input.description, 10, 2000),
        highlights: lines(input.highlights, 12, 200),
        ingredients: text(input.ingredients, 300),
        is_featured: !!input.isFeatured,
        note: text(input.stockNote, 200),
        variants,
      },
    });
    if (error) throw new Error(error.message);
    refreshShop("catalog");
    return { ok: true, data: { id: String(data) } };
  });
}

/** Show or hide a whole product (all its sizes) on the shop. */
export async function setProductGroupActive(key: string, active: boolean): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (!UUID_RE.test(key)) return fail("Product not found.");
    const sb = db();
    const grp = await sb.from("product_groups").update({ is_active: active }).eq("id", key).select("id");
    if (!must(grp).length) must(await sb.from("products").update({ is_active: active }).eq("id", key).select("id").single());
    refreshShop("catalog");
    return { ok: true };
  });
}

/** Deletes a product and all its sizes. Past orders keep their own copy of the name and price. */
export async function deleteProductGroup(key: string): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (!UUID_RE.test(key)) return fail("Product not found.");
    const sb = db();
    const grp = must(await sb.from("product_groups").select("id").eq("id", key));
    if (grp.length) {
      must(await sb.from("products").delete().eq("group_id", key).select("id"));
      must(await sb.from("product_groups").delete().eq("id", key).select("id").single());
    } else {
      must(await sb.from("products").delete().eq("id", key).select("id").single());
    }
    refreshShop("catalog", "reviews");
    return { ok: true };
  });
}

/** Deletes one size. Past orders keep their own copy of the name and price. */
export async function deleteVariant(id: string): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (!UUID_RE.test(id)) return fail("Size not found.");
    const sb = db();
    const row = must(await sb.from("products").select("group_id").eq("id", id).single());
    if (row.group_id) {
      const { count } = await sb.from("products").select("id", { count: "exact", head: true }).eq("group_id", row.group_id);
      if ((count ?? 0) <= 1) return fail("A product needs at least one size. To remove it from the shop, hide or delete the product.");
    }
    must(await sb.from("products").delete().eq("id", id).select("id").single());
    refreshShop("catalog", "reviews");
    return { ok: true };
  });
}

// ---------------- categories ----------------
// A category is a choice in the shop's Type filter (e.g. Buffalo Bilona Ghee).
// Each product picks its category in the product editor.

/** Adds a category at the end of the list. */
export async function createCategory(newName: string): Promise<ActionResult<{ id: string }>> {
  return attempt<{ id: string }>(async () => {
    await requireAdmin();
    const name = text(newName, 120);
    if (name.length < 2) return fail("Please enter the category name.");
    const sb = db();
    const all = must(await sb.from("categories").select("slug, sort_order"));
    const slug = freeSlug(slugify(name) || "category", new Set(all.map((c) => c.slug as string)));
    const sortOrder = all.reduce((m, c) => Math.max(m, Number(c.sort_order) || 0), 0) + 1;
    const row = must(await sb.from("categories").insert({ name, slug, sort_order: sortOrder, is_active: true }).select("id").single());
    refreshShop("catalog");
    return { ok: true, data: { id: String(row.id) } };
  });
}

/** Renames a category (its name in the shop's Type filter). */
export async function renameCategory(id: string, newName: string): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (!UUID_RE.test(id)) return fail("Category not found.");
    const name = text(newName, 120);
    if (name.length < 2) return fail("Please enter the category name.");
    must(await db().from("categories").update({ name }).eq("id", id).select("id").single());
    refreshShop("catalog");
    return { ok: true };
  });
}

/** Shows or hides a category; its products are hidden with it. */
export async function setCategoryActive(id: string, active: boolean): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (!UUID_RE.test(id)) return fail("Category not found.");
    must(await db().from("categories").update({ is_active: active }).eq("id", id).select("id").single());
    refreshShop("catalog");
    return { ok: true };
  });
}

/** Deletes a category that has no products left in it. */
export async function deleteCategory(id: string): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (!UUID_RE.test(id)) return fail("Category not found.");
    const sb = db();
    const [{ count: groups }, { count: lone }] = await Promise.all([
      sb.from("product_groups").select("id", { count: "exact", head: true }).eq("category_id", id),
      sb.from("products").select("id", { count: "exact", head: true }).eq("category_id", id).is("group_id", null),
    ]);
    if ((groups ?? 0) + (lone ?? 0) > 0) return fail("This category still has products. Move them to another category in the product editor first.");
    must(await sb.from("categories").delete().eq("id", id).select("id").single());
    refreshShop("catalog");
    return { ok: true };
  });
}

/** Puts the categories in this order (the shop's Type filter, and its products, follow it). */
export async function setCategoryOrder(ids: string[]): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500 || !ids.every((id) => typeof id === "string" && UUID_RE.test(id)) || new Set(ids).size !== ids.length)
      return fail("The list of categories changed. Please reload the page and try again.");
    const { error } = await db().rpc("set_category_order", { p_ids: ids });
    if (error) throw new Error(error.message);
    refreshShop("catalog");
    return { ok: true };
  });
}
