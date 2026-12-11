// Fills an empty database with the shop's starting data: categories, the four
// ghee jars, store / delivery / page settings, and the admin login.
// Usage: npm run db:seed   (safe to run again: it never overwrites what exists)
//
// The admin is created from ADMIN_EMAIL and ADMIN_PASSWORD in .env, only if no
// admin exists yet. After the first run, remove ADMIN_PASSWORD from .env and
// change the password from Admin > Account.
import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";

const conn = process.env.DATABASE_URL;
if (!conn) throw new Error("Set DATABASE_URL in .env");

const COW_DESCRIPTION = [
  "Our A2 Desi Cow Ghee is made from the milk of indigenous cows raised on our family farm in Kemthal, Aligarh. The milk is set into curd, hand-churned with a wooden bilona to separate fresh makkhan, and then slowly heated on a low flame.",
  "The result is a golden, grainy ghee with a rich, nutty aroma, just like the ghee made in Indian homes for generations. Use it for tadka, rotis, parathas, dal, sweets or a spoonful with warm rice.",
];
const COW_HIGHLIGHTS = [
  "Made from A2 milk of indigenous desi cows",
  "Traditional Bilona method: curd, hand-churned, slow-cooked",
  "Golden colour, grainy texture and rich aroma",
  "No preservatives, colours or added flavours",
  "Lab tested for purity and quality",
];

const CATEGORIES = [
  { slug: "a2-desi-cow-ghee", name: "A2 Desi Cow Ghee", sort_order: 1 },
  { slug: "buffalo-ghee", name: "Buffalo Ghee", sort_order: 2 },
];

// Starting stock for every jar. Set the real numbers in Admin > Stock.
const START_STOCK = 50;

const PRODUCTS = [
  {
    slug: "a2-desi-cow-ghee-500g",
    category: "a2-desi-cow-ghee",
    name: "A2 Desi Cow Ghee",
    size: "500g (Trial Pack)",
    size_label: "500 g",
    price: 950,
    mrp: 1100,
    images: ["/images/product-cow-500g.png"],
    short: "Hand-churned Bilona ghee from the A2 milk of our indigenous cows. A trial pack to taste the difference.",
    description: COW_DESCRIPTION,
    highlights: COW_HIGHLIGHTS,
    ingredients: "100% ghee made from A2 desi cow milk.",
  },
  {
    slug: "a2-desi-cow-ghee-1kg",
    category: "a2-desi-cow-ghee",
    name: "A2 Desi Cow Ghee",
    size: "1 kg",
    size_label: "1 kg",
    price: 1800,
    mrp: 2100,
    images: ["/images/product-cow-1kg.png"],
    short: "Hand-churned Bilona ghee from the A2 milk of our indigenous cows, for everyday family cooking.",
    description: COW_DESCRIPTION,
    highlights: COW_HIGHLIGHTS,
    ingredients: "100% ghee made from A2 desi cow milk.",
  },
  {
    slug: "pure-buffalo-ghee-1kg",
    category: "buffalo-ghee",
    name: "Pure Buffalo Ghee",
    size: "1 kg",
    size_label: "1 kg",
    price: 1350,
    mrp: 1550,
    images: ["/images/product-buffalo-1kg.png"],
    short: "Thick, creamy Bilona ghee from the milk of our buffaloes, rich in taste and aroma.",
    description: [
      "Our Pure Buffalo Ghee is made from the milk of buffaloes raised on our family farm in Kemthal, Aligarh, using the same Bilona method as our cow ghee: curd, hand-churned makkhan, and slow heating on a low flame.",
      "Buffalo ghee is whiter, thicker and richer than cow ghee, with a higher fat content. It is loved for sweets, halwa, laddoos, parathas and deep-flavoured cooking.",
    ],
    highlights: [
      "Made from the milk of our own buffaloes",
      "Traditional Bilona method: curd, hand-churned, slow-cooked",
      "Thick, creamy texture with a rich taste",
      "No preservatives, colours or added flavours",
      "Lab tested for purity and quality",
    ],
    ingredients: "100% ghee made from buffalo milk.",
  },
  {
    slug: "a2-desi-cow-ghee-5kg",
    category: "a2-desi-cow-ghee",
    name: "A2 Desi Cow Ghee",
    size: "5 kg",
    size_label: "5 kg",
    price: 7999,
    mrp: 9500,
    images: ["/images/product-cow-5kg.png"],
    short: "Our A2 Bilona cow ghee in a large family jar, the best value for regular use.",
    description: COW_DESCRIPTION,
    highlights: COW_HIGHLIGHTS,
    ingredients: "100% ghee made from A2 desi cow milk.",
  },
];

