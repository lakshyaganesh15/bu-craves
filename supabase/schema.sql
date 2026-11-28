-- =====================================================================
-- BU Craves — database schema (Supabase / Postgres)
-- Run this whole file once in Supabase → SQL Editor → New query → Run.
-- It is safe to re-run (idempotent). Run supabase/seed.sql afterwards.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. App settings (single source of truth for the allowed email domain
--    INSIDE the database). Keep it equal to ALLOWED_EMAIL_DOMAIN in .env.
--    To change:  update public.app_settings set value='x.edu' where key='allowed_email_domain';
-- ---------------------------------------------------------------------
create table if not exists public.app_settings (
  key   text primary key,
  value text not null
);
insert into public.app_settings (key, value)
values ('allowed_email_domain', 'bennett.edu.in')
on conflict (key) do nothing;
alter table public.app_settings enable row level security;  -- no policies: invisible to API clients

-- ---------------------------------------------------------------------
-- 1. Profiles (one per auth user). NO email stored here on purpose.
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null check (char_length(full_name) between 2 and 80),
  role       text not null default 'student',
  created_at timestamptz not null default now()
);

-- Roles: student (default), manager (runs one or more outlets), admin.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('student', 'manager', 'admin'));

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Only @<allowed domain> addresses may exist in auth.users (blocks direct API sign-ups too).
create or replace function public.enforce_email_domain()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  allowed text;
begin
  select value into allowed from public.app_settings where key = 'allowed_email_domain';
  if allowed is null then
    raise exception 'allowed_email_domain is not configured in app_settings';
  end if;
  if new.email is null
     or length(new.email) - length(replace(new.email, '@', '')) <> 1
     or lower(split_part(new.email, '@', 2)) <> lower(allowed) then
    raise exception 'Only @% email addresses can register', allowed
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_email_domain on auth.users;
create trigger enforce_email_domain
  before insert or update of email on auth.users
  for each row execute function public.enforce_email_domain();

-- Create the profile row for every new user. Role is ALWAYS 'student' here.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  nm text;
begin
  nm := left(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80);
  if char_length(nm) < 2 then
    nm := left(split_part(new.email, '@', 1), 80);
  end if;
  if char_length(nm) < 2 then
    nm := 'Student';
  end if;
  insert into public.profiles (id, full_name, role) values (new.id, nm, 'student');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Students can never change their own role (or id). The SQL editor / service role
-- (auth.uid() is null) can, which is how the first admin is created.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.id <> old.id then
    raise exception 'profile id is immutable';
  end if;
  if new.role is distinct from old.role and auth.uid() is not null then
    raise exception 'role cannot be changed from the app';
  end if;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists guard_profile_update on public.profiles;
create trigger guard_profile_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

alter table public.profiles enable row level security;

drop policy if exists "profiles: read own or admin" on public.profiles;
create policy "profiles: read own or admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
-- no insert/delete policies: profiles are created by the trigger only.

