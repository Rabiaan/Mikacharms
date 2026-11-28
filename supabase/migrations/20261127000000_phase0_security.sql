do $$
begin
  if exists (select 1 from public.orders where payment_method::text = 'stripe') then
    raise exception 'Cannot remove Stripe while stripe orders exist' using errcode = '23514';
  end if;
end $$;

do $$
declare
  policy_record record;
begin
  for policy_record in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'profiles', 'categories', 'products', 'product_variants', 'carts', 'cart_items',
        'orders', 'order_items', 'coupons', 'coupon_redemptions', 'shipping_zones',
        'shipping_rates', 'store_settings', 'order_events'
      )
  loop
    execute format('drop policy if exists %I on %I.%I', policy_record.policyname, policy_record.schemaname, policy_record.tablename);
  end loop;
end $$;

drop function if exists public.place_order(text, jsonb, uuid, text, text, text, public.payment_method, text, text);
drop function if exists public.get_order_by_number(text, text);
drop function if exists public.restore_stock(uuid, public.order_status);
drop function if exists public.validate_coupon(text, numeric);
drop function if exists public.merge_guest_cart(text);
drop trigger if exists profiles_role_guard on public.profiles;
drop function if exists public.prevent_profile_role_change();
drop function if exists public.is_admin(uuid);
drop function if exists public.generate_order_number();
drop function if exists public.generate_order_lookup_token();

create type public.payment_method_v2 as enum ('cod');
alter table public.orders alter column payment_method drop default;
alter table public.orders alter column payment_method type public.payment_method_v2 using payment_method::text::public.payment_method_v2;
drop type public.payment_method;
alter type public.payment_method_v2 rename to payment_method;
alter table public.orders alter column payment_method set default 'cod';

alter table public.store_settings drop column if exists stripe_enabled;
alter table public.store_settings alter column store_name set default 'MIKUCHARMS';
update public.store_settings set store_name = 'MIKUCHARMS' where store_name = 'MIKU';

alter table public.orders add column if not exists lookup_token_hash text;
alter table public.orders add column if not exists lookup_token_expires_at timestamptz;
alter table public.orders add column if not exists idempotency_key uuid;

update public.orders
set
  lookup_token_hash = encode(extensions.digest(encode(extensions.gen_random_bytes(32), 'hex'), 'sha256'), 'hex'),
  lookup_token_expires_at = now() + interval '30 days'
where lookup_token_hash is null;

create unique index if not exists orders_lookup_token_hash_key
  on public.orders (lookup_token_hash) where lookup_token_hash is not null;
create unique index if not exists orders_idempotency_key_key
  on public.orders (idempotency_key) where idempotency_key is not null;

create or replace function public.is_valid_shipping_address(value jsonb)
returns boolean
language sql
immutable
set search_path = public
as $$
  select
    jsonb_typeof(value) = 'object'
    and value ?& array['line1', 'city', 'postal_code', 'country']
    and jsonb_typeof(value -> 'line1') = 'string'
    and length(value ->> 'line1') between 1 and 200
    and (value -> 'line2' is null or jsonb_typeof(value -> 'line2') = 'string')
    and length(coalesce(value ->> 'line2', '')) <= 100
    and jsonb_typeof(value -> 'city') = 'string'
    and length(value ->> 'city') between 1 and 100
    and (value -> 'region' is null or jsonb_typeof(value -> 'region') = 'string')
    and length(coalesce(value ->> 'region', '')) <= 100
    and jsonb_typeof(value -> 'postal_code') = 'string'
    and length(value ->> 'postal_code') between 1 and 32
    and jsonb_typeof(value -> 'country') = 'string'
    and value ->> 'country' ~ '^[A-Za-z]{2}$';
$$;

alter table public.cart_items
  add constraint cart_items_quantity_max check (quantity between 1 and 100);

