create sequence if not exists public.order_number_seq;

create or replace function public.generate_order_number()
returns text
language plpgsql
set search_path = public
as $$
declare
  v_sequence bigint;
begin
  v_sequence := nextval('public.order_number_seq');
  return 'MK-' || to_char(now() at time zone 'UTC', 'YYYYMMDD') || '-' || lpad(v_sequence::text, 6, '0');
end;
$$;

create or replace function public.place_order(
  p_user_id uuid default null,
  p_session_id text default null,
  p_email text,
  p_phone text default null,
  p_shipping_address jsonb,
  p_shipping_method text default null,
  p_payment_method public.payment_method default 'cod',
  p_coupon_code text default null,
  p_notes text default null
)
returns table (order_id uuid, order_number text, total numeric)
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
  v_has_coupon boolean := false;
  v_country text;
  v_caller_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if p_user_id is not null
     and auth.uid() is distinct from p_user_id
     and v_caller_role <> 'service_role' then
    raise exception 'Not allowed to place an order for another customer' using errcode = '42501';
  end if;

  if p_user_id is null and (p_session_id is null or length(trim(p_session_id)) = 0) then
    raise exception 'A cart session is required for guest checkout' using errcode = '22023';
  end if;

  if p_email is null or position('@' in p_email) = 0 then
    raise exception 'A valid email is required' using errcode = '22023';
  end if;

  if p_user_id is not null then
    select id into v_cart_id from public.carts where user_id = p_user_id for update;
  else
    select id into v_cart_id from public.carts where session_id = trim(p_session_id) for update;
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
      coalesce(pv.price_override, p.price) as unit_price
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    left join public.product_variants pv on pv.id = ci.variant_id
    where ci.cart_id = v_cart_id
    order by ci.created_at
    for update of ci, p
  loop
    if not v_item.is_active then
      raise exception '% is no longer available', v_item.name using errcode = '23514';
    end if;

    if v_item.quantity > v_item.product_stock then
      raise exception 'Insufficient stock for %', v_item.name using errcode = '23514';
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
    notes
  )
  values (
    v_order_number,
    p_user_id,
    trim(p_email),
    nullif(trim(coalesce(p_phone, '')), ''),
    p_shipping_address,
    p_shipping_method,
    v_subtotal,
    v_shipping_fee,
    v_discount,
    v_total,
    p_payment_method,
    case when v_has_coupon then v_coupon.code else null end,
    nullif(trim(coalesce(p_notes, '')), '')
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
    left join public.product_variants pv on pv.id = ci.variant_id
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
    values (v_coupon.id, v_order_id, p_user_id);

    update public.coupons
    set used_count = used_count + 1
    where id = v_coupon.id;
  end if;

  delete from public.cart_items where cart_id = v_cart_id;

  insert into public.order_events (order_id, order_status, payment_status, note)
  values (v_order_id, 'pending'::public.order_status, 'pending'::public.payment_status, 'Order placed');

  return query select v_order_id, v_order_number, v_total;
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
  if p_code is null or length(trim(p_code)) = 0 or p_subtotal is null or p_subtotal <= 0 then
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

create or replace function public.merge_guest_cart(p_session_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_guest_cart_id uuid;
  v_user_cart_id uuid;
  v_item record;
  v_existing_item_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_session_id is null or length(trim(p_session_id)) = 0 then
    return;
  end if;

  select id into v_guest_cart_id from public.carts where session_id = trim(p_session_id);

  if v_guest_cart_id is null then
    return;
  end if;

  select id into v_user_cart_id from public.carts where user_id = v_user_id;

  if v_user_cart_id is null then
    insert into public.carts (user_id) values (v_user_id) returning id into v_user_cart_id;
  end if;

  for v_item in select * from public.cart_items where cart_id = v_guest_cart_id loop
    select id into v_existing_item_id
    from public.cart_items
    where cart_id = v_user_cart_id
      and product_id = v_item.product_id
      and variant_id is not distinct from v_item.variant_id;

    if v_existing_item_id is not null then
      update public.cart_items
      set quantity = quantity + v_item.quantity
      where id = v_existing_item_id;
    else
      insert into public.cart_items (cart_id, product_id, variant_id, quantity)
      values (v_user_cart_id, v_item.product_id, v_item.variant_id, v_item.quantity);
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
  v_caller_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if p_status not in ('cancelled', 'refunded') then
    raise exception 'Status must be cancelled or refunded' using errcode = '22023';
  end if;

  if v_caller_role <> 'service_role' and not public.is_admin(auth.uid()) then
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
      update public.products
      set stock = stock + v_item.quantity
      where id = v_item.product_id;
    end if;

    if v_item.variant_id is not null then
      update public.product_variants
      set stock = stock + v_item.quantity
      where id = v_item.variant_id;
    end if;
  end loop;

  if v_order.coupon_code is not null then
    update public.coupons
    set used_count = greatest(used_count - 1, 0)
    where code = v_order.coupon_code;
  end if;

  update public.orders
  set
    order_status = p_status,
    payment_status = case when payment_status = 'paid' then 'refunded'::public.payment_status else payment_status end,
    updated_at = now()
  where id = p_order_id;

  insert into public.order_events (order_id, order_status, payment_status, note, created_by)
  values (p_order_id, p_status, v_order.payment_status, 'Stock restored', auth.uid());
end;
$$;

create or replace function public.get_order_by_number(p_order_number text, p_email text)
returns table (
  id uuid,
  order_number text,
  email text,
  phone text,
  shipping_address jsonb,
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
  return query
  select
    o.id,
    o.order_number,
    o.email,
    o.phone,
    o.shipping_address,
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
  where upper(o.order_number) = upper(trim(coalesce(p_order_number, '')))
    and (
      lower(o.email) = lower(trim(coalesce(p_email, '')))
      or o.user_id = auth.uid()
      or public.is_admin(auth.uid())
    );
end;
$$;

revoke execute on function public.restore_stock(uuid, public.order_status) from public;
grant execute on function public.restore_stock(uuid, public.order_status) to service_role;
grant execute on function public.place_order(uuid, text, text, text, jsonb, text, public.payment_method, text, text) to anon, authenticated, service_role;
grant execute on function public.validate_coupon(text, numeric) to anon, authenticated, service_role;
grant execute on function public.merge_guest_cart(text) to authenticated, service_role;
grant execute on function public.get_order_by_number(text, text) to anon, authenticated, service_role;
