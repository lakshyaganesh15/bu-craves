// "Biryani" search against the real seed + reviews (PGlite): 7 restaurants, separate ratings, sorting works.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { filterAndSort, outletOptions, type ExploreRow } from "@/lib/explore";

let rows: ExploreRow[] = [];

beforeAll(async () => {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
  await db.exec(readFileSync("supabase/schema.sql", "utf8"));
  await db.exec(readFileSync("supabase/seed.sql", "utf8"));
  // 4 students; they rate some biryanis (inserted as the SQL-editor role, triggers still apply)
  const users: string[] = [];
  for (let i = 0; i < 4; i++) {
    const r = await db.query<{ id: string }>("insert into auth.users (email) values ($1) returning id", [`s${i}@bennett.edu.in`]);
    users.push(r.rows[0].id);
  }
  const dish = async (slug: string) =>
    (await db.query<{ id: string; place_id: string }>(
      "select d.id, d.place_id from dishes d join places p on p.id=d.place_id where p.slug=$1 and d.category='Biryani'", [slug])).rows[0];
  const rate = async (slug: string, u: number, q: number, d: number) => {
    const x = await dish(slug);
    await db.query("insert into reviews (user_id,place_id,dish_id,quality_rating,delivery_rating) values ($1,$2,$3,$4,$5)", [users[u], x.place_id, x.id, q, d]);
  };
  // Behrouz: great food, slow delivery (4 reviews). Grill: ok food, fast delivery (3). Biryani Blues: 1 review.
  for (let u = 0; u < 4; u++) await rate("behrouz", u, 5, 2);
  for (let u = 0; u < 3; u++) await rate("grill", u, 3, 5);
  await rate("biryani-blues", 0, 5, 5);

  const res = await db.query<any>(`
    select d.id, d.name, d.category, d.price_inr, d.food_pref, d.verified, p.slug, p.name as pname, p.type,
           s.review_count, s.avg_quality, s.avg_delivery, s.delivery_count, s.never_again_count
      from dishes d join places p on p.id=d.place_id join dish_stats s on s.dish_id=d.id`);
  rows = res.rows.map((r) => ({
    dishId: r.id, dishName: r.name, category: r.category, price: r.price_inr == null ? null : Number(r.price_inr), priceNote: null, foodPref: r.food_pref, verified: r.verified,
    placeSlug: r.slug, placeName: r.pname, placeType: r.type, reviewCount: r.review_count,
    avgQuality: r.avg_quality == null ? null : Number(r.avg_quality), avgDelivery: r.avg_delivery == null ? null : Number(r.avg_delivery),
    deliveryCount: r.delivery_count, neverAgainCount: r.never_again_count,
  }));
});

const F = { category: "all", pref: "all", ptype: "all" } as const;

describe("Explore: Biryani", () => {
  it("shows exactly the 7 restaurants, unrated ones as null (never 0)", () => {
    const r = filterAndSort(rows, "Biryani", F, "quality", 3);
    expect(r).toHaveLength(7);
    expect(new Set(r.map((x) => x.placeType))).toEqual(new Set(["restaurant"]));
    const night = r.find((x) => x.placeSlug === "night-food")!;
    expect(night.avgQuality).toBeNull();
    expect(night.reviewCount).toBe(0);
  });
  it("keeps quality and delivery separate", () => {
    const r = filterAndSort(rows, "biryani", F, "quality", 3);
    const behrouz = r.find((x) => x.placeSlug === "behrouz")!, grill = r.find((x) => x.placeSlug === "grill")!;
    expect([behrouz.avgQuality, behrouz.avgDelivery]).toEqual([5, 2]);
    expect([grill.avgQuality, grill.avgDelivery]).toEqual([3, 5]);
  });
  it("sorts: best quality / best delivery / most reviewed", () => {
    const q = filterAndSort(rows, "Biryani", F, "quality", 3).map((x) => x.placeSlug);
    expect(q.slice(0, 3)).toEqual(["behrouz", "grill", "biryani-blues"]); // ranked(4,3 reviews) before limited(1), unrated last
    const d = filterAndSort(rows, "Biryani", F, "delivery", 3).map((x) => x.placeSlug);
    expect(d.slice(0, 3)).toEqual(["grill", "behrouz", "biryani-blues"]);
    const n = filterAndSort(rows, "Biryani", F, "reviews", 3).map((x) => x.placeSlug);
    expect(n.slice(0, 3)).toEqual(["behrouz", "grill", "biryani-blues"]);
  });
  it("search by category or place works and filters apply", () => {
    expect(filterAndSort(rows, "thali", F, "quality", 3).map((x) => x.dishName)).toEqual(["Thali", "Thali"]);
    expect(filterAndSort(rows, "", { ...F, pref: "non_veg" }, "quality", 3).map((x) => x.dishName)).toEqual(["Chicken Kathi Roll"]);
    expect(filterAndSort(rows, "Biryani", { ...F, category: "Rolls" }, "quality", 3)).toHaveLength(0);
  });
});

