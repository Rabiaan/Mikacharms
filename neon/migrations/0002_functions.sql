create or replace function public.is_admin(p_user_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = p_user_id and role = 'admin'
  );
$$;

create or replace function public.is_valid_shipping_address(p_address jsonb)
returns boolean
language sql
immutable
set search_path = public
as $$
  select
    jsonb_typeof(p_address) = 'object'
    and p_address ?& array['line1', 'city', 'postal_code', 'country']
    and jsonb_typeof(p_address -> 'line1') = 'string'
    and length(p_address ->> 'line1') between 1 and 200
    and (p_address -> 'line2' is null or jsonb_typeof(p_address -> 'line2') = 'string')
    and length(coalesce(p_address ->> 'line2', '')) <= 100
    and jsonb_typeof(p_address -> 'city') = 'string'
    and length(p_address ->> 'city') between 1 and 100
    and (p_address -> 'region' is null or jsonb_typeof(p_address -> 'region') = 'string')
    and length(coalesce(p_address ->> 'region', '')) <= 100
    and jsonb_typeof(p_address -> 'postal_code') = 'string'
    and length(p_address ->> 'postal_code') between 1 and 32
    and jsonb_typeof(p_address -> 'country') = 'string'
    and p_address ->> 'country' ~ '^[A-Za-z]{2}$';
$$;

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
  select encode(gen_random_bytes(32), 'hex');
$$;

create or replace function public.place_order(
  p_user_id uuid,
  p_items jsonb,
  p_idempotency_key uuid,
  p_email text,
  p_phone text,
  p_shipping_address jsonb,
  p_shipping_method text,
  p_payment_method public.payment_method,
  p_coupon_code text,
  p_notes text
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
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(12, 2) := 0;
  v_shipping_fee numeric(12, 2) := 0;
  v_free_threshold numeric(12, 2);
  v_discount numeric(12, 2) := 0;
  v_total numeric(12, 2);
  v_item jsonb;
  v_product public.products%rowtype;
  v_quantity integer;
  v_items jsonb := '[]'::jsonb;
  v_coupon public.coupons%rowtype;
  v_cod_enabled boolean;
  v_has_coupon boolean := false;
  v_country text;
  v_lookup_token text;
  v_lookup_token_hash text;
  v_lookup_token_expires_at timestamptz;
  v_duplicate boolean := false;
begin
  if p_idempotency_key is null then
    raise exception 'An idempotency key is required' using errcode = '22023';
  end if;

  if coalesce(jsonb_typeof(p_items), '') <> 'array' then
    raise exception 'Invalid items' using errcode = '22023';
  end if;

  if jsonb_array_length(p_items) > 50 then
    raise exception 'Too many items' using errcode = '22023';
  end if;

  for v_item in
    select items.item from jsonb_array_elements(p_items) as items(item)
  loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'Invalid items' using errcode = '22023';
    end if;

    if not (v_item ?& array['slug', 'quantity'])
       or v_item - 'slug' - 'quantity' <> '{}'::jsonb then
      raise exception 'Invalid items' using errcode = '22023';
    end if;

    if jsonb_typeof(v_item -> 'slug') <> 'string'
       or v_item ->> 'slug' !~ '^[a-z0-9-]{1,120}$' then
      raise exception 'Invalid items' using errcode = '22023';
    end if;

    if jsonb_typeof(v_item -> 'quantity') <> 'number' then
      raise exception 'Invalid items' using errcode = '22023';
    end if;

    if (v_item ->> 'quantity')::numeric <> trunc((v_item ->> 'quantity')::numeric)
       or (v_item ->> 'quantity')::numeric not between 1 and 100 then
      raise exception 'Invalid items' using errcode = '22023';
    end if;
  end loop;

  if p_email is null
     or p_email <> lower(trim(p_email))
     or length(p_email) not between 5 and 254
     or p_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'A valid email is required' using errcode = '22023';
  end if;

  if p_phone is not null and length(trim(p_phone)) not between 5 and 32 then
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

  if p_payment_method is distinct from 'cod' then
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

  for v_item in
    select items.item
    from jsonb_array_elements(p_items) with ordinality as items(item, ordinality)
    order by items.ordinality
  loop
    select * into v_product
    from public.products
    where slug = v_item ->> 'slug'
    for update;

    if not found then
      raise exception 'Product not found' using errcode = '22023';
    end if;

    if not v_product.is_active then
      raise exception '% is no longer available', v_product.name using errcode = '23514';
    end if;

    v_quantity := (v_item ->> 'quantity')::numeric::integer;
    if v_quantity > v_product.stock then
      raise exception 'Insufficient stock for %', v_product.name using errcode = '23514';
    end if;

    v_subtotal := v_subtotal + round(v_product.price * v_quantity, 2);
    v_items := v_items || jsonb_build_object(
      'id', v_product.id,
      'name', v_product.name,
      'sku', v_product.sku,
      'unit_price', v_product.price,
      'quantity', v_quantity,
      'image', v_product.images[1]
    );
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
  v_lookup_token_hash := encode(digest(v_lookup_token, 'sha256'), 'hex');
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
    select items.item from jsonb_array_elements(v_items) as items(item)
  loop
    insert into public.order_items (
      order_id,
      product_id,
      name,
      sku,
      price,
      quantity,
      image,
      options
    )
    values (
      v_order_id,
      (v_item ->> 'id')::uuid,
      v_item ->> 'name',
      v_item ->> 'sku',
      (v_item ->> 'unit_price')::numeric,
      (v_item ->> 'quantity')::numeric::integer,
      v_item ->> 'image',
      '{}'::jsonb
    );

    update public.products
    set stock = stock - (v_item ->> 'quantity')::numeric::integer
    where id = (v_item ->> 'id')::uuid
      and stock >= (v_item ->> 'quantity')::numeric::integer;

    if not found then
      raise exception 'Insufficient stock for %', v_item ->> 'name' using errcode = '23514';
    end if;
  end loop;

  if v_has_coupon then
    insert into public.coupon_redemptions (coupon_id, order_id, user_id)
    values (v_coupon.id, v_order_id, p_user_id);

    update public.coupons
    set used_count = used_count + 1
    where id = v_coupon.id;
  end if;

  insert into public.order_events (order_id, order_status, payment_status, note)
  values (v_order_id, 'pending'::public.order_status, 'pending'::public.payment_status, 'Order placed');

  return query select v_order_id, v_order_number, v_total, v_lookup_token, v_lookup_token_expires_at, v_duplicate;
end;
$$;

create or replace function public.get_order_by_number(p_order_number text, p_user_id uuid)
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
  if p_order_number is null or upper(trim(p_order_number)) !~ '^MK-[0-9]{8}-[0-9]{6}$' or p_user_id is null then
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
    and (o.user_id = p_user_id or public.is_admin(p_user_id));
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
    and o.lookup_token_hash = encode(digest(trim(p_lookup_token), 'sha256'), 'hex')
    and o.lookup_token_expires_at > now();
end;
$$;

create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if coalesce(new.role, 'customer') <> 'customer'
       and current_setting('app.privileged', true) is distinct from 'on' then
      raise exception 'Only privileged sessions can assign a profile role' using errcode = '42501';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.role is distinct from old.role
       and current_setting('app.privileged', true) is distinct from 'on' then
      raise exception 'Only privileged sessions can change a profile role' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_role_guard on public.profiles;

create trigger profiles_role_guard
  before insert or update of role on public.profiles
  for each row execute function public.prevent_profile_role_change();
