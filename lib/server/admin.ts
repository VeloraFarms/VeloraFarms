import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cleanPage, PAGE_KEYS } from "../pages";
import { cleanAlertEmail, cleanContent, cleanDelivery, cleanStore } from "../settings";
import type { Category, Coupon, Order, OrderStatus, PageContent, Product, SiteSettings } from "../types";
import { PRODUCT_COLUMNS, toCategory, toCoupon, toOrder, toProduct } from "./mappers";
import { expireUnpaidOrders } from "./razorpay";
import { currentAdmin } from "./session";
import { db, must } from "./supabase";

// Reads for the admin panel: always fresh, never cached, admin only.
async function admin() {
  await connection();
  if (!(await currentAdmin())) redirect("/admin/login");
  return db();
}

/** Start of today and of this month, in India time, as ISO strings. */
function istStarts() {
  const IST = 5.5 * 60 * 60 * 1000;
  const now = new Date(Date.now() + IST);
  const day = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - IST;
  const month = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - IST;
  return { today: new Date(day).toISOString(), month: new Date(month).toISOString(), dayMs: day };
}

export type Badges = { orders: number; reviews: number; inquiries: number; lowStock: number };

export async function adminBadges(): Promise<Badges> {
  const sb = await admin();
  // give back the stock held by online orders that were never paid
  await expireUnpaidOrders();
  const [orders, reviews, inquiries, prods] = await Promise.all([
    sb.from("placed_orders").select("id", { count: "exact", head: true }).eq("status", "Confirmed"),
    sb.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending"),
    sb.from("inquiries").select("id", { count: "exact", head: true }).eq("status", "unresolved"),
    sb.from("products").select("stock, low_stock_at").eq("is_active", true),
  ]);
  return {
    orders: orders.count ?? 0,
    reviews: reviews.count ?? 0,
    inquiries: inquiries.count ?? 0,
    lowStock: (prods.data ?? []).filter((p) => p.stock <= p.low_stock_at).length,
  };
}

export async function adminOverview() {
  const sb = await admin();
  const { today, month, dayMs } = istStarts();
  const since14 = new Date(dayMs - 13 * 24 * 60 * 60 * 1000).toISOString();
  const [monthRows, recent, counts, customers, products, older] = await Promise.all([
    sb.from("placed_orders").select("total, status, created_at, items").gte("created_at", month),
    sb.from("placed_orders").select("*").order("created_at", { ascending: false }).limit(20),
    sb.from("placed_orders").select("status"),
    sb.from("customers").select("id", { count: "exact", head: true }),
    sb.from("products").select(PRODUCT_COLUMNS).order("stock"),
    sb.from("placed_orders").select("total, status, created_at").gte("created_at", since14).lt("created_at", month),
  ]);
  const live = (r: { status: string }) => r.status !== "Cancelled";
  const monthOrders = must(monthRows).filter(live);
  const todayOrders = monthOrders.filter((o) => o.created_at >= today);
  const statuses = must(counts);

  // sales per day, last 14 days (India time)
  const days: { date: string; total: number; orders: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const start = dayMs - i * 24 * 60 * 60 * 1000;
    days.push({ date: new Date(start + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10), total: 0, orders: 0 });
  }
  for (const o of [...monthOrders, ...must(older).filter(live)]) {
    const d = new Date(new Date(o.created_at).getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const slot = days.find((x) => x.date === d);
    if (slot) {
      slot.total += o.total;
      slot.orders += 1;
    }
  }

  // best sellers this month
  const sold = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const o of monthOrders) {
    for (const it of o.items as { productId: string; name: string; size: string; qty: number; price: number }[]) {
      const s = sold.get(it.productId) ?? { name: `${it.name} ${it.size}`, qty: 0, revenue: 0 };
      s.qty += it.qty;
      s.revenue += it.qty * it.price;
      sold.set(it.productId, s);
    }
  }

  const allProducts = must(products).map((p) => toProduct(p));
  return {
    todayOrders: todayOrders.length,
    todayRevenue: todayOrders.reduce((a, o) => a + o.total, 0),
    monthOrders: monthOrders.length,
    monthRevenue: monthOrders.reduce((a, o) => a + o.total, 0),
    toPack: statuses.filter((s) => s.status === "Confirmed" || s.status === "Processing").length,
    totalOrders: statuses.length,
    customers: customers.count ?? 0,
    lowStock: allProducts.filter((p) => p.isActive && p.stock <= p.lowStockAt),
    recent: must(recent).map(toOrder),
    days,
    bestSellers: [...sold.values()].sort((a, b) => b.qty - a.qty).slice(0, 10),
  };
}

export const ORDERS_PER_PAGE = 25;

