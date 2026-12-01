create extension if not exists pgcrypto;

create type public.user_role as enum ('admin', 'customer');
create type public.order_status as enum ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded');
create type public.payment_method as enum ('cod');
create type public.coupon_type as enum ('percent', 'fixed');

create table public.profiles (
  id uuid primary key references neon_auth.user (id) on delete cascade,
  full_name text not null default '',
  phone text,
  role public.user_role not null default 'customer',
  default_address jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  image text,
  parent_id uuid references public.categories (id) on delete set null,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_parent_not_self check (parent_id is null or parent_id <> id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  price numeric(12, 2) not null check (price >= 0),
  compare_at_price numeric(12, 2) check (compare_at_price is null or compare_at_price >= 0),
  sku text not null unique,
  stock integer not null default 0 check (stock >= 0),
  category_id uuid references public.categories (id) on delete set null,
  images text[] not null default '{}',
  is_active boolean not null default false,
  is_featured boolean not null default false,
  meta_title text,
  meta_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  option_name text not null,
  option_value text not null,
  price_override numeric(12, 2) check (price_override is null or price_override >= 0),
  stock integer not null default 0 check (stock >= 0),
  sku text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_variants_unique_option unique (product_id, option_name, option_value)
);

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles (id) on delete cascade,
  session_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint carts_exactly_one_owner check ((user_id is not null) <> (session_id is not null))
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  quantity integer not null check (quantity between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index cart_items_unique_product_variant
  on public.cart_items (cart_id, product_id, coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid));

create sequence if not exists public.order_number_seq;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references public.profiles (id) on delete set null,
  email text not null,
  phone text,
  shipping_address jsonb not null,
  shipping_method text,
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  shipping_fee numeric(12, 2) not null default 0 check (shipping_fee >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  total numeric(12, 2) not null check (total >= 0),
  payment_method public.payment_method not null default 'cod',
  payment_status public.payment_status not null default 'pending',
  order_status public.order_status not null default 'pending',
  coupon_code text,
  notes text,
  lookup_token_hash text,
  lookup_token_expires_at timestamptz,
  idempotency_key uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_email_format check (email = lower(trim(email)) and length(email) between 5 and 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint orders_phone_length check (phone is null or length(phone) between 5 and 32),
  constraint orders_shipping_method_length check (shipping_method is null or length(shipping_method) <= 120),
  constraint orders_notes_length check (notes is null or length(notes) <= 1000)
);

create unique index orders_lookup_token_hash_key
  on public.orders (lookup_token_hash) where lookup_token_hash is not null;
create unique index orders_idempotency_key_key
  on public.orders (idempotency_key) where idempotency_key is not null;

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  name text not null,
  sku text,
  price numeric(12, 2) not null check (price >= 0),
  quantity integer not null check (quantity > 0),
  image text,
  options jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type public.coupon_type not null,
  value numeric(12, 2) not null check (value > 0),
  min_order numeric(12, 2) not null default 0 check (min_order >= 0),
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coupons_percent_limit check (type <> 'percent' or value <= 100)
);

create table public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons (id) on delete cascade,
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint coupon_redemptions_unique unique (coupon_id, order_id)
);

