// Fills an empty database with the shop's starting data: categories, the nine
// ghee jars (3 kinds x 3 sizes, see catalog-data.mjs), store / delivery / page settings, and the admin login.
// Usage: npm run db:seed   (safe to run again: it never overwrites what exists)
//
// The admin is created from ADMIN_EMAIL and ADMIN_PASSWORD in .env, only if no
// admin exists yet. After the first run, remove ADMIN_PASSWORD from .env and
// change the password from Admin > Account.
import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";
import { CATEGORIES, PRODUCTS } from "./catalog-data.mjs";

const conn = process.env.DATABASE_URL;
if (!conn) throw new Error("Set DATABASE_URL in .env");

const SETTINGS = {
  store: {
    name: "Farmly Farms",
    tagline: "Traditional A2 Bilona Ghee from our family farm in Kemthal, Aligarh.",
    phone: "+91 92597 45644",
    phone2: "+91 83928 32631",
    email: "info@farmlyproducts.com",
    addressLine1: "Kemthal, Aligarh,",
    addressLine2: "Uttar Pradesh, India",
    instagram: "https://www.instagram.com/farmly_farm/",
    facebook: "https://www.facebook.com/profile.php?id=61597935051866",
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
    // each kind of ghee is one product (group) in its own category
    await client.query(
      `insert into product_groups (slug, name, category_id, sort_order)
       values ($1, $2, (select id from categories where slug = $1), $3) on conflict (slug) do nothing`,
      [c.slug, c.name, c.sort_order],
    );
  }

  let added = 0;
  for (const [i, p] of PRODUCTS.entries()) {
    const res = await client.query(
      `insert into products (slug, name, size, size_label, category_id, group_id, images, price, mrp, stock, low_stock_at,
                             short, description, highlights, ingredients, is_featured, sort_order)
       values ($1, $2, $3, $4, (select id from categories where slug = $5), (select id from product_groups where slug = $5),
               $6, $7, $8, $9, $10, $11, $12, $13, $14, true, $15)
       on conflict (slug) do nothing
       returning id`,
      [p.slug, p.name, p.size, p.size_label, p.category, p.images, p.price, p.mrp, p.stock, p.low_stock_at,
       p.short, p.description, p.highlights, p.ingredients, i + 1],
    );
    if (res.rows[0]) {
      added++;
      await client.query(
        "insert into stock_movements (product_id, change, stock_after, reason, note) values ($1, $2, $2, 'initial', 'Starting stock')",
        [res.rows[0].id, p.stock],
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
