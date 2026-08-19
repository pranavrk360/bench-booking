-- BENCH Phase 2: initial schema, concurrency protection, RLS, and RPC API.
-- Apply this file as one migration in the Supabase SQL Editor.

create extension if not exists btree_gist;

create table public.people (
  id uuid primary key default gen_random_uuid(),
  username text not null check (username = lower(btrim(username)) and length(username) > 0),
  display_name text not null check (length(btrim(display_name)) > 0),
  auth_user_id uuid unique references auth.users(id) on delete restrict,
  active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create unique index people_username_lower_uidx on public.people (lower(username));

create table public.clusters (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) > 0),
  description text,
  active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create unique index clusters_name_lower_uidx on public.clusters (lower(name));

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  cluster_id uuid not null references public.clusters(id) on delete restrict,
  person_id uuid not null references public.people(id) on delete restrict,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'confirmed',
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  constraint bookings_valid_time check (end_at > start_at),
  constraint bookings_valid_status check (status in ('confirmed', 'cancelled')),
  constraint bookings_cancellation_consistent check (
    (status = 'confirmed' and cancelled_at is null)
    or (status = 'cancelled' and cancelled_at is not null)
  ),
  constraint bookings_start_slot_aligned check (
    extract(minute from start_at)::integer in (0, 30)
    and extract(second from start_at) = 0
  ),
  constraint bookings_end_slot_aligned check (
    extract(minute from end_at)::integer in (0, 30)
    and extract(second from end_at) = 0
  )
);

create index bookings_cluster_start_idx on public.bookings (cluster_id, start_at);
create index bookings_person_start_idx on public.bookings (person_id, start_at);
create index bookings_status_idx on public.bookings (status);

alter table public.bookings
  add constraint bookings_no_cluster_overlap
  exclude using gist (
    cluster_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  ) where (status = 'confirmed');

alter table public.people enable row level security;
alter table public.clusters enable row level security;
alter table public.bookings enable row level security;

create policy people_authenticated_read
  on public.people for select
  to authenticated
  using (active = true);

create policy clusters_authenticated_read
  on public.clusters for select
  to authenticated
  using (active = true);

create policy bookings_authenticated_read
  on public.bookings for select
  to authenticated
  using (true);

revoke all on table public.people from anon, authenticated;
revoke all on table public.clusters from anon, authenticated;
revoke all on table public.bookings from anon, authenticated;
grant select on table public.people to authenticated;
grant select on table public.clusters to authenticated;
grant select on table public.bookings to authenticated;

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

  select p.id into v_person_id
  from public.people p
  where p.auth_user_id = v_auth_user_id and p.active = true;

  if v_person_id is null then
    raise exception using errcode = '42501', message = 'No active BENCH person is linked to this account';
  end if;

  if not exists (select 1 from public.clusters c where c.id = p_cluster_id and c.active = true) then
    raise exception using errcode = '22023', message = 'Selected cluster is unavailable';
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

create or replace function public.cancel_booking(p_booking_id uuid)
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

  select p.id into v_person_id
  from public.people p
  where p.auth_user_id = v_auth_user_id and p.active = true;

  if v_person_id is null then
    raise exception using errcode = '42501', message = 'No active BENCH person is linked to this account';
  end if;

  select b.* into v_booking
  from public.bookings b
  where b.id = p_booking_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Booking not found';
  end if;

  if v_booking.person_id <> v_person_id then
    raise exception using errcode = '42501', message = 'You can only cancel your own bookings';
  end if;

  if v_booking.status = 'cancelled' then
    raise exception using errcode = '22023', message = 'Booking is already cancelled';
  end if;

  update public.bookings
  set status = 'cancelled', cancelled_at = now()
  where id = p_booking_id
  returning * into v_booking;

  return v_booking;
end;
$$;

revoke all on function public.create_booking(uuid, timestamptz, timestamptz) from public, anon;
revoke all on function public.cancel_booking(uuid) from public, anon;
grant execute on function public.create_booking(uuid, timestamptz, timestamptz) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;

