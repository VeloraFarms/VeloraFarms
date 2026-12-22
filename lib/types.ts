// Shapes shared by the server, the storefront and the admin panel.

export type Category = {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  /** shown under the name on cards, e.g. "0.5 L (Trial Pack)" */
  size: string;
  /** short size for chips / cart, e.g. "0.5 L" */
  sizeLabel: string;
  /** the product (one kind of ghee) this size belongs to; null for an old lone product */
  groupId: string | null;
  /** the shop's Type filter */
  categoryId: string | null;
  categoryName: string;
  /** first photo, used on cards and in the cart */
  image: string;
  images: string[];
  price: number;
  /** compare-at price (MRP), shown struck through. 0 = none. */
  mrp: number;
  stock: number;
  lowStockAt: number;
  short: string;
  description: string[];
  highlights: string[];
  ingredients: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  rating?: number;
  reviewCount?: number;
};

export type IconKey =
  | "truck"
  | "wallet"
  | "leaf"
  | "ban"
  | "sprout"
  | "cow"
  | "flask"
  | "shield"
  | "heart"
  | "star"
  | "check"
  | "pin"
  | "bolt"
  | "brain"
  | "lotus"
  | "milk"
  | "bowl"
  | "churn"
  | "flame"
  | "jar"
  | "phone"
  | "mail";

export type StoreSettings = {
  name: string;
  tagline: string;
  phone: string;
  /** Second number, shown under the main one in the footer and on the Contact page. */
  phone2: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  instagram: string;
  facebook: string;
  youtube: string;
};

export type DeliverySettings = {
  /** charge per order in ₹; 0 = always free */
  flatFee: number;
  /** order value (after discount) from which delivery is free; 0 = never */
  freeAbove: number;
  estimate: string;
};

export type ContentSettings = {
  announcements: { icon: IconKey; text: string }[];
  trust: { icon: IconKey; title: string; sub: string }[];
  faqs: { q: string; a: string }[];
};

export type SiteSettings = { store: StoreSettings; delivery: DeliverySettings; content: ContentSettings };

/* ---------------------------------------------------------------- page content
   Every page's words and pictures, edited in Admin > Pages. */

export type IconItem = { icon: IconKey; title: string; text: string };
export type Cta = { label: string; href: string };

export type HomeSectionKey =
  | "products"
  | "trustbar"
  | "chooser"
  | "journey"
  | "bilona"
  | "process"
  | "compare"
  | "benefits"
  | "purity"
  | "farm"
  | "testimonials"
  | "faq"
  | "cta";

/** One line of the home comparison: what it is, ours, regular ghee. */
export type CompareRow = { label: string; ours: string; other: string };

/** One ghee in the home "which ghee is for you" chooser. */
export type ChooserItem = {
  short: string;
  title: string;
  tagline: string;
  badge: string;
  colour: string;
  texture: string;
  taste: string;
  bestFor: string;
  image: string;
  imageAlt: string;
  /** usually a product page; the card shows its sizes and price per litre */
  href: string;
  buttonLabel: string;
};

/** One stop of the home "milk to ghee" story. */
export type JourneyStep = { title: string; text: string; image: string; imageAlt: string };

export type HomeContent = {
  hero: {
    eyebrow: string;
    /** a new line in the title becomes a line break */
    title: string;
    text: string;
    primary: Cta;
    secondary: Cta;
    imageDesktop: string;
    imageMobile: string;
    imageAlt: string;
  };
  /** the order of the sections under the hero and trust strip */
  order: HomeSectionKey[];
  products: { show: boolean; eyebrow: string; title: string; sub: string; button: Cta; limit: number };
  /** a slim gold band of short promises, separate from the trust badges under the banner */
  trustbar: { show: boolean; items: { icon: IconKey; label: string }[] };
  /** our ghee next to regular market ghee, with two photos */
  compare: {
    show: boolean;
    eyebrow: string;
    title: string;
    sub: string;
    oursTitle: string;
    otherTitle: string;
    rows: CompareRow[];
    image: string;
    imageAlt: string;
    image2: string;
    image2Alt: string;
    button: Cta;
  };
  chooser: { show: boolean; eyebrow: string; title: string; sub: string; items: ChooserItem[] };
  /** a scroll story from milk to jar, with optional numbers on top */
  journey: {
    show: boolean;
    eyebrow: string;
    title: string;
    text: string;
    stats: { value: string; label: string }[];
    steps: JourneyStep[];
  };
  /** lab tests and licences: the report button and FSSAI badge hide until filled */
  purity: {
    show: boolean;
    eyebrow: string;
    title: string;
    text: string;
    checks: IconItem[];
    fssai: string;
    report: Cta;
    image: string;
    imageAlt: string;
  };
  bilona: { show: boolean; eyebrow: string; title: string; text: string; image: string; imageAlt: string; points: IconItem[] };
  process: { show: boolean; eyebrow: string; title: string; steps: IconItem[] };
  benefits: { show: boolean; eyebrow: string; title: string; items: { icon: IconKey; label: string }[] };
  farm: { show: boolean; eyebrow: string; title: string; text: string; image: string; imageAlt: string; facts: IconItem[]; button: Cta };
  testimonials: { show: boolean; eyebrow: string; title: string };
  faq: { show: boolean; eyebrow: string; title: string; sub: string; image: string; imageAlt: string };
  cta: { show: boolean; eyebrow: string; title: string; text: string; button: Cta; imageDesktop: string; imageMobile: string; imageAlt: string };
};

