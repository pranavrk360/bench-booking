-- Prevent new bookings from starting in elapsed time.
create or replace function public.create_booking(
  p_cluster_id uuid,
  p_start_at timestamptz,
  p_end_at timestamptz
)
returns public.bookings
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_auth_user_id uuid := auth.uid();
  v_person_id uuid;
  v_booking public.bookings;
begin
  if v_auth_user_id is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;

  select p.id into v_person_id from public.people p
  where p.auth_user_id = v_auth_user_id and p.active = true;
  if v_person_id is null then
    raise exception using errcode = '42501', message = 'No active BENCH person is linked to this account';
  end if;

  if not exists (select 1 from public.clusters c where c.id = p_cluster_id and c.active = true) then
    raise exception using errcode = '22023', message = 'Selected cluster is unavailable';
  end if;
  if p_start_at < now() then
    raise exception using errcode = '22023', message = 'Elapsed time slots cannot be booked';
  end if;
  if p_end_at <= p_start_at then
    raise exception using errcode = '22023', message = 'End time must be later than start time';
  end if;
  if extract(minute from p_start_at)::integer not in (0, 30)
     or extract(second from p_start_at) <> 0
     or extract(minute from p_end_at)::integer not in (0, 30)
     or extract(second from p_end_at) <> 0 then
    raise exception using errcode = '22023', message = 'Bookings must align to 30-minute slots';
  end if;

  insert into public.bookings (cluster_id, person_id, start_at, end_at)
  values (p_cluster_id, v_person_id, p_start_at, p_end_at)
  returning * into v_booking;
  return v_booking;
end;
$$;

revoke all on function public.create_booking(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.create_booking(uuid, timestamptz, timestamptz) to authenticated;

