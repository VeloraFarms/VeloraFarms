// One-time move from the old catalogue (A2 cow 500 g / 1 kg / 5 kg, buffalo 1 kg)
// to 3 kinds of ghee x 3 sizes (0.5 L, 1 L, 5 L), see catalog-data.mjs.
// Usage: npm run db:migrate-variants
//
// The old rows are renamed, not deleted, so their ids (and anything that points
// at them) stay the same. Safe to run again: a category or product that already
// has its new slug is left exactly as it is, so later edits from the admin
// panel are never overwritten.
import pg from "pg";
import { CATEGORIES, PLACEHOLDER_PHOTOS, PRODUCTS } from "./catalog-data.mjs";

const conn = process.env.DATABASE_URL;
if (!conn) throw new Error("Set DATABASE_URL in .env");

const OLD_CATEGORY = {
  "buffalo-bilona-ghee": "buffalo-ghee",
  "a2-cow-bilona-ghee": "a2-desi-cow-ghee",
};
const OLD_PRODUCT = {
  "buffalo-bilona-ghee-1l": "pure-buffalo-ghee-1kg",
  "a2-cow-bilona-ghee-500ml": "a2-desi-cow-ghee-500g",
  "a2-cow-bilona-ghee-1l": "a2-desi-cow-ghee-1kg",
  "a2-cow-bilona-ghee-5l": "a2-desi-cow-ghee-5kg",
};

const client = new pg.Client({ connectionString: conn, ssl: { rejectUnauthorized: false } });
await client.connect();
const log = [];
try {
  await client.query("begin");

  for (const c of CATEGORIES) {
    const has = await client.query("select 1 from categories where slug = $1", [c.slug]);
    if (has.rowCount) continue;
    const renamed = await client.query(
      "update categories set slug = $1, name = $2, sort_order = $3, updated_at = now() where slug = $4",
      [c.slug, c.name, c.sort_order, OLD_CATEGORY[c.slug] ?? "-"],
    );
    if (renamed.rowCount) {
      log.push(`category ${OLD_CATEGORY[c.slug]} -> ${c.slug}`);
    } else {
      await client.query("insert into categories (slug, name, sort_order) values ($1, $2, $3)", [c.slug, c.name, c.sort_order]);
      log.push(`category added: ${c.slug}`);
    }
  }

  for (const [i, p] of PRODUCTS.entries()) {
    const has = await client.query("select 1 from products where slug = $1", [p.slug]);
    if (has.rowCount) continue;

    const fields = [p.slug, p.name, p.size, p.size_label, p.category, p.images, p.price, p.mrp, p.low_stock_at,
                    p.short, p.description, p.highlights, p.ingredients, i + 1];
    const old = await client.query("select id, stock from products where slug = $1 for update", [OLD_PRODUCT[p.slug] ?? "-"]);
    let id;
    let before = 0;
    if (old.rowCount) {
      id = old.rows[0].id;
      before = old.rows[0].stock;
      await client.query(
        `update products set slug = $1, name = $2, size = $3, size_label = $4,
                category_id = (select id from categories where slug = $5), images = $6, price = $7, mrp = $8,
                low_stock_at = $9, short = $10, description = $11, highlights = $12, ingredients = $13,
                sort_order = $14, stock = $16, is_active = true, is_featured = true, updated_at = now()
          where id = $15`,
        [...fields, id, p.stock],
      );
      log.push(`product ${OLD_PRODUCT[p.slug]} -> ${p.slug}`);
    } else {
      const res = await client.query(
        `insert into products (slug, name, size, size_label, category_id, images, price, mrp, low_stock_at,
                               short, description, highlights, ingredients, sort_order, stock, is_featured)
         values ($1, $2, $3, $4, (select id from categories where slug = $5), $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, true)
         returning id`,
        [...fields, p.stock],
      );
      id = res.rows[0].id;
      log.push(`product added: ${p.slug}`);
    }
    if (p.stock !== before) {
      await client.query(
        "insert into stock_movements (product_id, change, stock_after, reason, note) values ($1, $2, $3, $4, $5)",
        [id, p.stock - before, p.stock, old.rowCount ? "adjust" : "initial", old.rowCount ? "Sizes changed to litres" : "Starting stock"],
      );
    }
  }

  // real photos for products still showing a stand-in (an upload from the admin panel is kept)
  for (const p of PRODUCTS) {
    const res = await client.query(
      "update products set images = $1, updated_at = now() where slug = $2 and images <@ $3::text[] and images <> $1",
      [p.images, p.slug, PLACEHOLDER_PHOTOS],
    );
    if (res.rowCount) log.push(`photo set: ${p.slug}`);
  }

  await client.query("commit");
  console.log(log.length ? log.join("\n") : "Nothing to change, the catalogue is already up to date.");
} catch (e) {
  await client.query("rollback");
  throw e;
} finally {
  await client.end();
}