export type AboutContent = {
  hero: { eyebrow: string; title: string; text: string; location: string; image: string; imageAlt: string };
  values: { show: boolean; eyebrow: string; title: string; sub: string; items: IconItem[] };
  story: { show: boolean; eyebrow: string; title: string; text: string; note: string; image: string; imageAlt: string };
  /** the steps themselves are shared with the home page */
  process: { show: boolean; eyebrow: string; title: string };
  cta: { show: boolean; title: string; text: string; primary: Cta; secondary: Cta };
};

export type BenefitsContent = {
  hero: { eyebrow: string; title: string; text: string; image: string; imageAlt: string };
  benefits: { show: boolean; eyebrow: string; title: string; sub: string; items: IconItem[] };
  compare: { show: boolean; eyebrow: string; title: string; sub: string; bilona: { title: string; points: string[] }; regular: { title: string; points: string[] } };
  uses: { show: boolean; eyebrow: string; title: string; sub: string; items: IconItem[] };
  /** small print under the page: general information, not medical advice */
  note: string;
  cta: { show: boolean; title: string; text: string; primary: Cta; secondary: Cta };
};

export type ShopContent = {
  header: { eyebrow: string; title: string; sub: string };
  showTrust: boolean;
  compare: { show: boolean; eyebrow: string; title: string; sub: string; columns: { title: string; points: string[] }[] };
};

export type ContactContent = {
  header: { eyebrow: string; title: string; sub: string };
  phoneNote: string;
  emailNote: string;
  addressNote: string;
  formTitle: string;
  faq: { show: boolean; eyebrow: string; title: string };
};

export const POLICY_KEYS = ["shipping", "refund", "privacy", "terms"] as const;
export type PolicyKey = (typeof POLICY_KEYS)[number];
export type PolicyDoc = { title: string; body: string };
export type PoliciesContent = { updated: string } & Record<PolicyKey, PolicyDoc>;

export type PageContent = {
  home: HomeContent;
  about: AboutContent;
  benefits: BenefitsContent;
  shop: ShopContent;
  contact: ContactContent;
  policies: PoliciesContent;
};
export type PageKey = keyof PageContent;

export const ORDER_STATUSES = ["Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export type OrderItem = {
  productId: string;
  slug: string;
  name: string;
  size: string;
  image: string;
  qty: number;
  price: number;
  mrp: number;
};

export type Order = {
  id: string;
  orderNumber: string;
  customerId: string | null;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  notes: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode: string | null;
  deliveryFee: number;
  total: number;
  paymentMethod: "COD" | "Online";
  paymentStatus: "Pending" | "Paid" | "Refunded";
  razorpayPaymentId: string | null;
  status: OrderStatus;
  adminNote: string;
  courierName: string;
  awbCode: string;
  trackingUrl: string;
  /** Shiprocket booking: its ids, its latest status and the pickup date */
  shiprocketOrderId: string | null;
  shiprocketShipmentId: string | null;
  shipmentStatus: string | null;
  pickupDate: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
};

export type Coupon = {
  id: string;
  code: string;
  description: string;
  kind: "percent" | "flat";
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  startsAt: string | null;
  expiresAt: string | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  showAtCheckout: boolean;
};

/** A coupon as the checkout page sees it. */
export type CheckoutCoupon = Pick<Coupon, "code" | "description" | "kind" | "value" | "minOrder" | "maxDiscount">;

export type PublicReview = {
  id: string;
  name: string;
  title: string;
  body: string;
  rating: number;
  createdAt: string;
};

export type Testimonial = { name: string; text: string };