alter table public.orders
  add constraint orders_email_format
  check (email = lower(trim(email)) and length(email) between 5 and 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  add constraint orders_phone_length check (phone is null or length(phone) between 5 and 32),
  add constraint orders_shipping_method_length check (shipping_method is null or length(shipping_method) <= 120),
  add constraint orders_notes_length check (notes is null or length(notes) <= 1000),
  add constraint orders_shipping_address_shape check (public.is_valid_shipping_address(shipping_address));

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(new.role, 'customer') <> 'customer' and coalesce(auth.role(), '') <> 'service_role' then
      raise exception 'Only administrators can assign a profile role' using errcode = '42501';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.role is distinct from old.role and coalesce(auth.role(), '') <> 'service_role' then
      raise exception 'Only administrators can change a profile role' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create trigger profiles_role_guard
  before insert or update of role on public.profiles
  for each row execute function public.prevent_profile_role_change();

create or replace function public.generate_order_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sequence bigint;
begin
  v_sequence := nextval('public.order_number_seq');
  return 'MK-' || to_char(now() at time zone 'UTC', 'YYYYMMDD') || '-' || lpad(v_sequence::text, 6, '0');
end;
$$;

create or replace function public.generate_order_lookup_token()
returns text
language sql
security definer
set search_path = public
as $$
  select encode(extensions.gen_random_bytes(32), 'hex');
$$;

create or replace function public.place_order(
  p_idempotency_key uuid,
  p_email text,
  p_shipping_address jsonb,
  p_user_id uuid default null,
  p_session_id_hash text default null,
  p_phone text default null,
  p_shipping_method text default null,
  p_payment_method public.payment_method default 'cod',
  p_coupon_code text default null,
  p_notes text default null
)
returns table (
  order_id uuid,
  order_number text,
  total numeric,
  lookup_token text,
  lookup_token_expires_at timestamptz,
  duplicate boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cart_id uuid;
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(12, 2) := 0;
  v_shipping_fee numeric(12, 2) := 0;
  v_free_threshold numeric(12, 2);
  v_discount numeric(12, 2) := 0;
  v_total numeric(12, 2);
  v_item record;
  v_variant_stock integer;
  v_coupon record;
  v_cod_enabled boolean;
  v_has_coupon boolean := false;
  v_coupon_redemption_id uuid;
  v_country text;
  v_lookup_token text;
  v_lookup_token_hash text;
  v_lookup_token_expires_at timestamptz;
  v_duplicate boolean := false;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Server-only checkout required' using errcode = '42501';
  end if;

  if p_idempotency_key is null then
    raise exception 'An idempotency key is required' using errcode = '22023';
  end if;

  if (p_user_id is null) = (p_session_id_hash is null) then
    raise exception 'Exactly one cart owner is required' using errcode = '22023';
  end if;

  if p_session_id_hash is not null and p_session_id_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid cart session' using errcode = '22023';
  end if;

  if p_email is null
     or p_email <> lower(trim(p_email))
     or length(p_email) not between 5 and 254
     or p_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'A valid email is required' using errcode = '22023';
  end if;

  if p_phone is not null and (length(trim(p_phone)) not between 5 and 32) then
    raise exception 'Invalid phone number' using errcode = '22023';
  end if;

  if p_notes is not null and length(p_notes) > 1000 then
    raise exception 'Notes are too long' using errcode = '22023';
  end if;

  if p_shipping_method is not null and length(p_shipping_method) > 120 then
    raise exception 'Shipping method is too long' using errcode = '22023';
  end if;

  if not public.is_valid_shipping_address(p_shipping_address) then
    raise exception 'Invalid shipping address' using errcode = '22023';
  end if;

  if p_payment_method <> 'cod' then
    raise exception 'Unsupported payment method' using errcode = '22023';
  end if;

  select o.id, o.order_number, o.total, null::text, null::timestamptz, true
  into v_order_id, v_order_number, v_total, v_lookup_token, v_lookup_token_expires_at, v_duplicate
  from public.orders o
  where o.idempotency_key = p_idempotency_key;

  if found then
    return query select v_order_id, v_order_number, v_total, v_lookup_token, v_lookup_token_expires_at, v_duplicate;
    return;
  end if;

  select cod_enabled into v_cod_enabled from public.store_settings where id = true;
  if not found or not v_cod_enabled then
    raise exception 'Cash on Delivery is unavailable' using errcode = '23514';
  end if;

  if p_user_id is not null then
    select id into v_cart_id from public.carts where user_id = p_user_id for update;
  else
    select id into v_cart_id from public.carts where session_id = p_session_id_hash for update;
  end if;

  if v_cart_id is null then
    raise exception 'Cart not found' using errcode = '22023';
  end if;

  for v_item in
    select
      ci.id as cart_item_id,
      ci.product_id,
      ci.variant_id,
      ci.quantity,
      p.name,
      p.sku,
      p.images[1] as image,
      p.is_active,
      p.stock as product_stock,
      coalesce(pv.price_override, p.price) as unit_price,
      pv.id as resolved_variant_id
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    left join public.product_variants pv on pv.id = ci.variant_id and pv.product_id = ci.product_id
    where ci.cart_id = v_cart_id
    order by ci.created_at
    for update of ci, p
  loop
    if v_item.quantity not between 1 and 100 then
      raise exception 'Invalid item quantity' using errcode = '23514';
    end if;

    if not v_item.is_active then
      raise exception '% is no longer available', v_item.name using errcode = '23514';
    end if;

    if v_item.quantity > v_item.product_stock then
      raise exception 'Insufficient stock for %', v_item.name using errcode = '23514';
    end if;

    if v_item.variant_id is not null and v_item.resolved_variant_id is null then
      raise exception 'Invalid product variant' using errcode = '23514';
    end if;

    if v_item.variant_id is not null then
      select stock into v_variant_stock
      from public.product_variants
      where id = v_item.variant_id
      for update;

      if v_variant_stock is null or v_item.quantity > v_variant_stock then
        raise exception 'Insufficient stock for %', v_item.name using errcode = '23514';
      end if;
    end if;

    v_subtotal := v_subtotal + round(v_item.unit_price * v_item.quantity, 2);
  end loop;

  if v_subtotal <= 0 then
    raise exception 'Cart is empty' using errcode = '22023';
  end if;

  v_country := lower(coalesce(p_shipping_address ->> 'country', ''));

  select sr.flat_fee, sr.free_shipping_threshold
  into v_shipping_fee, v_free_threshold
  from public.shipping_rates sr
  join public.shipping_zones sz on sz.id = sr.zone_id
  where sz.is_active
    and sr.is_active
    and exists (
      select 1 from unnest(sz.regions) as region(value)
      where lower(region.value) = v_country
    )
  order by sr.free_shipping_threshold desc nulls last, sr.flat_fee asc
  limit 1;

  if not found then
    v_shipping_fee := 0;
    v_free_threshold := null;
  end if;

  if v_free_threshold is not null and v_subtotal >= v_free_threshold then
    v_shipping_fee := 0;
  end if;

  if p_coupon_code is not null and length(trim(p_coupon_code)) > 0 then
    if upper(trim(p_coupon_code)) !~ '^[A-Z0-9_-]{3,40}$' then
      raise exception 'Invalid coupon code' using errcode = '22023';
    end if;

    select * into v_coupon
    from public.coupons
    where code = upper(trim(p_coupon_code))
    for update;

    if not found then
      raise exception 'Invalid coupon code' using errcode = '22023';
    end if;

    if not v_coupon.is_active
       or (v_coupon.expires_at is not null and v_coupon.expires_at < now()) then
      raise exception 'Coupon is inactive or expired' using errcode = '22023';
    end if;

    if v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
      raise exception 'Coupon usage limit reached' using errcode = '22023';
    end if;

    if v_subtotal < v_coupon.min_order then
      raise exception 'Coupon requires a higher order total' using errcode = '22023';
    end if;

    if v_coupon.type = 'percent' then
      v_discount := round(v_subtotal * v_coupon.value / 100, 2);
    else
      v_discount := least(v_coupon.value, v_subtotal);
    end if;

    v_discount := round(v_discount, 2);
    v_has_coupon := true;
  end if;

  v_total := round(greatest(v_subtotal + v_shipping_fee - v_discount, 0), 2);
  v_order_number := public.generate_order_number();
  v_lookup_token := public.generate_order_lookup_token();
  v_lookup_token_hash := encode(extensions.digest(v_lookup_token, 'sha256'), 'hex');
  v_lookup_token_expires_at := now() + interval '30 days';

  insert into public.orders (
    order_number,
    user_id,
    email,
    phone,
    shipping_address,
    shipping_method,
    subtotal,
    shipping_fee,
    discount,
    total,
    payment_method,
    coupon_code,
    notes,
    lookup_token_hash,
    lookup_token_expires_at,
    idempotency_key
  )
  values (
    v_order_number,
    p_user_id,
    p_email,
    nullif(trim(coalesce(p_phone, '')), ''),
    p_shipping_address,
    p_shipping_method,
    v_subtotal,
    v_shipping_fee,
    v_discount,
    v_total,
    p_payment_method,
    case when v_has_coupon then v_coupon.code else null end,
    nullif(trim(coalesce(p_notes, '')), ''),
    v_lookup_token_hash,
    v_lookup_token_expires_at,
    p_idempotency_key
  )
  returning id into v_order_id;

  for v_item in
    select
      ci.product_id,
      ci.variant_id,
      ci.quantity,
      p.name,
      p.sku,
      p.images[1] as image,
      coalesce(pv.price_override, p.price) as unit_price,
      case
        when pv.id is null then '{}'::jsonb
        else jsonb_build_object(pv.option_name, pv.option_value)
      end as options
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    left join public.product_variants pv on pv.id = ci.variant_id and pv.product_id = ci.product_id
    where ci.cart_id = v_cart_id
    order by ci.created_at
  loop
    insert into public.order_items (
      order_id,
      product_id,
      variant_id,
      name,
      sku,
      price,
      quantity,
      image,
      options
    )
    values (
      v_order_id,
      v_item.product_id,
      v_item.variant_id,
      v_item.name,
      v_item.sku,
      v_item.unit_price,
      v_item.quantity,
      v_item.image,
      v_item.options
    );

    if v_item.variant_id is not null then
      update public.product_variants
      set stock = stock - v_item.quantity
      where id = v_item.variant_id and stock >= v_item.quantity;

      if not found then
        raise exception 'Insufficient stock for %', v_item.name using errcode = '23514';
      end if;
    end if;

    update public.products
    set stock = stock - v_item.quantity
    where id = v_item.product_id and stock >= v_item.quantity;

    if not found then
      raise exception 'Insufficient stock for %', v_item.name using errcode = '23514';
    end if;
  end loop;

  if v_has_coupon then
    insert into public.coupon_redemptions (coupon_id, order_id, user_id)
    values (v_coupon.id, v_order_id, p_user_id)
    returning id into v_coupon_redemption_id;

    update public.coupons
    set used_count = used_count + 1
    where id = v_coupon.id;
  end if;

  delete from public.cart_items where cart_id = v_cart_id;

  insert into public.order_events (order_id, order_status, payment_status, note)
  values (v_order_id, 'pending'::public.order_status, 'pending'::public.payment_status, 'Order placed');

  return query select v_order_id, v_order_number, v_total, v_lookup_token, v_lookup_token_expires_at, v_duplicate;
end;
$$;

create or replace function public.validate_coupon(p_code text, p_subtotal numeric)
returns table (valid boolean, discount numeric, message text)
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_coupon public.coupons%rowtype;
  v_discount numeric(12, 2) := 0;
  v_valid boolean := false;
  v_message text := 'Invalid coupon code';
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Server-only coupon validation required' using errcode = '42501';
  end if;

  if p_code is null or upper(trim(p_code)) !~ '^[A-Z0-9_-]{3,40}$' or p_subtotal is null or p_subtotal <= 0 then
    return query select false, 0::numeric, 'Enter a coupon code';
    return;
  end if;

  select * into v_coupon from public.coupons where code = upper(trim(p_code));

  if not found then
    return query select false, 0::numeric, 'Invalid coupon code';
    return;
  end if;

  if not v_coupon.is_active or (v_coupon.expires_at is not null and v_coupon.expires_at < now()) then
    v_message := 'Coupon is inactive or expired';
  elsif v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
    v_message := 'Coupon usage limit reached';
  elsif p_subtotal < v_coupon.min_order then
    v_message := 'Coupon requires a higher order total';
  else
    if v_coupon.type = 'percent' then
      v_discount := round(p_subtotal * v_coupon.value / 100, 2);
    else
      v_discount := least(v_coupon.value, p_subtotal);
    end if;
    v_valid := true;
    v_message := 'Coupon applied';
  end if;

  return query select v_valid, v_discount, v_message;
end;
$$;

create or replace function public.merge_guest_cart(p_user_id uuid, p_session_id_hash text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_guest_cart_id uuid;
  v_user_cart_id uuid;
  v_item record;
  v_existing_item_id uuid;
  v_existing_quantity integer;
  v_new_quantity integer;
  v_available_stock integer;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Server-only cart merge required' using errcode = '42501';
  end if;

  if p_user_id is null or p_session_id_hash is null or p_session_id_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid cart merge request' using errcode = '22023';
  end if;

  select id into v_guest_cart_id from public.carts where session_id = p_session_id_hash for update;
  if v_guest_cart_id is null then
    return;
  end if;

  select id into v_user_cart_id from public.carts where user_id = p_user_id for update;
  if v_user_cart_id is null then
    insert into public.carts (user_id) values (p_user_id) returning id into v_user_cart_id;
  end if;

  for v_item in
    select ci.product_id, ci.variant_id, ci.quantity
    from public.cart_items ci
    where ci.cart_id = v_guest_cart_id
    order by ci.created_at
  loop
    if v_item.quantity not between 1 and 100 then
      raise exception 'Invalid item quantity' using errcode = '23514';
    end if;

    select id, quantity into v_existing_item_id, v_existing_quantity
    from public.cart_items
    where cart_id = v_user_cart_id
      and product_id = v_item.product_id
      and variant_id is not distinct from v_item.variant_id;

    v_new_quantity := coalesce(v_existing_quantity, 0) + v_item.quantity;
    if v_new_quantity not between 1 and 100 then
      raise exception 'Merged quantity exceeds limit' using errcode = '23514';
    end if;

    select stock into v_available_stock
    from public.products
    where id = v_item.product_id
    for update;

    if v_available_stock is null or v_new_quantity > v_available_stock then
      raise exception 'Insufficient stock after cart merge' using errcode = '23514';
    end if;

    if v_item.variant_id is not null then
      select stock into v_available_stock
      from public.product_variants
      where id = v_item.variant_id and product_id = v_item.product_id
      for update;

      if v_available_stock is null or v_new_quantity > v_available_stock then
        raise exception 'Insufficient variant stock after cart merge' using errcode = '23514';
      end if;
    end if;

    if v_existing_item_id is not null then
      update public.cart_items set quantity = v_new_quantity where id = v_existing_item_id;
    else
      insert into public.cart_items (cart_id, product_id, variant_id, quantity)
      values (v_user_cart_id, v_item.product_id, v_item.variant_id, v_new_quantity);
    end if;
  end loop;

  delete from public.carts where id = v_guest_cart_id;
end;
$$;

create or replace function public.restore_stock(
  p_order_id uuid,
  p_status public.order_status default 'cancelled'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item public.order_items%rowtype;
  v_payment_status public.payment_status;
  v_coupon_id uuid;
begin
  if p_status not in ('cancelled', 'refunded') then
    raise exception 'Status must be cancelled or refunded' using errcode = '22023';
  end if;

  if coalesce(auth.role(), '') <> 'service_role' and not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found' using errcode = '22023';
  end if;

  if v_order.order_status in ('cancelled', 'refunded') then
    return;
  end if;

  for v_item in select * from public.order_items where order_id = p_order_id loop
    if v_item.product_id is not null then
      update public.products set stock = stock + v_item.quantity where id = v_item.product_id;
    end if;

    if v_item.variant_id is not null then
      update public.product_variants set stock = stock + v_item.quantity where id = v_item.variant_id;
    end if;
  end loop;

  select coupon_id into v_coupon_id
  from public.coupon_redemptions
  where order_id = p_order_id
  limit 1;

  if v_coupon_id is not null then
    update public.coupons set used_count = greatest(used_count - 1, 0) where id = v_coupon_id;
  end if;

  v_payment_status := case
    when v_order.payment_status = 'paid' then 'refunded'::public.payment_status
    else v_order.payment_status
  end;

  update public.orders
  set
    order_status = p_status,
    payment_status = v_payment_status,
    updated_at = now()
  where id = p_order_id;

  insert into public.order_events (order_id, order_status, payment_status, note, created_by)
  values (p_order_id, p_status, v_payment_status, 'Stock restored', auth.uid());
end;
$$;

create or replace function public.get_order_by_number(p_order_number text)
returns table (
  order_number text,
  subtotal numeric,
  shipping_fee numeric,
  discount numeric,
  total numeric,
  payment_method public.payment_method,
  payment_status public.payment_status,
  order_status public.order_status,
  created_at timestamptz,
  items jsonb
)
language plpgsql
security definer
stable
set search_path = public
as $$
begin
  if p_order_number is null or upper(trim(p_order_number)) !~ '^MK-[0-9]{8}-[0-9]{6}$' or auth.uid() is null then
    return;
  end if;

  return query
  select
    o.order_number,
    o.subtotal,
    o.shipping_fee,
    o.discount,
    o.total,
    o.payment_method,
    o.payment_status,
    o.order_status,
    o.created_at,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'name', oi.name,
            'sku', oi.sku,
            'price', oi.price,
            'quantity', oi.quantity,
            'image', oi.image,
            'options', oi.options
          ) order by oi.created_at
        )
        from public.order_items oi
        where oi.order_id = o.id
      ),
      '[]'::jsonb
    ) as items
  from public.orders o
  where upper(o.order_number) = upper(trim(p_order_number))
    and (o.user_id = auth.uid() or public.is_admin());