export async function adminOrders(opts: { status?: string; q?: string; page?: number }) {
  const sb = await admin();
  const page = Math.max(1, opts.page ?? 1);
  let query = sb
    .from("placed_orders")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * ORDERS_PER_PAGE, page * ORDERS_PER_PAGE - 1);
  if (opts.status === "open") query = query.in("status", ["Confirmed", "Processing"]);
  else if (opts.status && opts.status !== "all") query = query.eq("status", opts.status);
  const q = opts.q?.trim().replace(/[%,()*]/g, " ").trim();
  if (q) {
    query = query.or(
      `order_number.ilike.%${q}%,customer_name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%,city.ilike.%${q}%,pincode.ilike.%${q}%`,
    );
  }
  const res = await query;
  return { orders: must(res).map(toOrder), total: res.count ?? 0, page };
}

export async function adminOrderCounts(): Promise<Record<OrderStatus | "all" | "open", number>> {
  const sb = await admin();
  const rows = must(await sb.from("placed_orders").select("status"));
  const c = { all: rows.length, open: 0, Confirmed: 0, Processing: 0, Shipped: 0, Delivered: 0, Cancelled: 0 };
  for (const r of rows) {
    c[r.status as OrderStatus] += 1;
    if (r.status === "Confirmed" || r.status === "Processing") c.open += 1;
  }
  return c;
}

export async function adminOrder(id: string): Promise<Order | null> {
  const sb = await admin();
  const { data } = await sb.from("placed_orders").select("*").eq("id", id).maybeSingle();
  return data ? toOrder(data) : null;
}

/** Earlier orders from the same phone number (to spot repeat customers). */
export async function adminOrdersByPhone(phone: string, exceptId?: string) {
  const sb = await admin();
  let q = sb.from("placed_orders").select("id, order_number, total, status, created_at").eq("phone", phone);
  if (exceptId) q = q.neq("id", exceptId);
  const rows = must(await q.order("created_at", { ascending: false }).limit(10));
  return rows.map((r) => ({ id: r.id, orderNumber: r.order_number, total: r.total, status: r.status as OrderStatus, createdAt: r.created_at }));
}

/** A product's own row: one kind of ghee, holding its sizes. */
export type AdminGroup = { id: string; slug: string; name: string; categoryId: string | null; sortOrder: number; isActive: boolean };

/**
 * One kind of ghee in the admin: its group (name, category, position, shown or
 * not) and its jar sizes (one product row each), in shop order. `key` is the
 * group id, or the product id for an old product that has no group.
 */
export type AdminProductGroup = { key: string; group: AdminGroup | null; variants: Product[] };

const toGroup = (r: Record<string, unknown>): AdminGroup => ({
  id: String(r.id),
  slug: String(r.slug),
  name: String(r.name),
  categoryId: (r.category_id as string | null) ?? null,
  sortOrder: Number(r.sort_order ?? 0),
  isActive: !!r.is_active,
});

/** Groups in shop order (the order of their sizes); a group with no sizes is left out. */
function groupRows(groups: AdminGroup[], products: Product[]): AdminProductGroup[] {
  const byId = new Map(groups.map((g) => [g.id, g]));
  const out = new Map<string, AdminProductGroup>();
  for (const p of products) {
    const g = p.groupId ? byId.get(p.groupId) : undefined;
    const key = g ? g.id : p.id;
    const entry = out.get(key);
    if (entry) entry.variants.push(p);
    else out.set(key, { key, group: g ?? null, variants: [p] });
  }
  return [...out.values()];
}

async function readCatalogue(sb: Awaited<ReturnType<typeof admin>>) {
  const [cats, groups, prods] = await Promise.all([
    sb.from("categories").select("*").order("sort_order").order("name"),
    sb.from("product_groups").select("*").order("sort_order").order("name"),
    sb.from("products").select(PRODUCT_COLUMNS).order("sort_order").order("created_at"),
  ]);
  return { cats: must(cats).map(toCategory), groups: must(groups).map(toGroup), products: must(prods).map((r) => toProduct(r)) };
}

/** Every category, for the product editor's category picker. */
export async function adminCategoryList(): Promise<Category[]> {
  const sb = await admin();
  return must(await sb.from("categories").select("*").order("sort_order").order("name")).map(toCategory);
}

/** Every product with its sizes, for the Products page. */
export async function adminProductGroups(): Promise<AdminProductGroup[]> {
  const { groups, products } = await readCatalogue(await admin());
  return groupRows(groups, products);
}

/**
 * Every category in shop order with the products in it, for the Categories
 * page, plus the products that have no category (e.g. after one was deleted).
 */
