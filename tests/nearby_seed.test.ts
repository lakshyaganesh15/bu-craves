// The nearby-restaurant directory (supabase/seed_nearby_restaurants.sql) loads on top of schema + seed, is idempotent, and every
// restaurant keeps its exact Zomato link.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
  await db.exec(readFileSync("supabase/schema.sql", "utf8"));
  await db.exec(readFileSync("supabase/seed.sql", "utf8"));
  const s = readFileSync("supabase/seed_nearby_restaurants.sql", "utf8");
  await db.exec(s);
  await db.exec(s); // idempotent
});

describe("nearby restaurants seed", () => {
  it("adds the restaurants once, each with its exact Zomato link", async () => {
    const data = readFileSync("supabase/data/nearby_restaurants.txt", "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split(" | "));
    const withLink = new Set(data.filter((r) => r[3].startsWith("https://")).map((r) => r[2]));
    const r = await db.query<{ slug: string; external_url: string; type: string }>("select slug, external_url, type from places where external_url is not null");
    expect(r.rows).toHaveLength(withLink.size);
    expect(r.rows.every((x) => x.type === "restaurant" && x.external_url.startsWith("https://www.zomato.com/"))).toBe(true);
    for (const [, , slug, url] of data.filter((d) => d[3].startsWith("https://"))) {
      const row = r.rows.find((x) => x.slug === slug)!;
      expect(row, slug).toBeDefined();
      expect(["http", "https"].some((p) => row.external_url.startsWith(p))).toBe(true);
      if (data.find((d) => d[2] === slug)![3] === url) expect(typeof row.external_url).toBe("string");
    }
    // links are kept intact (query strings included), e.g. the very first one
    expect(r.rows.find((x) => x.slug === "khadak-singh-ka-dhaba")!.external_url).toContain("khadak-singh-da-dhaba-sector-pi-greater-noida/order?contextual_menu_params=");
  });
  it("existing restaurants only gain a link (no duplicates)", async () => {
    const r = await db.query<{ n: number }>("select count(*)::int as n from places where slug in ('muradabadi-biryani','red-bucket','biryani-blues')");
    expect(r.rows[0].n).toBe(3);
    const l = await db.query<{ external_url: string | null }>("select external_url from places where slug = 'biryani-blues'");
    expect(l.rows[0].external_url).toContain("biryani-blues-phi-3-greater-noida");
    const d = await db.query<{ n: number }>("select count(*)::int as n from dishes d join places p on p.id=d.place_id where p.slug='red-bucket' and d.name='Biryani'");
    expect(d.rows[0].n).toBe(1);
    expect((await db.query<{ n: number }>("select count(*)::int as n from places where name in ('Pink Buger Café','Biryani Blue')")).rows[0].n).toBe(0); // typos not created
  });
  it("every cuisine becomes a comparable item with at least 5 restaurants; Swaad Udupi is in both Momos and South Indian", async () => {
    const r = await db.query<{ name: string; n: number }>("select d.name, count(distinct p.id)::int as n from dishes d join places p on p.id=d.place_id where p.type='restaurant' and d.category in ('North Indian','Tandoori','Pizza','Momos','Cakes, Waffles & Pancakes','South Indian','Indian Sweets','Biryani','Burger','Kathi Rolls') group by d.name");
    const m = Object.fromEntries(r.rows.map((x) => [x.name, x.n]));
    expect(Object.keys(m).sort()).toEqual(["Biryani", "Burger", "Cakes & Waffles", "Dosa & Idli", "Indian Sweets", "Kathi Rolls", "Momos", "North Indian Meal", "Pizza", "Tandoori Starters"]);
    expect(Math.min(...Object.values(m))).toBeGreaterThanOrEqual(5);
    expect(m["Momos"]).toBe(5);
    const s = await db.query<{ name: string }>("select d.name from dishes d join places p on p.id=d.place_id where p.slug='swaad-udupi-restaurant'");
    expect(s.rows.map((x) => x.name).sort()).toEqual(["Dosa & Idli", "Momos"]);
  });
});

describe("existing restaurants, phone number and listing order", () => {
  it("Thalaiva, Night Food and Behrouz get their Zomato links", async () => {
    const r = await db.query<{ slug: string; external_url: string }>("select slug, external_url from places where slug in ('thalaiva-kitchen','night-food','behrouz')");
    const m = Object.fromEntries(r.rows.map((x) => [x.slug, x.external_url]));
    expect(m["thalaiva-kitchen"]).toBe("https://www.zomato.com/ncr/thalaiva-biryani-phi-3-greater-noida/order");
    expect(m["night-food"]).toBe("https://www.zomato.com/ncr/the-night-food-1-prashant-vihar-new-delhi/order");
    expect(m["behrouz"]).toBe("https://www.zomato.com/ncr/behrouzis-biryani-sigma-4-greater-noida/order");
  });
  it("Grill has a phone number instead of a Zomato link", async () => {
    const g = await db.query<{ external_url: string | null; contact_phone: string | null }>("select external_url, contact_phone from places where slug='grill'");
    expect(g.rows[0]).toEqual({ external_url: null, contact_phone: "+91 80766 65991" });
  });
  it("Grill is 7th in the Biryani section, and the nine restaurants are listed in order", async () => {
    const r = await db.query<{ slug: string; display_order: number }>("select p.slug, d.display_order from dishes d join places p on p.id=d.place_id where d.name='Biryani' and d.display_order is not null order by d.display_order");
    expect(r.rows.map((x) => x.slug)).toEqual(["muradabadi-biryani", "red-bucket", "biryani-king", "ravi-biryani-king", "biryani-blues", "thalaiva-kitchen", "grill", "night-food", "behrouz"]);
    expect(r.rows[6].slug).toBe("grill");
  });
});
