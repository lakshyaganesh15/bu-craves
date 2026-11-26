// Feature 1: weekly menu, meal, problem tags. DB rules (PGlite) + validation + AI stats.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { TAGS, cleanTags, isDeliveryTag } from "@/lib/tags";
import { validateReview } from "@/lib/validation";
import { computeReportStats } from "@/lib/ai/stats";
import { currentMealIST, nextMealIST, servingNowIST, weekdayIST } from "@/lib/menu";

const schema = readFileSync("supabase/schema.sql", "utf8");
const seed = readFileSync("supabase/seed.sql", "utf8");
let db: PGlite;
const ids: Record<string, string> = {};

async function as(uid: string | null) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid ?? ""]);
  if (uid) await db.exec("set role authenticated"); else await db.exec("set role anon");
}
const admin = async () => { await db.exec("reset role"); await db.query("select set_config('request.jwt.claim.sub', '', false)"); };
const dish = async (slug: string, name: string) => {
  await admin();
  return (await db.query<{ id: string; place_id: string }>(
    "select d.id, d.place_id from dishes d join places p on p.id=d.place_id where p.slug=$1 and d.name=$2", [slug, name])).rows[0];
};

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
  await db.exec(schema); await db.exec(seed);
  await db.exec(`grant usage on schema public to anon, authenticated; grant all on all tables in schema public to anon, authenticated;
    grant execute on all functions in schema public to authenticated;`);
  for (const [k, e] of [["a", "a@bennett.edu.in"], ["root", "root@bennett.edu.in"]]) {
    ids[k] = (await db.query<{ id: string }>("insert into auth.users (email) values ($1) returning id", [e])).rows[0].id;
  }
  await db.query("update profiles set role='admin' where id=$1", [ids.root]);
});

describe("tags stay in sync between code and database", () => {
  it("every code tag is allowed by the DB constraint and vice-versa", () => {
    const m = /tags <@ array\[([^\]]+)\]/.exec(schema)!;
    const dbTags = [...m[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]).sort();
    expect(dbTags).toEqual(TAGS.map((t) => t.key).sort());
  });
  it("delivery tags in the DB guard match the code's delivery tags", () => {
    const m = /new\.tags && array\[([^\]]+)\]/.exec(schema)!;
    const dbDel = [...m[1].matchAll(/'([a-z_]+)'/g)].map((x) => x[1]).sort();
    expect(dbDel).toEqual(TAGS.filter((t) => isDeliveryTag(t.key)).map((t) => t.key).sort());
  });
});

describe("validation", () => {
  const ids2 = { placeId: "11111111-1111-4111-8111-111111111111", dishId: "22222222-2222-4222-8222-222222222222" };
  it("accepts tags/meal for mess, rejects delivery tags and meal for restaurants", () => {
    const ok = validateReview({ ...ids2, quality: 2, tags: ["too_spicy", "cold", "cold"], meal: "breakfast" }, "mess");
    expect("value" in ok && ok.value.tags).toEqual(["cold", "too_spicy"]);
    expect("value" in ok && ok.value.meal).toBe("breakfast");
    expect("error" in validateReview({ ...ids2, quality: 2, tags: ["late_delivery"] }, "mess")).toBe(true);
    const r = validateReview({ ...ids2, quality: 4, delivery: 3, tags: ["late_delivery"], meal: "lunch" }, "restaurant");
    expect("value" in r && r.value.meal === null && r.value.tags[0] === "late_delivery").toBe(true);
  });
  it("rejects unknown tags, more than 5 tags and bad meals", () => {
    expect(cleanTags(["nope"], "mess")).toBeNull();
    expect(cleanTags(TAGS.slice(0, 6).map((t) => t.key), "mess")).toBeNull();
    expect("error" in validateReview({ ...ids2, quality: 3, meal: "brunch" }, "mess")).toBe(true);
  });
});

