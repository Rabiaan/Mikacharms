drop trigger if exists profiles_role_guard on public.profiles;

create trigger profiles_role_guard
  before insert or update of role on public.profiles
  for each row execute function public.prevent_profile_role_change();
