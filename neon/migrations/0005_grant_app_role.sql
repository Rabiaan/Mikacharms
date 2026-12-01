do $$
begin
  execute format('grant %I to current_user', 'mk_app');
end;
$$;