create table public.shipping_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  regions text[] not null default '{}',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shipping_rates (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.shipping_zones (id) on delete cascade,
  name text not null,
  flat_fee numeric(12, 2) not null default 0 check (flat_fee >= 0),
  free_shipping_threshold numeric(12, 2) check (free_shipping_threshold is null or free_shipping_threshold >= 0),
  estimated_days text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.store_settings (
  id boolean primary key default true check (id),
  store_name text not null default 'MIKUCHARMS',
  logo_url text,
  contact_email text,
  contact_phone text,
  address jsonb,
  currency text not null default 'PKR',
  tax_rate numeric(5, 2) not null default 0 check (tax_rate >= 0),
  cod_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  order_status public.order_status,
  payment_status public.payment_status,
  note text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index products_active_featured_idx on public.products (is_active, is_featured, created_at desc);
create index products_category_idx on public.products (category_id);
create index variants_product_idx on public.product_variants (product_id);
create index cart_items_cart_idx on public.cart_items (cart_id);
create index orders_user_created_idx on public.orders (user_id, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
create index order_items_order_idx on public.order_items (order_id);
create index coupons_active_code_idx on public.coupons (code, is_active);
create index shipping_rates_zone_idx on public.shipping_rates (zone_id);
create index order_events_order_idx on public.order_events (order_id, created_at);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger categories_updated_at before update on public.categories for each row execute function public.set_updated_at();
create trigger products_updated_at before update on public.products for each row execute function public.set_updated_at();
create trigger variants_updated_at before update on public.product_variants for each row execute function public.set_updated_at();
create trigger carts_updated_at before update on public.carts for each row execute function public.set_updated_at();
create trigger cart_items_updated_at before update on public.cart_items for each row execute function public.set_updated_at();
create trigger orders_updated_at before update on public.orders for each row execute function public.set_updated_at();
create trigger coupons_updated_at before update on public.coupons for each row execute function public.set_updated_at();
create trigger zones_updated_at before update on public.shipping_zones for each row execute function public.set_updated_at();
create trigger rates_updated_at before update on public.shipping_rates for each row execute function public.set_updated_at();
create trigger settings_updated_at before update on public.store_settings for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.coupons enable row level security;
alter table public.coupon_redemptions enable row level security;
alter table public.shipping_zones enable row level security;
alter table public.shipping_rates enable row level security;
alter table public.store_settings enable row level security;
alter table public.order_events enable row level security;

create policy profiles_owner_select on public.profiles for select using (id = nullif(current_setting('app.user_id', true), '')::uuid);
create policy profiles_owner_insert on public.profiles for insert with check (id = nullif(current_setting('app.user_id', true), '')::uuid);
create policy profiles_owner_update on public.profiles for update using (id = nullif(current_setting('app.user_id', true), '')::uuid);

create policy catalog_select on public.categories for select using (true);
create policy catalog_select on public.products for select using (true);
create policy catalog_select on public.product_variants for select using (true);
create policy catalog_select on public.shipping_zones for select using (true);
create policy catalog_select on public.shipping_rates for select using (true);
create policy catalog_select on public.store_settings for select using (true);

create policy carts_owner_select on public.carts for select using (user_id = nullif(current_setting('app.user_id', true), '')::uuid);
create policy carts_owner_insert on public.carts for insert with check (user_id = nullif(current_setting('app.user_id', true), '')::uuid);
create policy carts_owner_update on public.carts for update using (user_id = nullif(current_setting('app.user_id', true), '')::uuid);
create policy carts_owner_delete on public.carts for delete using (user_id = nullif(current_setting('app.user_id', true), '')::uuid);

create policy cart_items_owner_select on public.cart_items for select using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = nullif(current_setting('app.user_id', true), '')::uuid));
create policy cart_items_owner_insert on public.cart_items for insert with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = nullif(current_setting('app.user_id', true), '')::uuid));
create policy cart_items_owner_update on public.cart_items for update using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = nullif(current_setting('app.user_id', true), '')::uuid));
create policy cart_items_owner_delete on public.cart_items for delete using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = nullif(current_setting('app.user_id', true), '')::uuid));

create policy orders_owner_select on public.orders for select using (user_id = nullif(current_setting('app.user_id', true), '')::uuid);
create policy order_items_owner_select on public.order_items for select using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = nullif(current_setting('app.user_id', true), '')::uuid));
create policy coupon_redemptions_owner_select on public.coupon_redemptions for select using (user_id = nullif(current_setting('app.user_id', true), '')::uuid);
create policy order_events_admin_select on public.order_events for select using (exists (select 1 from public.profiles p where p.id = nullif(current_setting('app.user_id', true), '')::uuid and p.role = 'admin'));
