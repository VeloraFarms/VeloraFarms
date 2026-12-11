import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cleanPage, PAGE_KEYS } from "../pages";
import { cleanContent, cleanDelivery, cleanStore } from "../settings";
import type { Category, Coupon, Order, OrderStatus, PageContent, Product, SiteSettings } from "../types";
import { PRODUCT_COLUMNS, toCategory, toCoupon, toOrder, toProduct } from "./mappers";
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
  const [orders, reviews, inquiries, prods] = await Promise.all([
    sb.from("orders").select("id", { count: "exact", head: true }).eq("status", "Confirmed"),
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
    sb.from("orders").select("total, status, created_at, items").gte("created_at", month),
    sb.from("orders").select("*").order("created_at", { ascending: false }).limit(6),
    sb.from("orders").select("status"),
    sb.from("customers").select("id", { count: "exact", head: true }),
    sb.from("products").select(PRODUCT_COLUMNS).order("stock"),
    sb.from("orders").select("total, status, created_at").gte("created_at", since14).lt("created_at", month),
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
    bestSellers: [...sold.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
  };
}

export const ORDERS_PER_PAGE = 25;

export async function adminOrders(opts: { status?: string; q?: string; page?: number }) {
  const sb = await admin();
  const page = Math.max(1, opts.page ?? 1);
  let query = sb
    .from("orders")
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
  const rows = must(await sb.from("orders").select("status"));
  const c = { all: rows.length, open: 0, Confirmed: 0, Processing: 0, Shipped: 0, Delivered: 0, Cancelled: 0 };
  for (const r of rows) {
    c[r.status as OrderStatus] += 1;
    if (r.status === "Confirmed" || r.status === "Processing") c.open += 1;
  }
  return c;
}

export async function adminOrder(id: string): Promise<Order | null> {
  const sb = await admin();
  const { data } = await sb.from("orders").select("*").eq("id", id).maybeSingle();
  return data ? toOrder(data) : null;
}

/** Earlier orders from the same phone number (to spot repeat customers). */
export async function adminOrdersByPhone(phone: string, exceptId: string) {
  const sb = await admin();
  const rows = must(
    await sb.from("orders").select("id, order_number, total, status, created_at").eq("phone", phone).neq("id", exceptId).order("created_at", { ascending: false }).limit(10),
  );
  return rows.map((r) => ({ id: r.id, orderNumber: r.order_number, total: r.total, status: r.status as OrderStatus, createdAt: r.created_at }));
}

export async function adminProducts(): Promise<Product[]> {
  const sb = await admin();
  const rows = must(await sb.from("products").select(PRODUCT_COLUMNS).order("sort_order").order("created_at"));
  return rows.map((r) => toProduct(r));
}

export async function adminProduct(id: string): Promise<Product | null> {
  const sb = await admin();
  const { data } = await sb.from("products").select(PRODUCT_COLUMNS).eq("id", id).maybeSingle();
  return data ? toProduct(data) : null;
}

export async function adminCategories(): Promise<(Category & { productCount: number })[]> {
  const sb = await admin();
  const [cats, prods] = await Promise.all([
    sb.from("categories").select("*").order("sort_order").order("name"),
    sb.from("products").select("category_id"),
  ]);
  const counts = new Map<string, number>();
  for (const p of must(prods)) if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1);
  return must(cats).map((c) => ({ ...toCategory(c), productCount: counts.get(c.id) ?? 0 }));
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

export async function adminStockMovements(productId?: string, limit = 60): Promise<StockMovement[]> {
  const sb = await admin();
  let q = sb
    .from("stock_movements")
    .select("*, product:products(name, size_label), order:orders(order_number)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (productId) q = q.eq("product_id", productId);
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

export async function adminCustomers(q?: string): Promise<AdminCustomer[]> {
  const sb = await admin();
  let query = sb.from("customers").select("id, name, email, phone, is_blocked, created_at, last_login_at").order("created_at", { ascending: false }).limit(500);
  const s = q?.trim().replace(/[%,()*]/g, " ").trim();
  if (s) query = query.or(`name.ilike.%${s}%,email.ilike.%${s}%,phone.ilike.%${s}%`);
  const [custs, orders] = await Promise.all([query, sb.from("orders").select("customer_id, total, status").not("customer_id", "is", null)]);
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

export async function adminReviews(status: string): Promise<AdminReview[]> {
  const sb = await admin();
  let q = sb
    .from("reviews")
    .select("*, product:products(name, size_label, slug), customer:customers(email)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (["pending", "approved", "rejected"].includes(status)) q = q.eq("status", status);
  return must(await q).map((r) => ({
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
  }));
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

export async function adminInquiries(status: string): Promise<Inquiry[]> {
  const sb = await admin();
  let q = sb.from("inquiries").select("*").order("created_at", { ascending: false }).limit(200);
  if (status === "unresolved" || status === "resolved") q = q.eq("status", status);
  return must(await q).map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
    email: r.email,
    topic: r.topic,
    message: r.message,
    status: r.status,
    createdAt: r.created_at,
  }));
}

export async function adminSettings(): Promise<SiteSettings> {
  const sb = await admin();
  const rows = must(await sb.from("settings").select("key, value"));
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  return { store: cleanStore(get("store")), delivery: cleanDelivery(get("delivery")), content: cleanContent(get("content")) };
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