end;
$$;

create or replace function public.get_order_by_lookup_token(p_order_number text, p_lookup_token text)
returns table (
  order_number text,
  subtotal numeric,
  shipping_fee numeric,
  discount numeric,
  total numeric,
  payment_method public.payment_method,
  payment_status public.payment_status,
  order_status public.order_status,
  created_at timestamptz,
  items jsonb
)
language plpgsql
security definer
stable
set search_path = public
as $$
begin
  if p_order_number is null or upper(trim(p_order_number)) !~ '^MK-[0-9]{8}-[0-9]{6}$'
     or p_lookup_token is null or trim(p_lookup_token) !~ '^[0-9a-f]{64}$' then
    return;
  end if;

  return query
  select
    o.order_number,
    o.subtotal,
    o.shipping_fee,
    o.discount,
    o.total,
    o.payment_method,
    o.payment_status,
    o.order_status,
    o.created_at,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'name', oi.name,
            'sku', oi.sku,
            'price', oi.price,
            'quantity', oi.quantity,
            'image', oi.image,
            'options', oi.options
          ) order by oi.created_at
        )
        from public.order_items oi
        where oi.order_id = o.id
      ),
      '[]'::jsonb
    ) as items
  from public.orders o
  where upper(o.order_number) = upper(trim(p_order_number))
    and o.lookup_token_hash = encode(extensions.digest(trim(p_lookup_token), 'sha256'), 'hex')
    and o.lookup_token_expires_at > now();
