-- ---------------------------------------------------------------------
-- Official outlet status: the manager posts how busy they are, the expected wait, and when they take new orders again.
-- Public to read; only that outlet's manager (or an admin) can write. Safe to run more than once.
-- ---------------------------------------------------------------------
create table if not exists public.outlet_status (
  place_id     uuid primary key references public.places (id) on delete cascade,
  level        int  check (level between 1 and 4),
  wait_minutes int  check (wait_minutes between 0 and 180),
  paused_until timestamptz,
  note         text check (note is null or char_length(note) <= 100),
  updated_at   timestamptz not null default now(),
  updated_by   uuid default auth.uid() references public.profiles (id) on delete set null
);
alter table public.outlet_status enable row level security;
drop policy if exists "status: public read" on public.outlet_status;
create policy "status: public read" on public.outlet_status for select using (true);
drop policy if exists "status: manager write" on public.outlet_status;
create policy "status: manager write" on public.outlet_status for all
  using (public.is_admin() or public.is_place_manager(place_id)) with check (public.is_admin() or public.is_place_manager(place_id));
grant select on public.outlet_status to anon, authenticated;
grant insert, update, delete on public.outlet_status to authenticated;
