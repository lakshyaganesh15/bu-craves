-- ---------------------------------------------------------------------
-- Campus features: (1) mess meal plans -> expected headcount, (2) live crowd meter, (3) "You said, we did" board.
-- Safe to run more than once.
-- ---------------------------------------------------------------------

-- 1. Mess meal plans. A student says "eating" or "skipping" a meal (today before it starts, or tomorrow).
create table if not exists public.meal_rsvps (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  place_id   uuid not null references public.places (id) on delete cascade,
  meal_date  date not null,
  meal       text not null check (meal in ('breakfast', 'lunch', 'snacks', 'dinner')),
  plan       text not null check (plan in ('eat', 'skip')),
  updated_at timestamptz not null default now(),
  primary key (user_id, place_id, meal_date, meal)
);
alter table public.meal_rsvps enable row level security;

create or replace function public.can_plan_meal(p_place uuid, p_date date, p_meal text)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.places where id = p_place and type = 'mess' and active)
     and p_date between public.now_ist()::date and public.now_ist()::date + 1
     and (p_date > public.now_ist()::date
          or (extract(hour from public.now_ist()) * 60 + extract(minute from public.now_ist())) < public.meal_start_minutes(p_meal));
$$;

drop policy if exists "rsvps: read own" on public.meal_rsvps;
create policy "rsvps: read own" on public.meal_rsvps for select using (user_id = auth.uid());
drop policy if exists "rsvps: insert own" on public.meal_rsvps;
create policy "rsvps: insert own" on public.meal_rsvps for insert
  with check (user_id = auth.uid() and public.can_plan_meal(place_id, meal_date, meal));
drop policy if exists "rsvps: update own" on public.meal_rsvps;
create policy "rsvps: update own" on public.meal_rsvps for update
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.can_plan_meal(place_id, meal_date, meal));
drop policy if exists "rsvps: delete own" on public.meal_rsvps;
create policy "rsvps: delete own" on public.meal_rsvps for delete using (user_id = auth.uid());

-- Counts for the mess manager (never who said what).
create or replace function public.meal_headcount(p_place uuid, p_date date)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not (public.is_admin() or public.is_place_manager(p_place)) then
    raise exception 'Only the outlet manager can see headcounts';
  end if;
  return coalesce((
    select jsonb_object_agg(meal, jsonb_build_object('eat', eat, 'skip', skip))
      from (
        select meal, count(*) filter (where plan = 'eat')::int as eat, count(*) filter (where plan = 'skip')::int as skip
          from public.meal_rsvps where place_id = p_place and meal_date = p_date group by meal
      ) t
  ), '{}'::jsonb);
end;
$$;
revoke all on function public.meal_headcount(uuid, date) from public, anon;
grant execute on function public.meal_headcount(uuid, date) to authenticated;
grant select, insert, update, delete on public.meal_rsvps to authenticated;

-- 2. Live crowd meter. Students tap Quiet / Moderate / Busy / Packed; everyone sees the last 45 minutes, averaged.
create table if not exists public.crowd_reports (
  id         uuid primary key default gen_random_uuid(),
  place_id   uuid not null references public.places (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  level      int  not null check (level between 1 and 4),
  created_at timestamptz not null default now()
);
create index if not exists crowd_reports_place_idx on public.crowd_reports (place_id, created_at desc);
alter table public.crowd_reports enable row level security;
drop policy if exists "crowd: insert own" on public.crowd_reports;
create policy "crowd: insert own" on public.crowd_reports for insert with check (user_id = auth.uid());
-- no select policy: only the averaged result below is public.

create or replace function public.guard_crowd_report()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id := coalesce(auth.uid(), new.user_id);
  new.created_at := now();
  if exists (select 1 from public.crowd_reports where user_id = new.user_id and place_id = new.place_id and created_at > now() - interval '10 minutes') then
    raise exception 'You already reported this place a moment ago. Try again in a few minutes.';
  end if;
  return new;
end;
$$;
drop trigger if exists crowd_report_guard on public.crowd_reports;
create trigger crowd_report_guard before insert on public.crowd_reports for each row execute function public.guard_crowd_report();

create or replace function public.crowd_now(p_place uuid)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'level',   (select round(avg(level))::int from public.crowd_reports where place_id = p_place and created_at > now() - interval '45 minutes'),
    'reports', (select count(*) from public.crowd_reports where place_id = p_place and created_at > now() - interval '45 minutes'),
    'latest',  (select max(created_at) from public.crowd_reports where place_id = p_place and created_at > now() - interval '45 minutes')
  );
$$;
revoke all on function public.crowd_now(uuid) from public;
grant execute on function public.crowd_now(uuid) to anon, authenticated;
grant insert on public.crowd_reports to authenticated;

-- 3. "You said, we did": managers publish what students complained about and what they changed.
create table if not exists public.outlet_updates (
  id         uuid primary key default gen_random_uuid(),
  place_id   uuid not null references public.places (id) on delete cascade,
  issue      text not null check (char_length(btrim(issue)) between 3 and 140),
  action     text not null check (char_length(btrim(action)) between 3 and 240),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists outlet_updates_place_idx on public.outlet_updates (place_id, created_at desc);
alter table public.outlet_updates enable row level security;
drop policy if exists "updates: public read" on public.outlet_updates;
create policy "updates: public read" on public.outlet_updates for select using (true);
drop policy if exists "updates: manager write" on public.outlet_updates;
create policy "updates: manager write" on public.outlet_updates for all
  using (public.is_admin() or public.is_place_manager(place_id)) with check (public.is_admin() or public.is_place_manager(place_id));
grant select on public.outlet_updates to anon, authenticated;
grant insert, update, delete on public.outlet_updates to authenticated;
