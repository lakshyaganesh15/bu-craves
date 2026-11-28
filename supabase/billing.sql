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
