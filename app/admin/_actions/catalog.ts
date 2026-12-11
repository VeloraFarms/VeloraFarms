"use server";

import { imagekitUploadAuth } from "@/lib/server/imagekit";
import { requireAdmin } from "@/lib/server/session";
import { db, must } from "@/lib/server/supabase";
import { attempt, fail, imageList, int, lines, refreshShop, SLUG_RE, text, UUID_RE, type ActionResult } from "./shared";

export async function getUploadAuth() {
  await requireAdmin();
  return imagekitUploadAuth();
}

// ---------------- products ----------------

export type ProductInput = {
  name: string;
  slug: string;
  size: string;
  sizeLabel: string;
  categoryId: string;
  images: string[];
  price: number;
  mrp: number;
  lowStockAt: number;
  short: string;
  description: string[];
  highlights: string[];
  ingredients: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  /** only when creating: the opening stock */
  stock?: number;
};

function cleanProduct(input: ProductInput) {
  const name = text(input.name, 120);
  const slug = text(input.slug, 120).toLowerCase();
  const price = int(input.price, 1, 10_000_000);
  const mrp = int(input.mrp ?? 0, 0, 10_000_000);
  const lowStockAt = int(input.lowStockAt, 0, 100_000);
  const sortOrder = int(input.sortOrder ?? 0, -100_000, 100_000);
  if (name.length < 2) return "Please enter the product name.";
  if (!SLUG_RE.test(slug)) return "The web address may only use small letters, numbers and dashes (like a2-cow-ghee-1kg).";
  if (price === null) return "Please enter a price in whole rupees.";
  if (mrp === null) return "MRP must be a whole number of rupees (or 0 for none).";
  if (mrp > 0 && mrp < price) return "MRP can't be lower than the selling price.";
  if (lowStockAt === null) return "The low stock alert must be a whole number.";
  if (sortOrder === null) return "Position must be a whole number.";
  const categoryId = input.categoryId && UUID_RE.test(input.categoryId) ? input.categoryId : null;
  const images = imageList(input.images, 10);
  if (images.length === 0) return "Please add at least one photo.";
  return {
    name,
    slug,
    size: text(input.size, 60),
    size_label: text(input.sizeLabel, 30),
    category_id: categoryId,
    images,
    price,
    mrp,
    low_stock_at: lowStockAt,
    short: text(input.short, 300),
    description: lines(input.description, 10, 2000),
    highlights: lines(input.highlights, 12, 200),
    ingredients: text(input.ingredients, 300),
    is_featured: !!input.isFeatured,
    is_active: !!input.isActive,
    sort_order: sortOrder,
  };
}

export async function createProduct(input: ProductInput): Promise<ActionResult<{ id: string }>> {
  return attempt<{ id: string }>(async () => {
    await requireAdmin();
    const row = cleanProduct(input);
    if (typeof row === "string") return fail(row);
    const stock = int(input.stock ?? 0, 0, 1_000_000);
    if (stock === null) return fail("Opening stock must be a whole number.");
    const created = must(await db().from("products").insert({ ...row, stock }).select("id").single());
    if (stock > 0) {
      await db().from("stock_movements").insert({ product_id: created.id, change: stock, stock_after: stock, reason: "initial", note: "Opening stock" });
    }
    refreshShop("catalog");
    return { ok: true, data: { id: created.id } };
  });
}

export async function updateProduct(id: string, input: ProductInput): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    if (!UUID_RE.test(id)) return fail("Product not found.");
    const row = cleanProduct(input);
    if (typeof row === "string") return fail(row);
    must(await db().from("products").update(row).eq("id", id).select("id").single());
    refreshShop("catalog");
    return { ok: true };
  });
}

export async function setProductActive(id: string, active: boolean): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    must(await db().from("products").update({ is_active: active }).eq("id", id).select("id").single());
    refreshShop("catalog");
    return { ok: true };
  });
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    // Old orders keep their own copy of the product name and price, so deleting is safe.
    must(await db().from("products").delete().eq("id", id).select("id").single());
    refreshShop("catalog", "reviews");
    return { ok: true };
  });
}

// ---------------- stock ----------------

export async function adjustStock(input: { productId: string; mode: "add" | "remove" | "set"; value: number; note: string }): Promise<ActionResult<{ stock: number }>> {
  return attempt<{ stock: number }>(async () => {
    await requireAdmin();
    if (!UUID_RE.test(input.productId)) return fail("Product not found.");
    const n = int(input.value, 0, 1_000_000);
    if (n === null) return fail("Please enter a whole number.");
    if (input.mode !== "set" && n === 0) return fail("Please enter how many jars.");
    const { data, error } = await db().rpc("adjust_stock", {
      p_product: input.productId,
      p_mode: input.mode === "set" ? "set" : "add",
      p_value: input.mode === "remove" ? -n : n,
      p_note: text(input.note, 200),
    });
    if (error) throw new Error(error.message);
    refreshShop("catalog");
    return { ok: true, data: { stock: Number(data) } };
  });
}

export async function setLowStockAt(productId: string, value: number): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const n = int(value, 0, 100_000);
    if (n === null) return fail("Please enter a whole number.");
    must(await db().from("products").update({ low_stock_at: n }).eq("id", productId).select("id").single());
    refreshShop("catalog");
    return { ok: true };
  });
}

// ---------------- categories ----------------

export async function saveCategory(input: { id?: string; name: string; slug: string; sortOrder: number; isActive: boolean }): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const name = text(input.name, 60);
    const slug = text(input.slug, 60).toLowerCase();
    const sortOrder = int(input.sortOrder ?? 0, -10_000, 10_000);
    if (name.length < 2) return fail("Please enter the category name.");
    if (!SLUG_RE.test(slug)) return fail("The web address may only use small letters, numbers and dashes.");
    if (sortOrder === null) return fail("Position must be a whole number.");
    const row = { name, slug, sort_order: sortOrder, is_active: !!input.isActive };
    if (input.id) must(await db().from("categories").update(row).eq("id", input.id).select("id").single());
    else must(await db().from("categories").insert(row).select("id").single());
    refreshShop("catalog");
    return { ok: true };
  });
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  return attempt(async () => {
    await requireAdmin();
    const { count } = await db().from("products").select("id", { count: "exact", head: true }).eq("category_id", id);
    if (count) return fail(`Move or delete its ${count} product${count === 1 ? "" : "s"} first.`);
    must(await db().from("categories").delete().eq("id", id).select("id").single());
    refreshShop("catalog");
    return { ok: true };
  });
}
