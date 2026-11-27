// Gobble Mess publishes one menu per DATE; only today's dishes can be rated, per meal, once the meal has started.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { MEALS, CATEGORY_ORDER, sortForMeal } from "@/lib/menu";

let db: PGlite;
const ids: Record<string, string> = {};
const as = async (uid: string | null) => {
  await db.exec("reset role");
  if (uid) { await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid]); await db.exec("set role authenticated"); }
  else { await db.query("select set_config('request.jwt.claim.sub', '', false)"); await db.exec("set role anon"); }
};
const admin = async () => { await db.exec("reset role"); await db.query("select set_config('request.jwt.claim.sub', '', false)"); };
// freeze "now" in India time: 28 Nov 2026, 13:00 (breakfast and lunch started, snacks and dinner not yet)
const freeze = async (ts: string) => { await admin(); await db.exec(`create or replace function public.now_ist() returns timestamp language sql stable as $$ select timestamp '${ts}' $$;`); };
const dish = async (name: string) => (await db.query<{ id: string; place_id: string }>("select d.id, d.place_id from dishes d join places p on p.id=d.place_id where p.slug='gobble-mess' and d.name=$1", [name])).rows[0];

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
  await db.exec(readFileSync("supabase/schema.sql", "utf8"));
  await db.exec(readFileSync("supabase/seed.sql", "utf8"));
  await db.exec(readFileSync("supabase/seed_mess_menu_demo.sql", "utf8")); // old weekly demo menu first, then it is replaced
  const seed = readFileSync("supabase/seed_gobble_dated_menu.sql", "utf8");
  await db.exec(seed);
  await db.exec(seed); // idempotent
  await db.exec("grant usage on schema public to anon, authenticated; grant all on all tables in schema public to anon, authenticated; grant execute on all functions in schema public to authenticated;");
  ids.alice = (await db.query<{ id: string }>("insert into auth.users (email, raw_user_meta_data) values ('alice@bennett.edu.in', '{\"full_name\":\"Alice Sharma\"}') returning id")).rows[0].id;
  await freeze("2026-11-28 13:00:00");
});