describe("Explore: outlet filter", () => {
  it("one outlet + one dish type works, and does not touch the other outlets", () => {
    const rows = [
      { ...mkRow("a", "Cold Coffee", "Drinks", "b2b", "B2B", "food_point") },
      { ...mkRow("b", "Biryani", "Main", "b2b", "B2B", "food_point") },
      { ...mkRow("c", "Mojito", "Drinks", "quench", "Quench", "food_point") },
      { ...mkRow("d", "Dal", "Main", "gobble-mess", "Gobble Mess", "mess") },
    ];
    expect(filterAndSort(rows, "", { ...F, place: "b2b", category: "Drinks" }, "quality", 3).map((r) => r.dishName)).toEqual(["Cold Coffee"]);
    expect(filterAndSort(rows, "", { ...F, place: "b2b" }, "quality", 3)).toHaveLength(2);
    expect(filterAndSort(rows, "", { ...F, category: "Drinks" }, "quality", 3)).toHaveLength(2);
    expect(filterAndSort(rows, "", { ...F, place: "all" }, "quality", 3)).toHaveLength(4);
    expect(outletOptions(rows).map((g) => [g.label, g.outlets.map((o) => o.name)])).toEqual([["Campus mess", ["Gobble Mess"]], ["Campus food points", ["B2B", "Quench"]]]);
  });
});
function mkRow(id: string, dishName: string, category: string, placeSlug: string, placeName: string, placeType: "mess" | "food_point" | "restaurant"): ExploreRow {
  return { dishId: id, dishName, category, price: 100, priceNote: null, foodPref: "veg", verified: false, placeSlug, placeName, placeType, reviewCount: 1, avgQuality: 5, avgDelivery: null, deliveryCount: 0, neverAgainCount: 0 };
}

describe("Explore: budget filter", () => {
  it("keeps dishes at or under the budget and drops unpriced ones", () => {
    const rows = [mkRow("a", "Shake", "Drinks", "b2b", "B2B", "food_point"), { ...mkRow("b", "Thali", "Main", "b2b", "B2B", "food_point"), price: 250 }, { ...mkRow("c", "Mystery", "Main", "b2b", "B2B", "food_point"), price: null }];
    expect(filterAndSort(rows, "", { ...F, maxPrice: 100 }, "quality", 3).map((r) => r.dishName)).toEqual(["Shake"]);
    expect(filterAndSort(rows, "", { ...F, maxPrice: 250 }, "quality", 3)).toHaveLength(2);
    expect(filterAndSort(rows, "", { ...F, maxPrice: null }, "quality", 3)).toHaveLength(3);
    expect(filterAndSort(rows, "", { ...F, place: "b2b", category: "Drinks", maxPrice: 100 }, "quality", 3)).toHaveLength(1);
  });
});
