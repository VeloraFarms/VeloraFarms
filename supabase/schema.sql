-- ============================================================
-- Farmly Farms: database schema
-- Apply with: npm run db:apply   (safe to run again)
--
-- Every table has RLS on and NO policies: the browser never talks to the
-- database. All reads and writes go through the Next.js server with the
-- secret (service-role) key.
-- ============================================================

create extension if not exists pgcrypto;

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- admin (one row: the shop owner) ----------
create table if not exists public.admin_users (
  id                   uuid primary key default gen_random_uuid(),
  email                text not null unique check (email = lower(email)),
  password_hash        text not null,
  password_changed_at  timestamptz not null default now(),
  last_login_at        timestamptz,
  created_at           timestamptz not null default now()
);

-- ---------- categories ----------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null,
  sort_order  int  not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- product groups (one kind of ghee: one card on the shop) ----------
-- A product with its jar sizes. Its category is the shop's Type filter.
-- (Before categories became their own thing, a category was the product;
-- the migration below keeps those ids, so old links still work.)
create table if not exists public.product_groups (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null,
  category_id uuid references public.categories(id) on delete set null,
  sort_order  int  not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists product_groups_category_idx on public.product_groups(category_id);

-- ---------- products (one row per jar size) ----------
-- Sizes of the same ghee share a product group; the product page shows them as a size picker.
create table if not exists public.products (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text not null,
  size          text not null default '',        -- on cards, e.g. "500g (Trial Pack)"
  size_label    text not null default '',        -- short, e.g. "500 g"
  category_id   uuid references public.categories(id) on delete set null,
  images        text[] not null default '{}',
  price         int  not null check (price >= 0),
  mrp           int  not null default 0 check (mrp >= 0),
  stock         int  not null default 0 check (stock >= 0),
  low_stock_at  int  not null default 5 check (low_stock_at >= 0),
  short         text not null default '',
  description   text[] not null default '{}',    -- paragraphs
  highlights    text[] not null default '{}',
  ingredients   text not null default '',
  is_featured   boolean not null default false,
  is_active     boolean not null default true,
  sort_order    int  not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists products_category_idx on public.products(category_id);
alter table public.products add column if not exists group_id uuid references public.product_groups(id) on delete cascade;
create index if not exists products_group_idx on public.products(group_id);

-- One-time move: each old category that held sizes becomes a product group with
-- the same id, slug, name, position and visibility, and stays as its category.
-- Does nothing once every size has a group.
insert into public.product_groups (id, slug, name, category_id, sort_order, is_active)
select c.id, c.slug, c.name, c.id, c.sort_order, c.is_active
from public.categories c
where exists (select 1 from public.products p where p.category_id = c.id and p.group_id is null)
on conflict (id) do nothing;
update public.products p set group_id = p.category_id
where p.group_id is null and p.category_id is not null
  and exists (select 1 from public.product_groups g where g.id = p.category_id);

-- ---------- customers ----------
create table if not exists public.customers (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null,
  email                text not null unique check (email = lower(email)),
  phone                text not null default '',
  password_hash        text not null,
  address              jsonb not null default '{}'::jsonb,  -- last used delivery address
  is_blocked           boolean not null default false,
  password_changed_at  timestamptz,
  created_at           timestamptz not null default now(),
  last_login_at        timestamptz
);
-- when the last "forgot password" email went out (one every 2 minutes per account)
alter table public.customers add column if not exists reset_sent_at timestamptz;

-- ---------- coupons ----------
create table if not exists public.coupons (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique check (code = upper(code) and code ~ '^[A-Z0-9_-]{3,30}$'),
  description       text not null default '',
  kind              text not null check (kind in ('percent', 'flat')),
  value             int  not null check (value > 0),
  min_order         int  not null default 0 check (min_order >= 0),
  max_discount      int  check (max_discount is null or max_discount > 0),
  starts_at         timestamptz,
  expires_at        timestamptz,
  usage_limit       int  check (usage_limit is null or usage_limit > 0),
  used_count        int  not null default 0,
  is_active         boolean not null default true,
  show_at_checkout  boolean not null default false,   -- suggested on the checkout page
  created_at        timestamptz not null default now()
);

-- ---------- orders ----------
-- items: [{ "productId", "slug", "name", "size", "image", "qty", "price", "mrp" }]
create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  order_number    text not null unique,
  customer_id     uuid references public.customers(id) on delete set null,
  customer_name   text not null,
  phone           text not null,
  email           text not null default '',
  address         text not null,
  landmark        text not null default '',
  city            text not null,
  state           text not null,
  pincode         text not null,
  notes           text not null default '',
  items           jsonb not null,
  subtotal        int  not null,
  discount        int  not null default 0,
  coupon_code     text,
  delivery_fee    int  not null default 0,
  total           int  not null,
  payment_method  text not null default 'COD' check (payment_method in ('COD', 'Online')),
  payment_status  text not null default 'Pending' check (payment_status in ('Pending', 'Paid', 'Refunded')),
  status          text not null default 'Confirmed'
                  check (status in ('Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  admin_note      text not null default '',
  -- delivery (typed by the admin for now; Shiprocket fills these later)
  courier_name    text,
  awb_code        text,
  tracking_url    text,
  shipped_at      timestamptz,
  delivered_at    timestamptz,
  -- future: Razorpay and Shiprocket
  razorpay_order_id       text,
  razorpay_payment_id     text,
  shiprocket_order_id     text,
  shiprocket_shipment_id  text,
  shipment_status         text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
-- Shiprocket: pickup date of the booking, and when its status was last pulled
alter table public.orders add column if not exists shiprocket_pickup_date text;
alter table public.orders add column if not exists shipment_synced_at timestamptz;
-- emails already sent for this order ('placed', 'Shipped', 'Delivered', 'Cancelled'), so each goes once
alter table public.orders add column if not exists emails_sent text[] not null default '{}';
create index if not exists orders_created_idx on public.orders(created_at desc);
create index if not exists orders_customer_idx on public.orders(customer_id);
create index if not exists orders_status_idx on public.orders(status);
create unique index if not exists orders_razorpay_order_uniq
  on public.orders(razorpay_order_id) where razorpay_order_id is not null;
-- online orders still waiting for payment (expire_unpaid_orders looks these up)
create index if not exists orders_unpaid_online_idx
  on public.orders(created_at) where payment_method = 'Online' and payment_status = 'Pending';

-- placed_orders: the orders that really happened. An online order only
-- counts once Razorpay has confirmed the payment; until then (or if it
-- expires unpaid) it is hidden from the admin panel and the customer's account.
-- (select * is fixed when the view is made: run db:apply again after adding a column.)
create or replace view public.placed_orders with (security_invoker = true) as
  select * from public.orders
  where payment_method = 'COD' or payment_status <> 'Pending';

-- ---------- stock history ----------
create table if not exists public.stock_movements (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products(id) on delete cascade,
  change       int  not null,
  stock_after  int  not null,
  reason       text not null check (reason in ('order', 'cancel', 'reopen', 'restock', 'adjust', 'initial')),
  order_id     uuid references public.orders(id) on delete set null,
  note         text not null default '',
  created_at   timestamptz not null default now()
);
create index if not exists stock_movements_product_idx on public.stock_movements(product_id, created_at desc);
create index if not exists stock_movements_created_idx on public.stock_movements(created_at desc);

-- ---------- reviews ----------
create table if not exists public.reviews (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products(id) on delete cascade,
  customer_id  uuid references public.customers(id) on delete set null,
  name         text not null,
  title        text not null default '',
  body         text not null,
  rating       int  not null check (rating between 1 and 5),
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  is_featured  boolean not null default false,  -- shown in the homepage testimonials
  created_at   timestamptz not null default now()
);
create index if not exists reviews_product_idx on public.reviews(product_id, status);
create unique index if not exists reviews_customer_product_uniq
  on public.reviews(customer_id, product_id) where customer_id is not null;

-- ---------- inquiries (contact form) ----------
create table if not exists public.inquiries (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  phone       text not null default '',
  email       text not null default '',
  topic       text not null default '',
  message     text not null,
  status      text not null default 'unresolved' check (status in ('unresolved', 'resolved')),
  created_at  timestamptz not null default now()
);

-- ---------- settings: one row per key ----------
create table if not exists public.settings (
  key         text primary key,
  value       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
-- store/delivery/content = site settings; the rest = page content (Admin > Pages)
alter table public.settings drop constraint if exists settings_key_check;
alter table public.settings add constraint settings_key_check
  check (key in ('store', 'delivery', 'content', 'home', 'about', 'benefits', 'shop', 'contact', 'policies'));

-- ---------- triggers ----------
drop trigger if exists categories_touch on public.categories;
create trigger categories_touch before update on public.categories
  for each row execute function public.touch_updated_at();
drop trigger if exists product_groups_touch on public.product_groups;
create trigger product_groups_touch before update on public.product_groups
  for each row execute function public.touch_updated_at();
drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();
drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- ---------- RLS: on everywhere, no policies ----------
alter table public.admin_users     enable row level security;
alter table public.categories      enable row level security;
alter table public.product_groups  enable row level security;
alter table public.products        enable row level security;
alter table public.customers       enable row level security;
alter table public.coupons         enable row level security;
alter table public.orders          enable row level security;
alter table public.stock_movements enable row level security;
alter table public.reviews         enable row level security;
alter table public.inquiries       enable row level security;
alter table public.settings        enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
revoke all on all tables in schema public from anon, authenticated;

-- ============================================================
-- coupon_discount: the discount a coupon gives on a subtotal, or an
-- exception starting with "ORDER:" saying why it can't be used.
-- ============================================================
create or replace function public.coupon_discount(p_code text, p_subtotal int)
returns int
language plpgsql
stable
set search_path = public
as $$
declare
  c public.coupons%rowtype;
  d int;
begin
  select * into c from public.coupons where code = upper(trim(p_code));
  if not found or not c.is_active
     or (c.starts_at is not null and c.starts_at > now())
     or (c.expires_at is not null and c.expires_at < now()) then
    raise exception 'ORDER: The coupon % is not valid.', upper(trim(p_code));
  end if;
  if c.usage_limit is not null and c.used_count >= c.usage_limit then
    raise exception 'ORDER: The coupon % has been fully used.', c.code;
  end if;
  if p_subtotal < c.min_order then
    raise exception 'ORDER: Add items worth ₹% more to use %.', c.min_order - p_subtotal, c.code;
  end if;
  if c.kind = 'percent' then
    d := floor(p_subtotal * least(c.value, 100) / 100.0);
  else
    d := c.value;
  end if;
  if c.max_discount is not null then d := least(d, c.max_discount); end if;
  return least(d, p_subtotal);
end $$;

-- ============================================================
-- place_order: checks stock and the coupon, reduces stock and saves the
-- order in one transaction, so two buyers can't both get the last jar.
--
-- p_lines: [{ "productId": uuid, "qty": int }]
-- Prices are read here from the products table, never from the browser.
-- p_payment: 'COD' or 'Online'. An online order holds its stock while the
-- customer pays; expire_unpaid_orders gives it back if they never do.
-- Returns { "id", "orderNumber", "total" } or raises an exception whose
-- message starts with "ORDER:" and is safe to show to the customer.
-- ============================================================
drop function if exists public.place_order(jsonb, jsonb, text, uuid);
create or replace function public.place_order(
  p_customer    jsonb,
  p_lines       jsonb,
  p_coupon      text,
  p_customer_id uuid,
  p_payment     text default 'COD'
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_line      jsonb;
  v_prod      public.products%rowtype;
  v_qty       int;
  v_items     jsonb := '[]'::jsonb;
  v_subtotal  int := 0;
  v_discount  int := 0;
  v_fee       int := 0;
  v_delivery  jsonb;
  v_code      text := nullif(upper(trim(coalesce(p_coupon, ''))), '');
  v_order_no  text;
  v_new_id    uuid := gen_random_uuid();
  v_grand     int;
  v_moves     jsonb := '[]'::jsonb;
  v_move      jsonb;
begin
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'ORDER: Your cart is empty.';
  end if;
  if coalesce(p_payment, '') not in ('COD', 'Online') then
    raise exception 'ORDER: Please choose a payment method.';
  end if;

  -- lock rows in a fixed order so two checkouts can't deadlock
  for v_line in
    select e from jsonb_array_elements(p_lines) e order by e->>'productId'
  loop
    v_qty := (v_line->>'qty')::int;
    if v_qty is null or v_qty < 1 or v_qty > 10 then
      raise exception 'ORDER: Please check the quantities in your cart.';
    end if;

    select * into v_prod from public.products pr
      where pr.id = (v_line->>'productId')::uuid and pr.is_active
        and (pr.group_id is null
             or exists (select 1 from public.product_groups g where g.id = pr.group_id and g.is_active))
        and (pr.category_id is null
             or exists (select 1 from public.categories cat where cat.id = pr.category_id and cat.is_active))
      for update of pr;
    if not found then
      raise exception 'ORDER: A product in your cart is no longer available.';
    end if;
    if v_prod.stock <= 0 then
      raise exception 'ORDER: % % is out of stock.', v_prod.name, v_prod.size_label;
    end if;
    if v_prod.stock < v_qty then
      raise exception 'ORDER: Only % left of % %.', v_prod.stock, v_prod.name, v_prod.size_label;
    end if;

    update public.products set stock = stock - v_qty where id = v_prod.id;
    v_moves := v_moves || jsonb_build_object('p', v_prod.id, 'c', -v_qty, 'a', v_prod.stock - v_qty);

    v_items := v_items || jsonb_build_object(
      'productId', v_prod.id,
      'slug', v_prod.slug,
      'name', v_prod.name,
      'size', v_prod.size_label,
      'image', coalesce(v_prod.images[1], ''),
      'qty', v_qty,
      'price', v_prod.price,
      'mrp', v_prod.mrp
    );
    v_subtotal := v_subtotal + v_prod.price * v_qty;
  end loop;

  if v_code is not null then
    perform 1 from public.coupons where code = v_code for update;
    v_discount := public.coupon_discount(v_code, v_subtotal);
    update public.coupons set used_count = used_count + 1 where code = v_code;
  end if;

  select value into v_delivery from public.settings where key = 'delivery';
  v_fee := coalesce((v_delivery->>'flatFee')::int, 0);
  if coalesce((v_delivery->>'freeAbove')::int, 0) > 0
     and v_subtotal - v_discount >= (v_delivery->>'freeAbove')::int then
    v_fee := 0;
  end if;

  v_grand := v_subtotal - v_discount + v_fee;
  v_order_no := 'FF-' || to_char(now() at time zone 'Asia/Kolkata', 'YYMMDD') || '-'
              || upper(substr(md5(gen_random_uuid()::text), 1, 5));

  insert into public.orders (
    id, order_number, customer_id, customer_name, phone, email, address, landmark, city, state,
    pincode, notes, items, subtotal, discount, coupon_code, delivery_fee, total, payment_method
  ) values (
    v_new_id, v_order_no, p_customer_id,
    p_customer->>'name', p_customer->>'phone', coalesce(p_customer->>'email', ''),
    p_customer->>'address', coalesce(p_customer->>'landmark', ''), p_customer->>'city', p_customer->>'state',
    p_customer->>'pincode', coalesce(p_customer->>'notes', ''),
    v_items, v_subtotal, v_discount, case when v_discount > 0 then v_code end, v_fee, v_grand, p_payment
  );

  for v_move in select * from jsonb_array_elements(v_moves) loop
    insert into public.stock_movements (product_id, change, stock_after, reason, order_id)
    values ((v_move->>'p')::uuid, (v_move->>'c')::int, (v_move->>'a')::int, 'order', v_new_id);
  end loop;

  if p_customer_id is not null then
    update public.customers set address = jsonb_build_object(
      'phone', p_customer->>'phone', 'address', p_customer->>'address',
      'landmark', coalesce(p_customer->>'landmark', ''), 'city', p_customer->>'city',
      'state', p_customer->>'state', 'pincode', p_customer->>'pincode')
    where id = p_customer_id;
  end if;

  return jsonb_build_object('id', v_new_id, 'orderNumber', v_order_no, 'total', v_grand);
end $$;

-- ============================================================
-- adjust_stock: the admin adds or removes stock by hand, with a reason.
-- p_mode 'add' adds p_value, 'set' makes the stock exactly p_value.
-- ============================================================
create or replace function public.adjust_stock(p_product uuid, p_mode text, p_value int, p_note text)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old int;
  v_new int;
begin
  select stock into v_old from public.products where id = p_product for update;
  if not found then raise exception 'ORDER: Product not found.'; end if;
  v_new := case when p_mode = 'set' then p_value else v_old + p_value end;
  if v_new < 0 then raise exception 'ORDER: Stock cannot go below 0 (now %).', v_old; end if;
  if v_new > 1000000 then raise exception 'ORDER: That is too much stock.'; end if;
  if v_new = v_old then return v_new; end if;
  update public.products set stock = v_new where id = p_product;
  insert into public.stock_movements (product_id, change, stock_after, reason, note)
  values (p_product, v_new - v_old,
          v_new, case when v_new > v_old and p_mode = 'add' then 'restock' else 'adjust' end,
          coalesce(p_note, ''));
  return v_new;
end $$;

-- ============================================================
-- renumber_products: the shop's order. Categories in their order, then each
-- category's products by position, then each product's sizes in order.
-- ============================================================
create or replace function public.renumber_products()
returns void
language sql
security definer
set search_path = public
as $$
  with o as (
    select pr.id, row_number() over (
      order by coalesce(c.sort_order, 2147483647), c.name, c.id,
               coalesce(g.sort_order, 2147483647), g.name, g.id,
               pr.sort_order, pr.created_at) as n
    from public.products pr
    left join public.product_groups g on g.id = pr.group_id
    left join public.categories c on c.id = coalesce(g.category_id, pr.category_id)
  )
  update public.products pr set sort_order = o.n
  from o where o.id = pr.id and pr.sort_order is distinct from o.n;
$$;

revoke all on function public.renumber_products() from public, anon, authenticated;
grant execute on function public.renumber_products() to service_role;

-- ============================================================
-- save_product_group: the admin's product editor. One kind of ghee is a
-- product group and its jar sizes are product rows. Saves the shared details
-- (name, description, category...) on the group and every size, each size's own
-- price / photos / stock, and the size order, all in one transaction.
-- Stock comes as a change (+5, -2), not a total, so an order placed while
-- the editor was open is never overwritten. Every change is logged.
-- p: { group: {id?, slug?, sort_order, is_active}, category_id?, name, short,
--      description[], highlights[], ingredients, is_featured, note,
--      variants: [{id?, slug?, size_label, images[], price, mrp, low_stock_at,
--                  is_active, stock_change}] }   (variants in display order)
-- Returns the group id.
-- ============================================================
create or replace function public.save_product_group(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grp    uuid := nullif(p->'group'->>'id', '')::uuid;
  v_cat    uuid := nullif(p->>'category_id', '')::uuid;
  v        jsonb;
  v_i      int := 0;
  v_id     uuid;
  v_old    int;
  v_new    int;
  v_change int;
  v_note   text := coalesce(p->>'note', '');
  v_desc   text[] := array(select jsonb_array_elements_text(coalesce(p->'description', '[]'::jsonb)));
  v_hl     text[] := array(select jsonb_array_elements_text(coalesce(p->'highlights', '[]'::jsonb)));
begin
  if jsonb_array_length(coalesce(p->'variants', '[]'::jsonb)) = 0 then
    raise exception 'ORDER: Add at least one size.';
  end if;
  if v_cat is not null and not exists (select 1 from public.categories where id = v_cat) then
    raise exception 'ORDER: That category was deleted. Please choose another.';
  end if;

  if v_grp is null then
    insert into public.product_groups (slug, name, category_id, sort_order, is_active)
    values (p->'group'->>'slug', p->>'name', v_cat, (p->'group'->>'sort_order')::int, (p->'group'->>'is_active')::boolean)
    returning id into v_grp;
  else
    update public.product_groups
      set name = p->>'name',
          category_id = v_cat,
          sort_order = (p->'group'->>'sort_order')::int,
          is_active = (p->'group'->>'is_active')::boolean
      where id = v_grp;
    if not found then raise exception 'ORDER: This product was deleted. Go back to Products.'; end if;
  end if;

  for v in select e from jsonb_array_elements(p->'variants') e loop
    v_i := v_i + 1;
    v_change := coalesce((v->>'stock_change')::int, 0);
    v_id := nullif(v->>'id', '')::uuid;

    if v_id is null then
      if v_change < 0 then raise exception 'ORDER: Opening stock of % cannot be below 0.', v->>'size_label'; end if;
      insert into public.products (slug, name, size, size_label, group_id, category_id, images, price, mrp, stock, low_stock_at,
                                   short, description, highlights, ingredients, is_featured, is_active, sort_order)
      values (v->>'slug', p->>'name', v->>'size_label', v->>'size_label', v_grp, v_cat,
              array(select jsonb_array_elements_text(v->'images')),
              (v->>'price')::int, (v->>'mrp')::int, v_change, (v->>'low_stock_at')::int,
              p->>'short', v_desc, v_hl, p->>'ingredients', (p->>'is_featured')::boolean, (v->>'is_active')::boolean, v_i)
      returning id into v_id;
      if v_change > 0 then
        insert into public.stock_movements (product_id, change, stock_after, reason, note)
        values (v_id, v_change, v_change, 'initial', coalesce(nullif(v_note, ''), 'Opening stock'));
      end if;
    else
      select stock into v_old from public.products where id = v_id for update;
      if not found then raise exception 'ORDER: A size of this product was deleted. Reload the page.'; end if;
      v_new := v_old + v_change;
      if v_new < 0 then raise exception 'ORDER: Stock of % cannot go below 0 (it is % now).', v->>'size_label', v_old; end if;
      if v_new > 1000000 then raise exception 'ORDER: That is too much stock.'; end if;
      update public.products set
        name = p->>'name',
        size = v->>'size_label',
        size_label = v->>'size_label',
        group_id = v_grp,
        category_id = v_cat,
        images = array(select jsonb_array_elements_text(v->'images')),
        price = (v->>'price')::int,
        mrp = (v->>'mrp')::int,
        stock = v_new,
        low_stock_at = (v->>'low_stock_at')::int,
        short = p->>'short',
        description = v_desc,
        highlights = v_hl,
        ingredients = p->>'ingredients',
        is_featured = (p->>'is_featured')::boolean,
        is_active = (v->>'is_active')::boolean,
        sort_order = v_i
      where id = v_id;
      if v_change <> 0 then
        insert into public.stock_movements (product_id, change, stock_after, reason, note)
        values (v_id, v_change, v_new, case when v_change > 0 then 'restock' else 'adjust' end, v_note);
      end if;
    end if;
  end loop;

  perform public.renumber_products();
  return v_grp;
end $$;

-- ============================================================
-- set_category_order: the admin's Categories page. Puts the categories in the
-- order given (1, 2, 3...): the shop's Type filter and its products follow it.
-- ============================================================
create or replace function public.set_category_order(p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_ids is null or cardinality(p_ids) <> (select count(*) from public.categories)
     or exists (select 1 from unnest(p_ids) x(id) where not exists (select 1 from public.categories c where c.id = x.id)) then
    raise exception 'ORDER: The list of categories changed. Please reload the page and try again.';
  end if;

  update public.categories c set sort_order = x.n
  from unnest(p_ids) with ordinality as x(id, n)
  where c.id = x.id and c.sort_order is distinct from x.n;

  perform public.renumber_products();
end $$;

revoke all on function public.set_category_order(uuid[]) from public, anon, authenticated;
grant execute on function public.set_category_order(uuid[]) to service_role;

-- ============================================================
-- set_order_status: changes the status. Cancelling puts the stock and the
-- coupon use back; reopening a cancelled order takes them out again.
-- ============================================================
create or replace function public.set_order_status(p_order uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  o     public.orders%rowtype;
  item  jsonb;
  dir   int;
  v_new int;
begin
  if p_status not in ('Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled') then
    raise exception 'ORDER: Unknown status.';
  end if;
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'ORDER: Order not found.'; end if;
  if o.status = p_status then return; end if;

  dir := case
    when p_status = 'Cancelled' then 1     -- give stock back
    when o.status = 'Cancelled' then -1    -- reopened: take it out again
    else 0 end;

  if dir <> 0 then
    for item in select e from jsonb_array_elements(o.items) e order by e->>'productId' loop
      select stock into v_new from public.products where id = (item->>'productId')::uuid for update;
      if dir = -1 and coalesce(v_new, 0) < (item->>'qty')::int then
        raise exception 'ORDER: Not enough stock to reopen: % %. Add stock first.', item->>'name', item->>'size';
      end if;
      update public.products
        set stock = greatest(0, stock + dir * (item->>'qty')::int)
        where id = (item->>'productId')::uuid
        returning stock into v_new;
      if found then
        insert into public.stock_movements (product_id, change, stock_after, reason, order_id)
        values ((item->>'productId')::uuid, dir * (item->>'qty')::int, v_new,
                case when dir = 1 then 'cancel' else 'reopen' end, o.id);
      end if;
    end loop;
    if o.coupon_code is not null then
      update public.coupons set used_count = greatest(0, used_count - dir) where code = o.coupon_code;
    end if;
  end if;

  update public.orders set
    status = p_status,
    shipped_at = case when p_status = 'Shipped' and shipped_at is null then now() else shipped_at end,
    delivered_at = case when p_status = 'Delivered' then coalesce(delivered_at, now()) else delivered_at end,
    payment_status = case when p_status = 'Delivered' and payment_method = 'COD' then 'Paid' else payment_status end
  where id = p_order;
end $$;

-- ============================================================
-- mark_order_paid: Razorpay confirmed a payment. Called by both the checkout
-- (after the customer pays) and the webhook, so it applies the payment only
-- once, whichever arrives first. p_amount is in paise.
-- Returns 'paid', 'already_paid', 'not_found' or 'amount_mismatch'.
-- If the order had already expired, it is reopened (stock taken again); if
-- the stock is gone by then, it stays cancelled, marked Paid, with a note
-- for the admin to refund.
-- ============================================================
create or replace function public.mark_order_paid(p_rzp_order text, p_payment text, p_amount int)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  o public.orders%rowtype;
begin
  select * into o from public.orders
    where razorpay_order_id = p_rzp_order and payment_method = 'Online' for update;
  if not found then return 'not_found'; end if;
  if o.payment_status = 'Paid' then return 'already_paid'; end if;
  if o.total * 100 <> p_amount then
    update public.orders set admin_note = trim(both E'\n' from admin_note || E'\n' ||
      format('Razorpay payment %s was for Rs %s, but the order total is Rs %s. Check it in the Razorpay dashboard.',
             p_payment, round(p_amount / 100.0, 2), o.total))
    where id = o.id;
    return 'amount_mismatch';
  end if;

  if o.status = 'Cancelled' then
    begin
      perform public.set_order_status(o.id, 'Confirmed');
    exception when others then
      update public.orders set admin_note = trim(both E'\n' from admin_note || E'\n' ||
        'Paid online after the order had expired, and the stock was no longer there. Refund the customer or add stock and reopen.')
      where id = o.id;
    end;
  end if;

  update public.orders set payment_status = 'Paid', razorpay_payment_id = p_payment where id = o.id;
  return 'paid';
end $$;

-- ============================================================
-- discard_unpaid_order: an online order whose payment was never made is
-- removed completely, as if the checkout never happened: its stock and its
-- coupon use go back, its stock history rows go, and the order row goes.
-- Does nothing once the order is paid. Returns whether it removed it.
-- ============================================================
drop function if exists public.cancel_unpaid_order(uuid);
create or replace function public.discard_unpaid_order(p_order uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  o    public.orders%rowtype;
  item jsonb;
begin
  select * into o from public.orders
    where id = p_order and payment_method = 'Online' and payment_status = 'Pending'
    for update;
  if not found then return false; end if;

  -- an order already cancelled has given its stock and coupon back
  if o.status <> 'Cancelled' then
    for item in select e from jsonb_array_elements(o.items) e order by e->>'productId' loop
      update public.products set stock = stock + (item->>'qty')::int where id = (item->>'productId')::uuid;
    end loop;
    if o.coupon_code is not null then
      update public.coupons set used_count = greatest(0, used_count - 1) where code = o.coupon_code;
    end if;
  end if;

  delete from public.stock_movements where order_id = o.id;
  delete from public.orders where id = o.id;
  return true;
end $$;

-- expire_unpaid_orders: removes online orders left unpaid for 30 minutes.
-- (Checkout closes Razorpay after 15 minutes, so a payment can't still be under way.)
create or replace function public.expire_unpaid_orders()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  n    int := 0;
begin
  for v_id in
    select id from public.orders
    where payment_method = 'Online' and payment_status = 'Pending'
      and created_at < now() - interval '30 minutes'
  loop
    if public.discard_unpaid_order(v_id) then n := n + 1; end if;
  end loop;
  return n;
end $$;

-- ============================================================
-- claim_order_email: true exactly once per order and kind, so an email is
-- sent once even when a webhook arrives twice. release_order_email gives
-- the claim back when sending failed, so a later attempt can send it.
-- ============================================================
create or replace function public.claim_order_email(p_order uuid, p_kind text)
returns boolean
language sql
security definer
set search_path = public
as $$
  with claimed as (
    update public.orders set emails_sent = array_append(emails_sent, p_kind)
    where id = p_order and not (p_kind = any(emails_sent))
    returning 1
  )
  select exists (select 1 from claimed);
$$;

create or replace function public.release_order_email(p_order uuid, p_kind text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.orders set emails_sent = array_remove(emails_sent, p_kind) where id = p_order;
$$;

-- Only the server (service role) may call these.
revoke all on function public.coupon_discount(text, int) from public, anon, authenticated;
revoke all on function public.place_order(jsonb, jsonb, text, uuid, text) from public, anon, authenticated;
revoke all on function public.mark_order_paid(text, text, int) from public, anon, authenticated;
revoke all on function public.discard_unpaid_order(uuid) from public, anon, authenticated;
revoke all on function public.expire_unpaid_orders() from public, anon, authenticated;
revoke all on function public.release_order_email(uuid, text) from public, anon, authenticated;
revoke all on function public.claim_order_email(uuid, text) from public, anon, authenticated;
revoke all on function public.adjust_stock(uuid, text, int, text) from public, anon, authenticated;
revoke all on function public.set_order_status(uuid, text) from public, anon, authenticated;
revoke all on function public.save_product_group(jsonb) from public, anon, authenticated;
grant execute on function public.coupon_discount(text, int) to service_role;
grant execute on function public.place_order(jsonb, jsonb, text, uuid, text) to service_role;
grant execute on function public.mark_order_paid(text, text, int) to service_role;
grant execute on function public.discard_unpaid_order(uuid) to service_role;
grant execute on function public.expire_unpaid_orders() to service_role;
grant execute on function public.release_order_email(uuid, text) to service_role;
grant execute on function public.claim_order_email(uuid, text) to service_role;
grant execute on function public.adjust_stock(uuid, text, int, text) to service_role;
grant execute on function public.set_order_status(uuid, text) to service_role;
grant execute on function public.save_product_group(jsonb) to service_role;
