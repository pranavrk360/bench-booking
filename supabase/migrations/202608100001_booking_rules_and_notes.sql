-- Phase 5: 3-hour maximum and owner-managed shared booking notes.
alter table public.bookings add column note text;
alter table public.bookings add constraint bookings_note_length check (note is null or char_length(note) <= 500);

-- Remove the previous signature so it cannot bypass the new rule or note handling.
revoke all on function public.create_booking(uuid, timestamptz, timestamptz) from public, anon, authenticated;
drop function public.create_booking(uuid, timestamptz, timestamptz);

create function public.create_booking(
  p_cluster_id uuid,
  p_start_at timestamptz,
  p_end_at timestamptz,
  p_note text
)
returns public.bookings
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_auth_user_id uuid := auth.uid();
  v_person_id uuid;
  v_note text := nullif(btrim(p_note), '');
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
  if p_end_at <= p_start_at or p_end_at - p_start_at < interval '30 minutes' then
    raise exception using errcode = '22023', message = 'A booking must be at least 30 minutes';
  end if;
  if p_end_at - p_start_at > interval '3 hours' then
    raise exception using errcode = '22023', message = 'A booking can be up to 3 hours';
  end if;
  if extract(minute from p_start_at)::integer not in (0, 30)
     or extract(second from p_start_at) <> 0
     or extract(minute from p_end_at)::integer not in (0, 30)
     or extract(second from p_end_at) <> 0 then
    raise exception using errcode = '22023', message = 'Bookings must align to 30-minute slots';
  end if;
  if v_note is not null and char_length(v_note) > 500 then
    raise exception using errcode = '22023', message = 'Booking note exceeds 500 characters';
  end if;

  insert into public.bookings (cluster_id, person_id, start_at, end_at, note)
  values (p_cluster_id, v_person_id, p_start_at, p_end_at, v_note)
  returning * into v_booking;
  return v_booking;
end;
$$;

create function public.update_booking_note(p_booking_id uuid, p_note text)
returns public.bookings
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_auth_user_id uuid := auth.uid();
  v_person_id uuid;
  v_note text := nullif(btrim(p_note), '');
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
  if v_note is not null and char_length(v_note) > 500 then
    raise exception using errcode = '22023', message = 'Booking note exceeds 500 characters';
  end if;

  select b.* into v_booking from public.bookings b where b.id = p_booking_id for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Booking not found';
  end if;
  if v_booking.person_id <> v_person_id then
    raise exception using errcode = '42501', message = 'Only the booking owner can edit its note';
  end if;

  update public.bookings set note = v_note where id = p_booking_id returning * into v_booking;
  return v_booking;
end;
$$;

revoke all on function public.create_booking(uuid, timestamptz, timestamptz, text) from public, anon;
revoke all on function public.update_booking_note(uuid, text) from public, anon;
grant execute on function public.create_booking(uuid, timestamptz, timestamptz, text) to authenticated;
grant execute on function public.update_booking_note(uuid, text) to authenticated;