end;
$$;

create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy "profiles_update_own_or_admin" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

create policy "categories_public_read" on public.categories
  for select to anon, authenticated
  using (is_active);

create policy "categories_admin_all" on public.categories
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "products_public_read" on public.products
  for select to anon, authenticated
  using (is_active);

create policy "products_admin_all" on public.products
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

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
  using (public.is_admin())
  with check (public.is_admin());

create policy "carts_own" on public.carts
  for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy "cart_items_own" on public.cart_items
  for all to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
  )
  with check (
    public.is_admin()
    or exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
  );

create policy "orders_own_select" on public.orders
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "orders_admin_all" on public.orders
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "order_items_own_select" on public.order_items
  for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
    )
  );

create policy "order_items_admin_all" on public.order_items
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "coupons_admin_all" on public.coupons
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "coupon_redemptions_admin_all" on public.coupon_redemptions
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "shipping_zones_public_read" on public.shipping_zones
  for select to anon, authenticated
  using (is_active);

create policy "shipping_zones_admin_all" on public.shipping_zones
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "shipping_rates_public_read" on public.shipping_rates
  for select to anon, authenticated
  using (
    is_active
    and exists (select 1 from public.shipping_zones z where z.id = zone_id and z.is_active)
  );

create policy "shipping_rates_admin_all" on public.shipping_rates
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "store_settings_public_read" on public.store_settings
  for select to anon, authenticated
  using (id);