describe("database rules", () => {
  it("stores meal + tags, rejects invalid ones (even via the API)", async () => {
    const d = await dish("gobble-mess", "Paneer Sabzi");
    await as(ids.a);
    await db.query(`insert into reviews (user_id,place_id,dish_id,quality_rating,meal,tags,comment)
      values ($1,$2,$3,2,'breakfast','{too_spicy,artificial_taste,too_spicy}','paneer felt artificial')`, [ids.a, d.place_id, d.id]);
    const row = (await db.query<any>("select meal, tags from public_reviews where dish_id=$1", [d.id])).rows[0];
    expect(row.meal).toBe("breakfast");
    expect(row.tags).toEqual(["artificial_taste", "too_spicy"]); // de-duplicated + sorted
    const d2 = await dish("gobble-mess", "Dal");
    await expect(db.query("insert into reviews (user_id,place_id,dish_id,quality_rating,tags) values ($1,$2,$3,3,'{made_up}')", [ids.a, d2.place_id, d2.id])).rejects.toThrow();
    await expect(db.query("insert into reviews (user_id,place_id,dish_id,quality_rating,tags) values ($1,$2,$3,3,'{late_delivery}')", [ids.a, d2.place_id, d2.id])).rejects.toThrow(/restaurants/);
    await expect(db.query("insert into reviews (user_id,place_id,dish_id,quality_rating,meal) values ($1,$2,$3,3,'brunch')", [ids.a, d2.place_id, d2.id])).rejects.toThrow();
    await expect(db.query("insert into reviews (user_id,place_id,dish_id,quality_rating,tags) values ($1,$2,$3,3,'{bland,stale,cold,tasty,fresh,too_oily}')", [ids.a, d2.place_id, d2.id])).rejects.toThrow();
    const r = await dish("behrouz", "Biryani");
    await expect(db.query("insert into reviews (user_id,place_id,dish_id,quality_rating,delivery_rating,meal) values ($1,$2,$3,4,4,'lunch')", [ids.a, r.place_id, r.id])).rejects.toThrow(/Meal/);
    await db.query("insert into reviews (user_id,place_id,dish_id,quality_rating,delivery_rating,tags) values ($1,$2,$3,3,2,'{late_delivery,cold_on_arrival}')", [ids.a, r.place_id, r.id]);
  });
  it("tag stats view counts tags per dish", async () => {
    await as(null);
    const rows = (await db.query<any>("select tag, uses from dish_tag_stats order by tag")).rows;
    expect(rows.map((x: any) => x.tag)).toEqual(["artificial_taste", "cold_on_arrival", "late_delivery", "too_spicy"]);
    expect(rows.every((x: any) => x.uses === 1)).toBe(true);
  });
  it("AI feed carries meal and tags but still no user ids", async () => {
    const d = await dish("gobble-mess", "Paneer Sabzi");
    await as(ids.a);
    const r = (await db.query<any>("select * from place_reviews_for_ai($1, now() - interval '7 days')", [d.place_id])).rows[0];
    expect(r.meal).toBe("breakfast");
    expect(r.tags).toContain("too_spicy");
    expect(Object.keys(r)).not.toContain("user_id");
  });
  it("menu: public read, only admin writes, dish must belong to the place", async () => {
    const d = await dish("gobble-mess", "Thali");
    const other = await dish("paid-mess", "Thali");
    await as(ids.a);
    await expect(db.query("insert into menu_items (place_id,dish_id,weekday,meal) values ($1,$2,1,'lunch')", [d.place_id, d.id])).rejects.toThrow();
    await as(ids.root);
    await db.query("insert into menu_items (place_id,dish_id,weekday,meal) values ($1,$2,1,'lunch'),($1,$2,1,'dinner')", [d.place_id, d.id]);
    await expect(db.query("insert into menu_items (place_id,dish_id,weekday,meal) values ($1,$2,1,'lunch')", [d.place_id, d.id])).rejects.toThrow(/unique|duplicate/i);
    await expect(db.query("insert into menu_items (place_id,dish_id,weekday,meal) values ($1,$2,2,'lunch')", [d.place_id, other.id])).rejects.toThrow(/belong/);
    await expect(db.query("insert into menu_items (place_id,dish_id,weekday,meal) values ($1,$2,8,'lunch')", [d.place_id, d.id])).rejects.toThrow();
    await as(null);
    expect((await db.query("select 1 from menu_items")).rows).toHaveLength(2);
  });
});

describe("AI statistics include tags and meals", () => {
  it("counts tags and per-meal averages from rows", () => {
    const rows = [
      { dish_id: "a", dish_name: "Pav Bhaji", quality_rating: 2, delivery_rating: null, never_again: false, comment: "spicy", created_at: "", meal: "breakfast", tags: ["too_spicy", "poor_quality"] },
      { dish_id: "a", dish_name: "Pav Bhaji", quality_rating: 1, delivery_rating: null, never_again: true, comment: null, created_at: "", meal: "breakfast", tags: ["too_spicy"] },
      { dish_id: "b", dish_name: "Poha", quality_rating: 5, delivery_rating: null, never_again: false, comment: null, created_at: "", meal: "lunch", tags: ["tasty"] },
    ];
    const s = computeReportStats(rows, 7);
    expect(s.tags[0]).toMatchObject({ tag: "too_spicy", uses: 2, negative: true, label: "Too spicy" });
    expect(s.tags.find((t) => t.tag === "tasty")?.negative).toBe(false);
    expect(s.meals).toEqual([{ meal: "breakfast", label: "Breakfast", reviewCount: 2, avgQuality: 1.5 }, { meal: "lunch", label: "Lunch", reviewCount: 1, avgQuality: 5 }]);
  });
});

describe("meal/weekday helpers use India time and the real mess timings", () => {
  const ist = (h: number, m = 0) => new Date(Date.UTC(2026, 10, 23, h, m) - 5.5 * 3600e3); // Monday 23 Nov 2026, IST clock time
  it("maps UTC instants to the IST weekday", () => {
    expect(weekdayIST(new Date("2026-11-22T19:00:00Z"))).toBe(1); // Sunday 19:00Z = Monday 00:30 IST
  });
  it("serving-now follows the official windows", () => {
    expect(servingNowIST(ist(8))).toBe("breakfast");
    expect(servingNowIST(ist(7, 29))).toBeNull();
    expect(servingNowIST(ist(13))).toBe("lunch");
    expect(servingNowIST(ist(17, 30))).toBe("snacks");
    expect(servingNowIST(ist(21))).toBe("dinner");
    expect(servingNowIST(ist(10))).toBeNull();
    expect(servingNowIST(ist(22))).toBeNull();
  });
  it("default rating meal = serving, else last finished (breakfast before the first meal)", () => {
    expect(currentMealIST(ist(8))).toBe("breakfast");
    expect(currentMealIST(ist(10, 30))).toBe("breakfast");
    expect(currentMealIST(ist(16))).toBe("lunch");
    expect(currentMealIST(ist(19))).toBe("snacks");
    expect(currentMealIST(ist(23))).toBe("dinner");
    expect(currentMealIST(ist(6))).toBe("breakfast");
  });
  it("next meal = serving, else the next one today, else dinner", () => {
    expect(nextMealIST(ist(8))).toBe("breakfast");
    expect(nextMealIST(ist(10))).toBe("lunch");
    expect(nextMealIST(ist(16))).toBe("snacks");
    expect(nextMealIST(ist(19))).toBe("dinner");
    expect(nextMealIST(ist(23))).toBe("dinner");
  });
});
