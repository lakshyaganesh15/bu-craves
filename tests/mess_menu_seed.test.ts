// The demo weekly mess menu (supabase/seed_mess_menu_demo.sql) loads cleanly on top of schema + seed.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

let db: PGlite;
const names = async (weekday: number, meal: string) =>
  (await db.query<{ name: string }>(
    `select d.name from menu_items m join dishes d on d.id=m.dish_id join places p on p.id=m.place_id
      where p.slug='gobble-mess' and m.weekday=$1 and m.meal=$2 order by d.name`, [weekday, meal])).rows.map((r) => r.name);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
  await db.exec(readFileSync("supabase/schema.sql", "utf8"));
  await db.exec(readFileSync("supabase/seed.sql", "utf8"));
  const menu = readFileSync("supabase/seed_mess_menu_demo.sql", "utf8");
  await db.exec(menu);
  await db.exec(menu); // idempotent
});

describe("demo mess menu seed", () => {
  it("fills every day with all four meals", async () => {
    const r = await db.query<{ weekday: number; meals: number }>(
      "select weekday, count(distinct meal)::int as meals from menu_items group by weekday order by weekday");
    expect(r.rows).toHaveLength(7);
    expect(r.rows.every((x) => x.meals === 4)).toBe(true);
  });
  it("matches the sample menu", async () => {
    expect(await names(1, "breakfast")).toContain("Aloo Paratha");
    expect(await names(3, "lunch")).toContain("Vegetable Biryani");
    expect(await names(5, "breakfast")).toContain("Pav Bhaji");
    expect(await names(3, "snacks")).toEqual(["Orange Drink", "Red Chilli Chutney", "Tea", "Veg Momos"]);
    expect((await names(7, "dinner")).length).toBe(8);
    expect(await names(1, "dinner")).toContain("Chapati"); // "Roti (Chapati)" is stored as Chapati
  });
  it("adds no duplicates, no prices, only unverified dishes, and eggs are marked egg", async () => {
    const dup = await db.query("select dish_id, weekday, meal, count(*) from menu_items group by 1,2,3 having count(*) > 1");
    expect(dup.rows).toHaveLength(0);
    const added = await db.query<{ verified: boolean; price_inr: unknown }>("select d.* from dishes d join places p on p.id=d.place_id where p.slug='gobble-mess' and d.name = 'Pav Bhaji'");
    expect(added.rows[0].verified).toBe(false);
    expect(added.rows[0].price_inr).toBeNull();
    const eggs = (await db.query<{ name: string }>("select name from dishes where food_pref='egg' order by name")).rows.map((r) => r.name);
    expect(eggs).toEqual(["Boiled Eggs", "Egg Bhurji", "Masala Omelette"]);
  });
  it("only touches Gobble Mess; no reviews are created", async () => {
    expect((await db.query("select 1 from menu_items m join places p on p.id=m.place_id where p.slug <> 'gobble-mess'")).rows).toHaveLength(0);
    expect((await db.query("select 1 from reviews")).rows).toHaveLength(0);
  });
});