create policy "store_settings_admin_all" on public.store_settings
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "order_events_own_select" on public.order_events
  for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

create policy "order_events_admin_all" on public.order_events
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on function public.set_updated_at() from public;
revoke all on function public.handle_new_user() from public;
revoke all on function public.prevent_profile_role_change() from public;
revoke all on function public.is_valid_shipping_address(jsonb) from public;
grant execute on function public.is_valid_shipping_address(jsonb) to service_role;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

revoke all on function public.generate_order_number() from public;
grant execute on function public.generate_order_number() to service_role;

revoke all on function public.generate_order_lookup_token() from public;

revoke all on function public.place_order(uuid, text, jsonb, uuid, text, text, text, public.payment_method, text, text) from public;
grant execute on function public.place_order(uuid, text, jsonb, uuid, text, text, text, public.payment_method, text, text) to service_role;

revoke all on function public.validate_coupon(text, numeric) from public;
grant execute on function public.validate_coupon(text, numeric) to service_role;

revoke all on function public.merge_guest_cart(uuid, text) from public;
grant execute on function public.merge_guest_cart(uuid, text) to service_role;

revoke all on function public.restore_stock(uuid, public.order_status) from public;
grant execute on function public.restore_stock(uuid, public.order_status) to service_role;

revoke all on function public.get_order_by_number(text) from public;
grant execute on function public.get_order_by_number(text) to authenticated;

revoke all on function public.get_order_by_lookup_token(text, text) from public;
grant execute on function public.get_order_by_lookup_token(text, text) to anon, authenticated;