-- ---------------------------------------------------------------------
-- 2. Places and dishes
-- ---------------------------------------------------------------------
create table if not exists public.places (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name        text not null unique check (char_length(name) between 2 and 80),
  type        text not null check (type in ('mess', 'food_point', 'restaurant')),
  description text not null default '' check (char_length(description) <= 300),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.dishes (
  id         uuid primary key default gen_random_uuid(),
  place_id   uuid not null references public.places (id) on delete cascade,
  name       text not null check (char_length(name) between 2 and 80),
  category   text not null default 'Other' check (char_length(category) between 2 and 40),
  price_inr  numeric(8, 2) check (price_inr is null or (price_inr >= 0 and price_inr <= 100000)),
  food_pref  text not null default 'unspecified' check (food_pref in ('veg', 'non_veg', 'egg', 'unspecified')),
  verified   boolean not null default false,   -- false = "unverified, editable"
  active     boolean not null default true,
  created_at timestamptz not null default now(),
  unique (place_id, name)
);
-- Other sizes / portions shown on the menu board, e.g. 'Half ₹140 · Full ₹240'. price_inr is the standard/full price.
alter table public.dishes add column if not exists price_note text;
alter table public.dishes drop constraint if exists dishes_price_note_len;
alter table public.dishes add constraint dishes_price_note_len check (price_note is null or char_length(price_note) <= 80);
create index if not exists dishes_place_idx on public.dishes (place_id);
create index if not exists dishes_category_idx on public.dishes (lower(category));

alter table public.places enable row level security;
alter table public.dishes enable row level security;

drop policy if exists "places: public read" on public.places;
create policy "places: public read" on public.places
  for select using (active or public.is_admin());
drop policy if exists "places: admin write" on public.places;
create policy "places: admin write" on public.places
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "dishes: public read" on public.dishes;
create policy "dishes: public read" on public.dishes
  for select using (active or public.is_admin());
drop policy if exists "dishes: admin write" on public.dishes;
create policy "dishes: admin write" on public.dishes
  for all using (public.is_admin()) with check (public.is_admin());

-- Outside restaurants: a hand-entered snapshot of the restaurant's rating elsewhere (e.g. Zomato) with its date. It is shown
-- NEXT TO the BU student ratings and never mixed into them. delivery_note e.g. "30-40 min, Rs 30 delivery".
alter table public.places add column if not exists external_source text;
alter table public.places add column if not exists external_rating numeric(2, 1) check (external_rating is null or external_rating between 0 and 5);
alter table public.places add column if not exists external_rating_count int check (external_rating_count is null or external_rating_count >= 0);
alter table public.places add column if not exists external_rating_date date;
alter table public.places add column if not exists external_url text;
alter table public.places add column if not exists delivery_note text check (delivery_note is null or char_length(delivery_note) <= 120);
-- for a restaurant without a listing link: a phone number shown as a Call button (e.g. +91 80766 65991)
alter table public.places add column if not exists contact_phone text check (contact_phone is null or char_length(contact_phone) <= 30);
-- the order restaurants are listed in on the Nearby page before students have rated them (1 = first)
alter table public.dishes add column if not exists display_order smallint;

-- ---------------------------------------------------------------------
-- 2b. Outlet managers: each outlet (Gobble Mess, Paid Mess, Quench ...) can have its
--     own manager login. A manager can only touch THEIR outlet(s); they are not admins.
--     Assign from the SQL editor: select public.assign_place_manager('x@bennett.edu.in', 'gobble-mess');
-- ---------------------------------------------------------------------
create table if not exists public.place_managers (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  place_id   uuid not null references public.places (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);
alter table public.place_managers enable row level security;
drop policy if exists "managers: read own or admin" on public.place_managers;
create policy "managers: read own or admin" on public.place_managers
  for select using (user_id = auth.uid() or public.is_admin());
-- no insert/update/delete policies: only assign_place_manager() (SQL editor) can change it.

create or replace function public.is_place_manager(p_place uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.place_managers where user_id = auth.uid() and place_id = p_place);
$$;

create or replace function public.assign_place_manager(p_email text, p_place_slug text)
returns text
language plpgsql security definer set search_path = public, auth as $$
declare
  uid uuid;
  pid uuid;
begin
  if auth.uid() is not null then
    raise exception 'Managers can only be assigned from the Supabase SQL editor';
  end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then
    raise exception 'No account with that email. Ask them to sign up first.';
  end if;
  select id into pid from public.places where slug = p_place_slug;
  if pid is null then
    raise exception 'Unknown place slug: %', p_place_slug;
  end if;
  insert into public.place_managers (user_id, place_id) values (uid, pid) on conflict do nothing;
  update public.profiles set role = 'manager' where id = uid and role = 'student';
  return 'ok: ' || p_email || ' now manages ' || p_place_slug;
end;
$$;

create or replace function public.remove_place_manager(p_email text, p_place_slug text)
returns text
language plpgsql security definer set search_path = public, auth as $$
declare
  uid uuid;
begin
  if auth.uid() is not null then
    raise exception 'Managers can only be changed from the Supabase SQL editor';
  end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  delete from public.place_managers
   where user_id = uid and place_id = (select id from public.places where slug = p_place_slug);
  if not exists (select 1 from public.place_managers where user_id = uid) then
    update public.profiles set role = 'student' where id = uid and role = 'manager';
  end if;
  return 'ok';
end;
$$;
revoke all on function public.assign_place_manager(text, text) from public, anon, authenticated;
revoke all on function public.remove_place_manager(text, text) from public, anon, authenticated;

-- Managers see their own inactive dishes and can add/edit/hide dishes and the weekly menu of their outlet.
drop policy if exists "dishes: public read" on public.dishes;
create policy "dishes: public read" on public.dishes
  for select using (active or public.is_admin() or public.is_place_manager(place_id));
drop policy if exists "dishes: manager write" on public.dishes;
create policy "dishes: manager write" on public.dishes
  for all using (public.is_place_manager(place_id)) with check (public.is_place_manager(place_id));

-- ---------------------------------------------------------------------
-- 3. Reviews
-- ---------------------------------------------------------------------
create table if not exists public.reviews (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  place_id        uuid not null references public.places (id) on delete cascade,
  dish_id         uuid not null references public.dishes (id) on delete cascade,
  quality_rating  smallint not null check (quality_rating between 1 and 5),
  delivery_rating smallint check (delivery_rating between 1 and 5),   -- restaurants only
  comment         text check (comment is null or char_length(comment) <= 200),
  never_again     boolean not null default false,                     -- mess / food points only
  hidden          boolean not null default false,                     -- removed by admin after a report
  review_date     date not null default ((now() at time zone 'Asia/Kolkata')::date),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
-- Which meal this review is about (mess / food points) and quick problem tags.
alter table public.reviews add column if not exists meal text;
alter table public.reviews add column if not exists tags text[] not null default '{}';
alter table public.reviews drop constraint if exists reviews_meal_valid;
alter table public.reviews add constraint reviews_meal_valid
  check (meal is null or meal in ('breakfast', 'lunch', 'snacks', 'dinner'));
-- Keep this list in sync with src/lib/tags.ts (a test checks it).
alter table public.reviews drop constraint if exists reviews_tags_valid;
alter table public.reviews add constraint reviews_tags_valid
  check (cardinality(tags) <= 5 and tags <@ array['too_spicy', 'too_oily', 'too_salty', 'too_sweet', 'bland', 'undercooked', 'overcooked', 'cold', 'stale', 'small_portion', 'poor_quality', 'artificial_taste', 'unhygienic', 'tasty', 'fresh', 'good_portion', 'great_value', 'well_cooked', 'late_delivery', 'cold_on_arrival', 'bad_packaging', 'wrong_or_missing_item', 'fast_delivery', 'well_packed']::text[]);

-- One review per user per dish per calendar day (India time).
create unique index if not exists reviews_one_per_day
  on public.reviews (user_id, dish_id, review_date);
create index if not exists reviews_place_created_idx on public.reviews (place_id, created_at desc);
create index if not exists reviews_dish_idx on public.reviews (dish_id);
create index if not exists reviews_user_idx on public.reviews (user_id, created_at desc);

create or replace function public.guard_review()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  d_place  uuid;
  d_active boolean;
  p_type   text;
  p_active boolean;
  caller_is_admin boolean;
begin
  caller_is_admin := public.is_admin();

  select d.place_id, d.active, p.type, p.active
    into d_place, d_active, p_type, p_active
    from public.dishes d join public.places p on p.id = d.place_id
   where d.id = new.dish_id;

  if d_place is null then
    raise exception 'Unknown dish';
  end if;
  if d_place <> new.place_id then
    raise exception 'Dish does not belong to the selected place';
  end if;

  if tg_op = 'INSERT' then
    if not (d_active and p_active) then
      raise exception 'This item is no longer open for rating';
    end if;
    if public.is_place_manager(new.place_id) then
      raise exception 'Outlet managers cannot rate their own outlet';
    end if;
    -- A mess with a dated menu: only today's dishes, in the right meal, once that meal has started.
    if p_type = 'mess' and exists (select 1 from public.menu_items m where m.place_id = new.place_id and m.menu_date is not null) then
      if new.meal is null then
        raise exception 'Please choose the meal';
      end if;
      if not exists (
        select 1 from public.menu_items m
         where m.place_id = new.place_id and m.dish_id = new.dish_id and m.meal = new.meal and m.menu_date = public.now_ist()::date
      ) then
        raise exception 'This dish is not on today''s menu';
      end if;
      if (extract(hour from public.now_ist()) * 60 + extract(minute from public.now_ist())) < public.meal_start_minutes(new.meal) then
        raise exception 'This meal has not started yet';
      end if;
    end if;
    new.hidden      := false;
    new.review_date := (now() at time zone 'Asia/Kolkata')::date;
    new.created_at  := now();
    new.updated_at  := now();
  else
    if new.user_id <> old.user_id or new.place_id <> old.place_id or new.dish_id <> old.dish_id then
      raise exception 'A review cannot be moved to another user, place or dish';
    end if;
    if new.hidden is distinct from old.hidden and not caller_is_admin and auth.uid() is not null then
      raise exception 'Only admins can hide or restore reviews';
    end if;
    if old.hidden and not caller_is_admin and auth.uid() is not null then
      raise exception 'This review was removed and can no longer be edited';
    end if;
    new.review_date := old.review_date;
    new.created_at  := old.created_at;
    new.updated_at  := now();
  end if;

  -- Rating rules by place type
  if p_type = 'restaurant' then
    if new.delivery_rating is null then
      raise exception 'A delivery rating is required for restaurants';
    end if;
    if new.never_again then
      raise exception '"Never again" is only for mess and food point dishes';
    end if;
    if new.meal is not null then
      raise exception 'Meal is only for mess and food point dishes';
    end if;
  else
    if new.delivery_rating is not null then
      raise exception 'Delivery rating is only for restaurants';
    end if;
    if new.tags && array['late_delivery', 'cold_on_arrival', 'bad_packaging', 'wrong_or_missing_item', 'fast_delivery', 'well_packed']::text[] then
      raise exception 'Delivery tags are only for restaurants';
    end if;
  end if;

  -- tidy tags: unique, sorted
  new.tags := coalesce((select array_agg(distinct t order by t) from unnest(new.tags) t), '{}');

  new.comment := nullif(btrim(new.comment), '');
  return new;
end;
$$;

drop trigger if exists guard_review on public.reviews;
create trigger guard_review
  before insert or update on public.reviews
  for each row execute function public.guard_review();

alter table public.reviews enable row level security;

-- The raw table is private: authors see their own rows, admins see all (for moderation).
-- Everyone else reads the anonymised view public.public_reviews below.
drop policy if exists "reviews: read own or admin" on public.reviews;
create policy "reviews: read own or admin" on public.reviews
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "reviews: insert own" on public.reviews;
create policy "reviews: insert own" on public.reviews
  for insert with check (user_id = auth.uid());

drop policy if exists "reviews: update own or admin" on public.reviews;
create policy "reviews: update own or admin" on public.reviews
  for update using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "reviews: delete own" on public.reviews;
create policy "reviews: delete own" on public.reviews
  for delete using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- 4. Review reports
-- ---------------------------------------------------------------------
create table if not exists public.review_reports (
  id          uuid primary key default gen_random_uuid(),
  review_id   uuid not null references public.reviews (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason      text not null check (char_length(btrim(reason)) between 3 and 300),
  status      text not null default 'pending' check (status in ('pending', 'dismissed', 'removed')),
  created_at  timestamptz not null default now(),
  unique (review_id, reporter_id)
);
create index if not exists review_reports_status_idx on public.review_reports (status, created_at desc);

create or replace function public.guard_report()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  author uuid;
  is_hidden boolean;
begin
  select user_id, hidden into author, is_hidden from public.reviews where id = new.review_id;
  if author is null or is_hidden then
    raise exception 'Review not found';
  end if;
  if author = new.reporter_id then
    raise exception 'You cannot report your own review';
  end if;
  new.status := 'pending';
  new.reason := btrim(new.reason);
  return new;
end;
$$;

drop trigger if exists guard_report on public.review_reports;
create trigger guard_report
  before insert on public.review_reports
  for each row execute function public.guard_report();

alter table public.review_reports enable row level security;

drop policy if exists "reports: read own or admin" on public.review_reports;
create policy "reports: read own or admin" on public.review_reports
  for select using (reporter_id = auth.uid() or public.is_admin());

drop policy if exists "reports: insert own" on public.review_reports;
create policy "reports: insert own" on public.review_reports
  for insert with check (reporter_id = auth.uid());

drop policy if exists "reports: admin update" on public.review_reports;
create policy "reports: admin update" on public.review_reports
  for update using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- 5. Public, anonymised read models (no user ids, names or emails)
-- ---------------------------------------------------------------------
create or replace view public.public_reviews as
select r.id, r.place_id, r.dish_id, r.quality_rating, r.delivery_rating,
       r.comment, r.never_again, r.review_date, r.created_at, r.updated_at,
       (r.user_id = auth.uid()) as is_mine, r.meal, r.tags
  from public.reviews r
 where not r.hidden;

create or replace view public.dish_stats as
select d.id as dish_id, d.place_id,
       count(r.id)::int                                   as review_count,
       round(avg(r.quality_rating)::numeric, 2)           as avg_quality,
       round(avg(r.delivery_rating)::numeric, 2)          as avg_delivery,
       count(r.delivery_rating)::int                      as delivery_count,
       (count(*) filter (where r.never_again))::int       as never_again_count
  from public.dishes d
  left join public.reviews r on r.dish_id = d.id and not r.hidden
 group by d.id, d.place_id;

create or replace view public.place_stats as
select p.id as place_id,
       count(r.id)::int                                   as review_count,
       round(avg(r.quality_rating)::numeric, 2)           as avg_quality,
       round(avg(r.delivery_rating)::numeric, 2)          as avg_delivery,
       count(r.delivery_rating)::int                      as delivery_count,
       (count(*) filter (where r.never_again))::int       as never_again_count
  from public.places p
  left join public.reviews r on r.place_id = p.id and not r.hidden
 group by p.id;

-- Same as dish_stats but only reviews from the last 7 days ("Top Rated This Week").
create or replace view public.weekly_dish_stats as
select d.id as dish_id, d.place_id,
       count(r.id)::int                                   as review_count,
       round(avg(r.quality_rating)::numeric, 2)           as avg_quality,
       round(avg(r.delivery_rating)::numeric, 2)          as avg_delivery
  from public.dishes d
  left join public.reviews r
         on r.dish_id = d.id and not r.hidden and r.created_at >= now() - interval '7 days'
 group by d.id, d.place_id;

grant select on public.public_reviews, public.dish_stats, public.place_stats, public.weekly_dish_stats
  to anon, authenticated;

-- How many times each tag was used per dish (anonymous, aggregated).
create or replace view public.dish_tag_stats as
select r.dish_id, r.place_id, t.tag, count(*)::int as uses
  from public.reviews r
 cross join lateral unnest(r.tags) as t(tag)
 where not r.hidden
 group by r.dish_id, r.place_id, t.tag;

grant select on public.dish_tag_stats to anon, authenticated;

-- ---------------------------------------------------------------------
-- Weekly menu (repeats every week). weekday: 1 = Monday ... 7 = Sunday.
-- ---------------------------------------------------------------------
create table if not exists public.menu_items (
  id         uuid primary key default gen_random_uuid(),
  place_id   uuid not null references public.places (id) on delete cascade,
  dish_id    uuid not null references public.dishes (id) on delete cascade,
  weekday    smallint not null check (weekday between 1 and 7),
  meal       text not null check (meal in ('breakfast', 'lunch', 'snacks', 'dinner')),
  created_at timestamptz not null default now(),
  unique (dish_id, weekday, meal)
);
create index if not exists menu_items_place_idx on public.menu_items (place_id, weekday);

-- Dated menus: a mess whose menu changes every day (Gobble Mess) publishes one menu per DATE.
-- menu_date NULL = the old weekly pattern. A place that has ANY dated rows is in "dated mode":
-- only today's dated menu is shown and can be rated.
alter table public.menu_items add column if not exists menu_date date;
alter table public.menu_items drop constraint if exists menu_items_dish_id_weekday_meal_key;
create unique index if not exists menu_items_weekly_uniq on public.menu_items (dish_id, weekday, meal) where menu_date is null;
create unique index if not exists menu_items_dated_uniq  on public.menu_items (dish_id, menu_date, meal) where menu_date is not null;
create index if not exists menu_items_date_idx on public.menu_items (place_id, menu_date);

-- India time "now" in one place (tests replace it with a fixed time).
create or replace function public.now_ist()
returns timestamp
language sql stable as $$ select now() at time zone 'Asia/Kolkata' $$;

-- When each meal starts, in minutes after midnight (keep in sync with MEALS in src/lib/menu.ts; a test checks it).
create or replace function public.meal_start_minutes(p_meal text)
returns int
language sql immutable as $$
  select case p_meal when 'breakfast' then 450 when 'lunch' then 720 when 'snacks' then 1020 when 'dinner' then 1200 end
$$;

create or replace function public.guard_menu_item()
returns trigger
language plpgsql security definer set search_path = public as $$
declare
  d_place uuid;
begin
  select place_id into d_place from public.dishes where id = new.dish_id;
  if d_place is null or d_place <> new.place_id then
    raise exception 'Dish does not belong to the selected place';
  end if;
  if new.menu_date is not null then
    new.weekday := extract(isodow from new.menu_date)::smallint;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_menu_item on public.menu_items;
create trigger guard_menu_item
  before insert or update on public.menu_items
  for each row execute function public.guard_menu_item();

alter table public.menu_items enable row level security;

drop policy if exists "menu: public read" on public.menu_items;
create policy "menu: public read" on public.menu_items for select using (true);
drop policy if exists "menu: admin write" on public.menu_items;
create policy "menu: admin write" on public.menu_items
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "menu: manager write" on public.menu_items;
create policy "menu: manager write" on public.menu_items
  for all using (public.is_place_manager(place_id)) with check (public.is_place_manager(place_id));

-- Reviews for the AI report: returned WITHOUT user ids, and any word of the author's
-- own name is masked as [name] inside the comment before it ever leaves the database.
drop function if exists public.place_reviews_for_ai(uuid, timestamptz);
create or replace function public.place_reviews_for_ai(p_place uuid, p_since timestamptz)
returns table (
  dish_id uuid, dish_name text, quality_rating smallint, delivery_rating smallint,
  never_again boolean, comment text, created_at timestamptz, meal text, tags text[]
)
language sql stable security definer set search_path = public as $$
  select r.dish_id, d.name, r.quality_rating, r.delivery_rating, r.never_again,
         case when r.comment is null then null else
           regexp_replace(
             r.comment,
             '\m(' || coalesce(nullif(array_to_string(array(
                 select regexp_replace(t, '[^a-z0-9]', '', 'g')
                   from unnest(regexp_split_to_array(lower(p.full_name), '\s+')) t
                  where length(regexp_replace(t, '[^a-z0-9]', '', 'g')) >= 3
             ), '|'), ''), '$^') || ')\M',
             '[name]', 'gi')
         end,
         r.created_at, r.meal, r.tags
    from public.reviews r
    join public.profiles p on p.id = r.user_id
    join public.dishes d on d.id = r.dish_id
   where r.place_id = p_place and not r.hidden and r.created_at >= p_since
   order by r.created_at desc
   limit 500;
$$;

revoke all on function public.place_reviews_for_ai(uuid, timestamptz) from public, anon;
grant execute on function public.place_reviews_for_ai(uuid, timestamptz) to authenticated;

-- ---------------------------------------------------------------------
-- Counter billing (outlet managers): a bill = 1+ dishes of ONE outlet, created in one step.
-- Only that outlet's manager (or an admin) can create/read bills. Students never see them.
-- Prices come from the dishes table (server side), never from the browser.
-- Safe to run more than once.
-- ---------------------------------------------------------------------
create table if not exists public.bills (
  id         uuid primary key default gen_random_uuid(),
  place_id   uuid not null references public.places (id) on delete cascade,
  bill_date  date not null default public.now_ist()::date,
  bill_no    int  not null check (bill_no > 0),
  total_inr  numeric(10, 2) not null default 0 check (total_inr >= 0),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (place_id, bill_date, bill_no)
);
create table if not exists public.bill_items (
  id        uuid primary key default gen_random_uuid(),
  bill_id   uuid not null references public.bills (id) on delete cascade,
  dish_id   uuid references public.dishes (id) on delete set null,
  name      text not null,
  qty       int  not null check (qty between 1 and 50),
  price_inr numeric(8, 2) not null default 0 check (price_inr >= 0)
);
create index if not exists bills_place_date_idx on public.bills (place_id, bill_date);
create index if not exists bill_items_bill_idx on public.bill_items (bill_id);

alter table public.bills enable row level security;
alter table public.bill_items enable row level security;
drop policy if exists "bills: manager read" on public.bills;
create policy "bills: manager read" on public.bills
  for select using (public.is_admin() or public.is_place_manager(place_id));
drop policy if exists "bill_items: manager read" on public.bill_items;
create policy "bill_items: manager read" on public.bill_items
  for select using (exists (
    select 1 from public.bills b where b.id = bill_id and (public.is_admin() or public.is_place_manager(b.place_id))
  ));
-- no insert/update/delete policies: bills are created only through create_bill().

create or replace function public.create_bill(p_place uuid, p_items jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_no     int;
  v_id     uuid;
  v_total  numeric(10, 2) := 0;
  v_at     timestamptz := now();
  v_item   jsonb;
  v_dish   public.dishes%rowtype;
  v_qty    int;
  v_lines  jsonb := '[]'::jsonb;
begin
  if auth.uid() is null or not (public.is_admin() or public.is_place_manager(p_place)) then
    raise exception 'Only the outlet manager can create bills';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'Add between 1 and 30 items to a bill';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_place::text, 0));
  select coalesce(max(bill_no), 0) + 1 into v_no
    from public.bills where place_id = p_place and bill_date = public.now_ist()::date;
  insert into public.bills (place_id, bill_no, created_by, created_at)
  values (p_place, v_no, auth.uid(), v_at) returning id into v_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    begin
      v_qty := (v_item ->> 'qty')::int;
    exception when others then
      raise exception 'Invalid quantity';
    end;
    if v_qty is null or v_qty not between 1 and 50 then raise exception 'Quantity must be 1 to 50'; end if;
    select * into v_dish from public.dishes
     where id = nullif(v_item ->> 'dish_id', '')::uuid and place_id = p_place and active;
    if not found then raise exception 'A dish on this bill does not belong to this outlet'; end if;
    insert into public.bill_items (bill_id, dish_id, name, qty, price_inr)
    values (v_id, v_dish.id, v_dish.name, v_qty, coalesce(v_dish.price_inr, 0));
    v_total := v_total + v_qty * coalesce(v_dish.price_inr, 0);
    v_lines := v_lines || jsonb_build_object('name', v_dish.name, 'qty', v_qty, 'price', coalesce(v_dish.price_inr, 0));
  end loop;

  update public.bills set total_inr = v_total where id = v_id;
  return jsonb_build_object('id', v_id, 'bill_no', v_no, 'total', v_total, 'created_at', v_at, 'items', v_lines);
end;
$$;
revoke all on function public.create_bill(uuid, jsonb) from public, anon;
grant execute on function public.create_bill(uuid, jsonb) to authenticated;

-- How many times each dish was ordered on a day (RLS applies: only your own outlet returns rows).
create or replace function public.bill_day_summary(p_place uuid, p_date date)
returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'bills',   (select count(*) from public.bills b where b.place_id = p_place and b.bill_date = p_date),
    'revenue', (select coalesce(sum(b.total_inr), 0) from public.bills b where b.place_id = p_place and b.bill_date = p_date),
    'items',   coalesce((
      select jsonb_agg(jsonb_build_object('name', t.name, 'qty', t.qty, 'bills', t.bills) order by t.qty desc, t.name)
        from (
          select i.name, sum(i.qty)::int as qty, count(distinct i.bill_id)::int as bills
            from public.bill_items i join public.bills b on b.id = i.bill_id
           where b.place_id = p_place and b.bill_date = p_date
           group by i.name
        ) t
    ), '[]'::jsonb)
  );
$$;
revoke all on function public.bill_day_summary(uuid, date) from public, anon;
grant execute on function public.bill_day_summary(uuid, date) to authenticated;
grant select on public.bills, public.bill_items to authenticated;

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

-- ---------------------------------------------------------------------
-- Manager replies to reviews/complaints. One public reply per review, written only by that outlet's manager (or an admin).
-- The student who wrote the review stays anonymous. Safe to run more than once.
-- ---------------------------------------------------------------------
create table if not exists public.review_replies (
  review_id  uuid primary key references public.reviews (id) on delete cascade,
  place_id   uuid not null references public.places (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 2 and 300),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists review_replies_place_idx on public.review_replies (place_id);

create or replace function public.review_belongs_to(p_review uuid, p_place uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.reviews where id = p_review and place_id = p_place);
$$;

alter table public.review_replies enable row level security;
drop policy if exists "replies: public read" on public.review_replies;
create policy "replies: public read" on public.review_replies for select using (true);
drop policy if exists "replies: manager write" on public.review_replies;
create policy "replies: manager write" on public.review_replies for all
  using (public.is_admin() or public.is_place_manager(place_id))
  with check ((public.is_admin() or public.is_place_manager(place_id)) and public.review_belongs_to(review_id, place_id));
grant select on public.review_replies to anon, authenticated;
grant insert, update, delete on public.review_replies to authenticated;

-- ---------------------------------------------------------------------
-- 6. API privileges (needed when "Grant API access to new tables automatically"
--    is OFF in Supabase). Row level security above still decides who sees what.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.places, public.dishes to anon, authenticated;
grant insert, update, delete on public.places, public.dishes to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.place_managers to authenticated;
grant select, insert, update, delete on public.reviews to authenticated;
grant select, insert, update on public.review_reports to authenticated;
grant select on public.menu_items to anon, authenticated;
grant insert, update, delete on public.menu_items to authenticated;
