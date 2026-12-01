do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'mk_app') then
    create role mk_app nologin;
  end if;
end;
$$;

grant usage on schema public to mk_app;
grant usage, select on sequence public.order_number_seq to mk_app;
grant select on all tables in schema public to mk_app;
grant insert, update, delete on public.carts, public.cart_items, public.coupon_redemptions, public.order_events, public.orders, public.order_items, public.profiles to mk_app;

revoke all on function public.is_admin(uuid) from public;
revoke all on function public.is_valid_shipping_address(jsonb) from public;
revoke all on function public.generate_order_number() from public;
revoke all on function public.generate_order_lookup_token() from public;
revoke all on function public.place_order(uuid, jsonb, uuid, text, text, jsonb, text, public.payment_method, text, text) from public;
revoke all on function public.get_order_by_number(text, uuid) from public;
revoke all on function public.get_order_by_lookup_token(text, text) from public;
revoke all on function public.prevent_profile_role_change() from public;
revoke all on function public.set_updated_at() from public;

grant execute on function public.is_admin(uuid) to mk_app;
grant execute on function public.is_valid_shipping_address(jsonb) to mk_app;
grant execute on function public.generate_order_number() to mk_app;
grant execute on function public.generate_order_lookup_token() to mk_app;
grant execute on function public.place_order(uuid, jsonb, uuid, text, text, jsonb, text, public.payment_method, text, text) to mk_app;
grant execute on function public.get_order_by_number(text, uuid) to mk_app;
grant execute on function public.get_order_by_lookup_token(text, text) to mk_app;
grant execute on function public.prevent_profile_role_change() to mk_app;
grant execute on function public.set_updated_at() to mk_app;

alter table public.store_settings alter column currency set default 'PKR';
update public.store_settings set currency = 'PKR', updated_at = now() where currency is distinct from 'PKR';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'store_settings_currency_pkr_check'
      and conrelid = 'public.store_settings'::regclass
  ) then
    alter table public.store_settings
      add constraint store_settings_currency_pkr_check check (currency = 'PKR');
  end if;
end;
$$;
