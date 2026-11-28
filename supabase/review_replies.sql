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