export async function adminCategories(): Promise<{
  list: { category: Category; products: AdminProductGroup[] }[];
  uncategorised: AdminProductGroup[];
}> {
  const { cats, groups, products } = await readCatalogue(await admin());
  const all = groupRows(groups, products);
  const catOf = (g: AdminProductGroup) => (g.group ? g.group.categoryId : g.variants[0].categoryId);
  const ids = new Set(cats.map((c) => c.id));
  return {
    list: cats.map((category) => ({ category, products: all.filter((g) => catOf(g) === category.id) })),
    uncategorised: all.filter((g) => {
      const c = catOf(g);
      return !c || !ids.has(c);
    }),
  };
}

/**
 * One product for the editor, by its group id (or, for an old product
 * without a group, its own id). A size's id finds the product it belongs to.
 */
export async function adminProductGroup(id: string): Promise<AdminProductGroup | null> {
  const { groups, products } = await readCatalogue(await admin());
  const all = groupRows(groups, products);
  return all.find((g) => g.key === id) ?? all.find((g) => g.variants.some((v) => v.id === id)) ?? null;
}

/** The next free position, for a new product (it goes last in its category). */
export async function adminNextPosition(): Promise<number> {
  const sb = await admin();
  const { data } = await sb.from("product_groups").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  return (data?.sort_order ?? 0) + 1;
}

export type StockMovement = {
  id: string;
  productId: string;
  productName: string;
  change: number;
  stockAfter: number;
  reason: string;
  orderId: string | null;
  orderNumber: string | null;
  note: string;
  createdAt: string;
};

export async function adminStockMovements(productIds?: string[], limit = 60): Promise<StockMovement[]> {
  const sb = await admin();
  let q = sb
    .from("stock_movements")
    .select("*, product:products(name, size_label), order:orders(order_number)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (productIds) q = q.in("product_id", productIds);
  return must(await q).map((r) => ({
    id: r.id,
    productId: r.product_id,
    productName: r.product ? `${r.product.name} ${r.product.size_label}`.trim() : "Deleted product",
    change: r.change,
    stockAfter: r.stock_after,
    reason: r.reason,
    orderId: r.order_id,
    orderNumber: r.order?.order_number ?? null,
    note: r.note ?? "",
    createdAt: r.created_at,
  }));
}

export async function adminCoupons(): Promise<Coupon[]> {
  const sb = await admin();
  return must(await sb.from("coupons").select("*").order("created_at", { ascending: false })).map(toCoupon);
}

/** One coupon, or null when there is none with this id. */
export async function adminCoupon(id: string): Promise<Coupon | null> {
  const sb = await admin();
  const { data } = await sb.from("coupons").select("*").eq("id", id).maybeSingle();
  return data ? toCoupon(data) : null;
}

export type AdminCustomer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  isBlocked: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  orders: number;
  spent: number;
};

export type AdminCustomerDetail = AdminCustomer & {
  address: Record<string, string>;
  orderList: { id: string; orderNumber: string; total: number; status: OrderStatus; createdAt: string; items: number }[];
  reviews: { id: string; productName: string; rating: number; status: string; createdAt: string }[];
};

/** One customer with their saved address, orders and reviews. */
export async function adminCustomer(id: string): Promise<AdminCustomerDetail | null> {
  const sb = await admin();
  const { data: c } = await sb.from("customers").select("id, name, email, phone, address, is_blocked, created_at, last_login_at").eq("id", id).maybeSingle();
  if (!c) return null;
  const [orders, reviews] = await Promise.all([
    sb.from("placed_orders").select("id, order_number, total, status, created_at, items").eq("customer_id", id).order("created_at", { ascending: false }).limit(100),
    sb.from("reviews").select("id, rating, status, created_at, product:products(name, size_label)").eq("customer_id", id).order("created_at", { ascending: false }).limit(50),
  ]);
  const orderList = must(orders).map((o) => ({
    id: o.id,
    orderNumber: o.order_number,
    total: o.total,
    status: o.status as OrderStatus,
    createdAt: o.created_at,
    items: Array.isArray(o.items) ? o.items.reduce((a: number, i: { qty?: number }) => a + (i.qty ?? 0), 0) : 0,
  }));
  const live = orderList.filter((o) => o.status !== "Cancelled");
  return {
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    address: c.address ?? {},
    isBlocked: c.is_blocked,
    createdAt: c.created_at,
    lastLoginAt: c.last_login_at,
    orders: live.length,
    spent: live.reduce((a, o) => a + o.total, 0),
    orderList,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    reviews: must(reviews).map((r: any) => ({
      id: r.id,
      productName: r.product ? `${r.product.name} ${r.product.size_label}` : "Deleted product",
      rating: r.rating,
      status: r.status,
      createdAt: r.created_at,
    })),
  };
}

