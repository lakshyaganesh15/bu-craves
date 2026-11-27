// Outlet menus (supabase/seed_outlet_menus.sql) load cleanly on top of schema + seed, idempotently.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { artKey } from "@/components/art/DishArt";

let db: PGlite;
const dish = async (slug: string, name: string) =>
  (await db.query<any>("select d.* from dishes d join places p on p.id=d.place_id where p.slug=$1 and d.name=$2", [slug, name])).rows[0];
const active = async (slug: string) =>
  (await db.query<{ n: number }>("select count(*)::int as n from dishes d join places p on p.id=d.place_id where p.slug=$1 and d.active", [slug])).rows[0].n;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
  await db.exec(readFileSync("supabase/schema.sql", "utf8"));
  await db.exec(readFileSync("supabase/seed.sql", "utf8"));
  const menus = readFileSync("supabase/seed_outlet_menus.sql", "utf8");
  await db.exec(menus);
  await db.exec(menus); // idempotent
});

describe("outlet menus seed", () => {
  it("loads the expected number of dishes per outlet", async () => {
    expect(await active("snapeatz")).toBe(136);
    expect(await active("kathi")).toBe(171);
    expect(await active("paid-mess")).toBe(133);
    expect(await active("b2b")).toBe(74);
    expect(await active("quench")).toBe(59);
    expect(await active("southern")).toBe(37);
    expect(await active("house-of-chow")).toBe(160);
    expect(await active("gobble-mess")).toBe(5); // demo menu is a separate file
  });
  it("reads prices and size notes from the boards", async () => {
    expect(Number((await dish("southern", "Masala Dosa")).price_inr)).toBe(80);
    expect(Number((await dish("southern", "Idli Sambar")).price_inr)).toBe(70);
    expect(Number((await dish("snapeatz", "Veg Kathi Roll")).price_inr)).toBe(99);
    const b = await dish("paid-mess", "Handi Chicken Dum Biryani");
    expect(Number(b.price_inr)).toBe(320);
    expect(b.price_note).toBe("Half ₹180");
    expect(Number((await dish("quench", "Banana Shake")).price_inr)).toBe(60);
    expect(Number((await dish("quench", "Maharaja Burger")).price_inr)).toBe(120);
    const f = await dish("house-of-chow", "Veg Fried Rice");
    expect([Number(f.price_inr), f.price_note]).toEqual([140, "Half ₹100"]);
    expect(Number((await dish("house-of-chow", "Mexican King Burger")).price_inr)).toBe(99);
    expect((await dish("b2b", "Egg Roll")).price_inr).toBeNull(); // hidden by glare: left empty, not guessed
  });
  it("retires the first seed's placeholders and renames Kathi / Paid Mess / B2B", async () => {
    for (const [slug, name] of [["quench", "Sample item - edit me"], ["snapeatz", "Sample item - edit me"], ["b2b", "Sample item - edit me"], ["paid-mess", "Thali"], ["kathi", "Chicken Kathi Roll"], ["house-of-chow", "Veg Noodles"]]) {
      expect((await dish(slug, name)).active).toBe(false);
    }
    const d = (await db.query<{ slug: string; description: string }>("select slug, description from places where slug in ('kathi','paid-mess','b2b') order by slug")).rows;
    expect(d.map((x) => x.description)).toEqual(["Bukhara 2 Beijing", "Infinity Kitchens", "Calcutta's Chef"]);
  });
  it("classifies diet carefully", async () => {
    expect((await dish("snapeatz", "Chicken Burger")).food_pref).toBe("non_veg");
    expect((await dish("snapeatz", "Egg & Mayo Burger")).food_pref).toBe("egg");
    expect((await dish("snapeatz", "Paneer Tikka Sandwich")).food_pref).toBe("veg");
    expect((await dish("snapeatz", "Pasta - Veg & Chicken")).food_pref).toBe("unspecified");
    expect((await dish("kathi", "Black Forest Cake")).food_pref).toBe("unspecified"); // may contain egg: not assumed
    expect((await dish("paid-mess", "Butter Chicken")).food_pref).toBe("non_veg");
    expect((await dish("house-of-chow", "Veg Mutton Seekh Kebab")).food_pref).toBe("veg"); // soya "mock meat", sold as veg
    expect((await dish("house-of-chow", "Non Veg Manchurian")).food_pref).toBe("non_veg");
    expect((await dish("house-of-chow", "Chicken Fried Rice")).food_pref).toBe("non_veg");
  });
  it("keeps everything unverified, no reviews, no negative prices", async () => {
    expect((await db.query("select 1 from dishes where verified")).rows).toHaveLength(0);
    expect((await db.query("select 1 from dishes where price_inr < 0")).rows).toHaveLength(0);
    expect((await db.query("select 1 from reviews")).rows).toHaveLength(0);
  });
});

describe("dish artwork picks a fitting illustration", () => {
  it("maps categories and names", () => {
    const cases: [string, string, string][] = [
      ["Momos", "Veg Momos", "momos"], ["Burger", "Veg Burger", "burger"], ["Drinks", "Cold Coffee", "drink"], ["Drinks", "Hot Chocolate", "drink"],
      ["Biryani", "Veg Biryani", "biryani"], ["Desserts", "Gulab Jamun", "dessert"], ["Cakes", "Red Velvet Cake", "dessert"],
      ["Tandoori", "Chicken Tikka", "tandoori"], ["Sandwich", "Veg Sandwich", "sandwich"], ["Pasta", "Red Pasta", "pasta"],
      ["Chinese", "Veg Hakka Noodles", "noodles"], ["Rolls", "Veg Kathi Roll", "roll"], ["South Indian", "Masala Dosa", "dosa"],
      ["Main Course", "Paneer Lababdar", "sabzi"], ["Roti", "Butter Naan", "roti"], ["Mini Meal", "Dal Makhani (Mini Meal)", "thali"],
      ["Snacks", "Aloo Samosa", "snack"], ["Soup", "Tomato Soup", "soup"], ["Other", "Sample item - edit me", "plate"],
    ];
    for (const [c, n, want] of cases) expect(artKey(c, n), `${c}/${n}`).toBe(want);
  });
});
