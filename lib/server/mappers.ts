import "server-only";
import type { Category, Coupon, Order, OrderItem, Product } from "../types";

// Database rows (snake_case) to app objects (camelCase).

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const PRODUCT_COLUMNS = "*, category:categories(name)";

export const toCategory = (r: Row): Category => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  sortOrder: r.sort_order ?? 0,
  isActive: !!r.is_active,
});

export const toProduct = (r: Row, stats?: { rating: number; reviews: number }): Product => {
  const images: string[] = Array.isArray(r.images) ? r.images.filter(Boolean) : [];
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    size: r.size ?? "",
    sizeLabel: r.size_label ?? "",
    groupId: r.group_id ?? null,
    categoryId: r.category_id ?? null,
    categoryName: r.category?.name ?? "",
    image: images[0] ?? "/images/jar-cream-bg.png",
    images,
    price: r.price,
    mrp: r.mrp ?? 0,
    stock: r.stock ?? 0,
    lowStockAt: r.low_stock_at ?? 0,
    short: r.short ?? "",
    description: r.description ?? [],
    highlights: r.highlights ?? [],
    ingredients: r.ingredients ?? "",
    isFeatured: !!r.is_featured,
    isActive: !!r.is_active,
    sortOrder: r.sort_order ?? 0,
    ...(stats ? { rating: stats.rating, reviewCount: stats.reviews } : {}),
  };
};

export const toOrder = (r: Row): Order => ({
  id: r.id,
  orderNumber: r.order_number,
  customerId: r.customer_id ?? null,
  customerName: r.customer_name,
  phone: r.phone,
  email: r.email ?? "",
  address: r.address,
  landmark: r.landmark ?? "",
  city: r.city,
  state: r.state,
  pincode: r.pincode,
  notes: r.notes ?? "",
  items: (r.items ?? []) as OrderItem[],
  subtotal: r.subtotal,
  discount: r.discount ?? 0,
  couponCode: r.coupon_code ?? null,
  deliveryFee: r.delivery_fee ?? 0,
  total: r.total,
  paymentMethod: r.payment_method,
  paymentStatus: r.payment_status,
  razorpayPaymentId: r.razorpay_payment_id ?? null,
  status: r.status,
  adminNote: r.admin_note ?? "",
  courierName: r.courier_name ?? "",
  awbCode: r.awb_code ?? "",
  trackingUrl: r.tracking_url ?? "",
  shiprocketOrderId: r.shiprocket_order_id ?? null,
  shiprocketShipmentId: r.shiprocket_shipment_id ?? null,
  shipmentStatus: r.shipment_status ?? null,
  pickupDate: r.shiprocket_pickup_date ?? null,
  shippedAt: r.shipped_at ?? null,
  deliveredAt: r.delivered_at ?? null,
  createdAt: r.created_at,
});

export const toCoupon = (r: Row): Coupon => ({
  id: r.id,
  code: r.code,
  description: r.description ?? "",
  kind: r.kind,
  value: r.value,
  minOrder: r.min_order ?? 0,
  maxDiscount: r.max_discount ?? null,
  startsAt: r.starts_at ?? null,
  expiresAt: r.expires_at ?? null,
  usageLimit: r.usage_limit ?? null,
  usedCount: r.used_count ?? 0,
  isActive: !!r.is_active,
  showAtCheckout: !!r.show_at_checkout,
});