export async function adminCustomers(q?: string): Promise<AdminCustomer[]> {
  const sb = await admin();
  let query = sb.from("customers").select("id, name, email, phone, is_blocked, created_at, last_login_at").order("created_at", { ascending: false }).limit(500);
  const s = q?.trim().replace(/[%,()*]/g, " ").trim();
  if (s) query = query.or(`name.ilike.%${s}%,email.ilike.%${s}%,phone.ilike.%${s}%`);
  const [custs, orders] = await Promise.all([query, sb.from("placed_orders").select("customer_id, total, status").not("customer_id", "is", null)]);
  const stats = new Map<string, { n: number; spent: number }>();
  for (const o of must(orders)) {
    if (o.status === "Cancelled") continue;
    const x = stats.get(o.customer_id) ?? { n: 0, spent: 0 };
    x.n += 1;
    x.spent += o.total;
    stats.set(o.customer_id, x);
  }
  return must(custs).map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    isBlocked: c.is_blocked,
    createdAt: c.created_at,
    lastLoginAt: c.last_login_at,
    orders: stats.get(c.id)?.n ?? 0,
    spent: stats.get(c.id)?.spent ?? 0,
  }));
}

export type AdminReview = {
  id: string;
  productName: string;
  productSlug: string;
  name: string;
  email: string;
  title: string;
  body: string;
  rating: number;
  status: "pending" | "approved" | "rejected";
  isFeatured: boolean;
  createdAt: string;
};

const REVIEW_COLUMNS = "*, product:products(name, size_label, slug), customer:customers(email)";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const toReview = (r: any): AdminReview => ({
  id: r.id,
  productName: r.product ? `${r.product.name} ${r.product.size_label}` : "Deleted product",
  productSlug: r.product?.slug ?? "",
  name: r.name,
  email: r.customer?.email ?? "",
  title: r.title,
  body: r.body,
  rating: r.rating,
  status: r.status,
  isFeatured: r.is_featured,
  createdAt: r.created_at,
});

export async function adminReviews(status: string): Promise<AdminReview[]> {
  const sb = await admin();
  let q = sb
    .from("reviews")
    .select(REVIEW_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(200);
  if (["pending", "approved", "rejected"].includes(status)) q = q.eq("status", status);
  return must(await q).map(toReview);
}

export async function adminReview(id: string): Promise<AdminReview | null> {
  const sb = await admin();
  const { data } = await sb.from("reviews").select(REVIEW_COLUMNS).eq("id", id).maybeSingle();
  return data ? toReview(data) : null;
}

export type Inquiry = {
  id: string;
  name: string;
  phone: string;
  email: string;
  topic: string;
  message: string;
  status: "unresolved" | "resolved";
  createdAt: string;
};

const toInquiry = (r: Record<string, string>): Inquiry => ({
  id: r.id,
  name: r.name,
  phone: r.phone,
  email: r.email,
  topic: r.topic,
  message: r.message,
  status: r.status as Inquiry["status"],
  createdAt: r.created_at,
});

export async function adminInquiries(status: string): Promise<Inquiry[]> {
  const sb = await admin();
  let q = sb.from("inquiries").select("*").order("created_at", { ascending: false }).limit(200);
  if (status === "unresolved" || status === "resolved") q = q.eq("status", status);
  return must(await q).map(toInquiry);
}

export async function adminInquiry(id: string): Promise<Inquiry | null> {
  const sb = await admin();
  const { data } = await sb.from("inquiries").select("*").eq("id", id).maybeSingle();
  return data ? toInquiry(data) : null;
}

export async function adminSettings(): Promise<SiteSettings> {
  const sb = await admin();
  const rows = must(await sb.from("settings").select("key, value"));
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  return { store: cleanStore(get("store")), delivery: cleanDelivery(get("delivery")), content: cleanContent(get("content")) };
}

/** Where new-order alerts go (Settings > Store details), the store email if not set. */
export async function adminOrderAlertEmail(): Promise<string> {
  const sb = await admin();
  const { data } = await sb.from("settings").select("value").eq("key", "store").maybeSingle();
  return cleanAlertEmail(data?.value);
}

/** Every page's content as saved (no cache), for the page editors and the preview. */
export async function adminPages(): Promise<PageContent> {
  const sb = await admin();
  const rows = must(await sb.from("settings").select("key, value").in("key", PAGE_KEYS));
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  return Object.fromEntries(PAGE_KEYS.map((k) => [k, cleanPage(k, get(k))])) as PageContent;
}

export async function adminAccount() {
  await admin();
  const me = await currentAdmin();
  const { data } = await db().from("admin_users").select("email, password_changed_at, last_login_at").eq("id", me!.id).single();
  return { email: data?.email ?? "", passwordChangedAt: data?.password_changed_at ?? null, lastLoginAt: data?.last_login_at ?? null };
}