const SETTINGS = {
  store: {
    name: "Velora Farms",
    tagline: "Traditional A2 Bilona Ghee from our family farm in Kemthal, Aligarh.",
    phone: "+91 7019241509",
    email: "authyfoods.dash@outlook.com",
    addressLine1: "Kemthal, Aligarh,",
    addressLine2: "Uttar Pradesh, India",
    instagram: "",
    facebook: "",
    youtube: "",
  },
  delivery: {
    flatFee: 0,
    freeAbove: 0,
    estimate: "Delivered in 4 to 7 working days across India.",
  },
  content: {
    announcements: [
      { icon: "truck", text: "Free Shipping on All Orders" },
      { icon: "wallet", text: "COD Available" },
      { icon: "leaf", text: "100% Natural" },
      { icon: "ban", text: "No Additives" },
      { icon: "sprout", text: "Traditional Bilona" },
    ],
    trust: [
      { icon: "cow", title: "A2 Desi Milk", sub: "From Indigenous Cows" },
      { icon: "flask", title: "Lab Tested", sub: "For Purity & Quality" },
      { icon: "leaf", title: "100% Natural", sub: "No Preservatives" },
      { icon: "truck", title: "Free Pan-India Shipping", sub: "On All Orders" },
    ],
    faqs: [
      {
        q: "What is Bilona ghee?",
        a: "Bilona ghee is made the traditional way. Whole milk is first set into curd, the curd is hand-churned with a wooden bilona to separate butter (makkhan), and that butter is slowly heated on a low flame until it turns into ghee. It is not made directly from cream or malai.",
      },
      {
        q: "What is the difference between A2 cow ghee and buffalo ghee?",
        a: "A2 cow ghee comes from the milk of our indigenous desi cows. It is golden-yellow, grainy and has a light, nutty aroma. Buffalo ghee is whiter, thicker and richer, with a higher fat content. Both are made with the same Bilona method.",
      },
      {
        q: "Is your ghee pure and free from additives?",
        a: "Yes. Our ghee is made only from milk from our own farm. We add no preservatives, colours, flavours or vegetable fats, and every batch is lab tested for purity and quality.",
      },
      {
        q: "How should I store the ghee?",
        a: "Keep the jar tightly closed in a cool, dry place away from direct sunlight. Always use a clean, dry spoon. Ghee does not need to be refrigerated. Please check the best-before date on the jar.",
      },
      {
        q: "Do you offer Cash on Delivery (COD)?",
        a: "Yes, Cash on Delivery is available on all orders. Shipping is free on all orders across India.",
      },
    ],
  },
};

function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

const client = new pg.Client({ connectionString: conn, ssl: { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query("begin");

  for (const c of CATEGORIES) {
    await client.query(
      "insert into categories (slug, name, sort_order) values ($1, $2, $3) on conflict (slug) do nothing",
      [c.slug, c.name, c.sort_order],
    );
  }

  let added = 0;
  for (const [i, p] of PRODUCTS.entries()) {
    const res = await client.query(
      `insert into products (slug, name, size, size_label, category_id, images, price, mrp, stock, short,
                             description, highlights, ingredients, is_featured, sort_order)
       values ($1, $2, $3, $4, (select id from categories where slug = $5), $6, $7, $8, $9, $10, $11, $12, $13, true, $14)
       on conflict (slug) do nothing
       returning id`,
      [p.slug, p.name, p.size, p.size_label, p.category, p.images, p.price, p.mrp, START_STOCK, p.short,
       p.description, p.highlights, p.ingredients, i + 1],
    );
    if (res.rows[0]) {
      added++;
      await client.query(
        "insert into stock_movements (product_id, change, stock_after, reason, note) values ($1, $2, $2, 'initial', 'Starting stock')",
        [res.rows[0].id, START_STOCK],
      );
    }
  }

  for (const [key, value] of Object.entries(SETTINGS)) {
    await client.query("insert into settings (key, value) values ($1, $2) on conflict (key) do nothing", [key, value]);
  }

  const { rows } = await client.query("select count(*)::int as n from admin_users");
  let admin = "admin already exists, left as is";
  if (rows[0].n === 0) {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env to create the admin.");
    await client.query("insert into admin_users (email, password_hash) values ($1, $2)", [email, hashPassword(password)]);
    admin = `admin created: ${email}`;
  }

  await client.query("commit");
  console.log(`Seeded. ${added} new products, ${admin}.`);
} catch (e) {
  await client.query("rollback");
  throw e;
} finally {
  await client.end();
}
