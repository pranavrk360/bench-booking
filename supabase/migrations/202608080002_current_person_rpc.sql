-- Resolve the authenticated BENCH identity, including inactive mappings.
-- This allows the client to distinguish an unmapped account from a disabled one.
create or replace function public.get_current_person()
returns public.people
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select p.*
  from public.people p
  where p.auth_user_id = auth.uid()
  limit 1;
$$;

revoke all on function public.get_current_person() from public, anon;
grant execute on function public.get_current_person() to authenticated;