describe("Gobble dated menu seed", () => {
  it("replaces the weekly demo menu, covers 27 Nov to 4 Dec, and every day has all four meals", async () => {
    await admin();
    expect((await db.query("select 1 from menu_items m join places p on p.id=m.place_id where p.slug='gobble-mess' and m.menu_date is null")).rows).toHaveLength(0);
    const r = await db.query<{ d: string; meals: number }>("select menu_date::text as d, count(distinct meal)::int as meals from menu_items where menu_date is not null group by 1 order by 1");
    expect(r.rows.map((x) => x.d)).toEqual(["2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]);
    expect(r.rows.every((x) => x.meals === 4)).toBe(true);
  });
  it("matches the sheet for 28 Nov (Saturday) and 30 Nov (Monday)", async () => {
    await admin();
    const names = async (date: string, meal: string) => (await db.query<{ name: string }>(
      "select d.name from menu_items m join dishes d on d.id=m.dish_id where m.menu_date=$1 and m.meal=$2 order by d.name", [date, meal])).rows.map((r) => r.name);
    expect(await names("2026-11-28", "breakfast")).toEqual(["Bread & Jam", "Coffee", "Gujrati Poha", "Milk", "Sweet Milk Daliya", "Tea", "Watermelon"]);
    expect(await names("2026-11-28", "lunch")).toContain("Paneer Do Pyaza");
    expect(await names("2026-11-28", "lunch")).toContain("Gulab Jamun");
    expect(await names("2026-11-28", "snacks")).toEqual(["Coffee", "Glucon D", "Jhalmuri"]);
    expect(await names("2026-11-30", "lunch")).toContain("Egg Biryani");
    expect(await names("2026-11-30", "dinner")).toContain("Besan Laddoo");
    // the weekday is filled in from the date
    expect((await db.query<{ weekday: number }>("select distinct weekday from menu_items where menu_date='2026-11-28'")).rows[0].weekday).toBe(6);
  });
  it("marks egg dishes as egg and everything else veg", async () => {
    await admin();
    const r = await db.query<{ name: string; food_pref: string }>("select d.name, d.food_pref from dishes d join places p on p.id=d.place_id where p.slug='gobble-mess' and d.name in ('Egg Biryani','Boiled Egg','Egg Bhurji','Paneer Do Pyaza')");
    const m = Object.fromEntries(r.rows.map((x) => [x.name, x.food_pref]));
    expect(m).toEqual({ "Egg Biryani": "egg", "Boiled Egg": "egg", "Egg Bhurji": "egg", "Paneer Do Pyaza": "veg" });
  });
  it("shows main food first and drinks last inside every meal", () => {
    const items = [{ category: "Drinks", name: "Tea" }, { category: "Roti", name: "Roti" }, { category: "Main Course", name: "Kadhai Paneer" }, { category: "Desserts", name: "Gulab Jamun" }, { category: "Dal", name: "Dal" }];
    const out = sortForMeal(items).map((i) => i.category);
    expect(out[0]).toBe("Main Course");
    expect(out[out.length - 1]).toBe("Drinks");
    expect(CATEGORY_ORDER[CATEGORY_ORDER.length - 1]).toBe("Drinks");
  });
});

describe("rating rules for a dated mess", () => {
  const rate = async (name: string, meal: string | null) => {
    const d = await dish(name);
    await as(ids.alice);
    return db.query("insert into reviews (user_id, place_id, dish_id, quality_rating, meal) values ($1,$2,$3,4,$4)", [ids.alice, d.place_id, d.id, meal]);
  };
  it("rejects a dish that is not on today's menu", async () => {
    await expect(rate("Egg Biryani", "lunch")).rejects.toThrow(/not on today/); // Monday's dish, today is Saturday
    await expect(rate("Thali", "lunch")).rejects.toThrow(/not on today/);       // old demo dish
  });
  it("rejects a dish in the wrong meal, and a missing meal", async () => {
    await expect(rate("Paneer Do Pyaza", "dinner")).rejects.toThrow(/not on today/);
    await expect(rate("Paneer Do Pyaza", null)).rejects.toThrow(/choose the meal/);
  });
  it("rejects a meal that has not started yet, accepts it after it starts", async () => {
    await expect(rate("Aloo Lasooni", "dinner")).rejects.toThrow(/not started/); // 13:00: dinner starts 20:00
    await expect(rate("Jhalmuri", "snacks")).rejects.toThrow(/not started/);
    await rate("Paneer Do Pyaza", "lunch"); // lunch started at 12:00
    await rate("Gujrati Poha", "breakfast"); // breakfast started at 07:30 and is rateable till the end of the day
    await admin();
    await freeze("2026-11-28 20:30:00");
    await rate("Aloo Lasooni", "dinner"); // now dinner has started
    await freeze("2026-11-28 13:00:00");
  });
  it("the next day everything changes: yesterday's dishes can no longer be rated", async () => {
    await admin();
    await freeze("2026-11-29 13:00:00"); // Sunday
    await expect(rate("Gobhi Gajar Matar", "lunch")).rejects.toThrow(/not on today/);
    await rate("Beetroot Chana", "lunch");
    await freeze("2026-11-28 13:00:00");
  });
  it("other places are unaffected (food points keep rating any dish)", async () => {
    await admin();
    const d = (await db.query<{ id: string; place_id: string }>("select d.id, d.place_id from dishes d join places p on p.id=d.place_id where p.slug='southern' and d.name='Masala Dosa'")).rows[0];
    await as(ids.alice);
    await db.query("insert into reviews (user_id, place_id, dish_id, quality_rating, meal) values ($1,$2,$3,5,'lunch')", [ids.alice, d.place_id, d.id]);
  });
  it("meal start times match the app", async () => {
    await admin();
    for (const m of MEALS) {
      const r = await db.query<{ s: number }>("select meal_start_minutes($1) as s", [m.key]);
      expect(r.rows[0].s, m.key).toBe(m.start);
    }
  });
});
