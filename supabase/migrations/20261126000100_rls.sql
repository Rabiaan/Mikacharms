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

create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin(auth.uid()));

create policy "profiles_update_own_or_admin" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin(auth.uid()))
  with check (id = auth.uid() or public.is_admin(auth.uid()));

create policy "profiles_admin_insert" on public.profiles
  for insert to authenticated
  with check (id = auth.uid() or public.is_admin(auth.uid()));

create policy "categories_public_read" on public.categories
  for select to anon, authenticated
  using (is_active);

create policy "categories_admin_all" on public.categories
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "products_public_read" on public.products
  for select to anon, authenticated
  using (is_active);

create policy "products_admin_all" on public.products
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "variants_public_read" on public.product_variants
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.is_active
    )
  );

create policy "variants_admin_all" on public.product_variants
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "carts_own" on public.carts
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin(auth.uid()))
  with check (user_id = auth.uid() or public.is_admin(auth.uid()));

create policy "cart_items_own" on public.cart_items
  for all to authenticated
  using (
    public.is_admin(auth.uid())
    or exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
  )
  with check (
    public.is_admin(auth.uid())
    or exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
  );

create policy "orders_own_select" on public.orders
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin(auth.uid()));

create policy "orders_admin_all" on public.orders
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "order_items_own_select" on public.order_items
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin(auth.uid()))
    )
  );

create policy "order_items_admin_all" on public.order_items
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "coupons_admin_all" on public.coupons
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "coupon_redemptions_admin_all" on public.coupon_redemptions
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "shipping_zones_public_read" on public.shipping_zones
  for select to anon, authenticated
  using (is_active);

create policy "shipping_zones_admin_all" on public.shipping_zones
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "shipping_rates_public_read" on public.shipping_rates
  for select to anon, authenticated
  using (
    is_active
    and exists (select 1 from public.shipping_zones z where z.id = zone_id and z.is_active)
  );

create policy "shipping_rates_admin_all" on public.shipping_rates
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "store_settings_public_read" on public.store_settings
  for select to anon, authenticated
  using (id);

create policy "store_settings_admin_all" on public.store_settings
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

create policy "order_events_own_select" on public.order_events
  for select to authenticated
  using (
    public.is_admin(auth.uid())
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

create policy "order_events_admin_all" on public.order_events
  for all to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));
