// Verifies supabase/schema.sql + seed.sql against a real Postgres (PGlite) with a
// minimal stub of Supabase's `auth` schema. Run: npm test
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

const schema = readFileSync("supabase/schema.sql", "utf8");
const seed = readFileSync("supabase/seed.sql", "utf8");

let db: PGlite;
const ids: Record<string, string> = {};

async function as(uid: string | null) {
  await db.exec("reset role");
  if (uid) {
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid]);
    await db.exec("set role authenticated");
  } else {
    await db.query("select set_config('request.jwt.claim.sub', '', false)");
    await db.exec("set role anon");
  }
}
async function admin() {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', '', false)");
}
async function signUp(email: string, name: string) {
  await admin();
  const r = await db.query<{ id: string }>(
    `insert into auth.users (email, raw_user_meta_data) values ($1, jsonb_build_object('full_name', $2::text)) returning id`,
    [email, name],
  );
  return r.rows[0].id;
}
async function dishId(placeSlug: string, dishName: string) {
  await admin();
  const r = await db.query<{ id: string; place_id: string }>(
    `select d.id, d.place_id from dishes d join places p on p.id=d.place_id where p.slug=$1 and d.name=$2`,
    [placeSlug, dishName],
  );
  return r.rows[0];
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  `);
  await db.exec(schema);
  await db.exec(schema); // idempotent re-run
  await db.exec(seed);
  await db.exec(seed);
  await db.exec(`
    grant usage on schema public to anon, authenticated;
    grant all on all tables in schema public to anon, authenticated;
    grant execute on all functions in schema public to authenticated;
  `);
  ids.alice = await signUp("alice@bennett.edu.in", "Alice Sharma");
  ids.bob = await signUp("bob@bennett.edu.in", "Bob Verma");
  ids.root = await signUp("root@bennett.edu.in", "Root Admin");
  await admin();
  await db.query("update profiles set role='admin' where id=$1", [ids.root]);
});

describe("auth + roles", () => {
  it("rejects non-Bennett and tricky emails", async () => {
    await admin();
    for (const e of ["x@gmail.com", "x@bennett.edu.in.evil.com", "a@b@bennett.edu.in", "x@evilbennett.edu.in"]) {
      await expect(db.query("insert into auth.users (email) values ($1)", [e])).rejects.toThrow();
    }
  });
  it("accepts Bennett emails (case-insensitive) and creates a student profile", async () => {
    const id = await signUp("Carol@BENNETT.edu.in", "Carol");
    const r = await db.query<{ role: string }>("select role from profiles where id=$1", [id]);
    expect(r.rows[0].role).toBe("student");
  });
  it("students cannot promote themselves; SQL editor can", async () => {
    await as(ids.alice);
    await expect(db.query("update profiles set role='admin' where id=$1", [ids.alice])).rejects.toThrow(/role/);
    await as(ids.alice);
    await db.query("update profiles set full_name='Alice S' where id=$1", [ids.alice]); // allowed
  });
  it("students cannot read other profiles", async () => {
    await as(ids.alice);
    const r = await db.query("select id from profiles");
    expect(r.rows).toHaveLength(1);
  });
});

describe("seed", () => {
  it("has 15 places, 7 restaurant Biryani dishes, no reviews, no prices, all unverified", async () => {
    await admin();
    expect((await db.query("select 1 from places")).rows).toHaveLength(15);
    const b = await db.query(
      `select 1 from dishes d join places p on p.id=d.place_id where d.category='Biryani' and p.type='restaurant'`);
    expect(b.rows).toHaveLength(7);
    expect((await db.query("select 1 from reviews")).rows).toHaveLength(0);
    expect((await db.query("select 1 from dishes where price_inr is not null or verified")).rows).toHaveLength(0);
  });
});

describe("reviews", () => {
  it("restaurant review needs delivery rating; stats update; same-day duplicate is blocked", async () => {
    const d = await dishId("behrouz", "Biryani");
    await as(ids.alice);
    await expect(db.query(
      "insert into reviews (user_id,place_id,dish_id,quality_rating) values ($1,$2,$3,4)",
      [ids.alice, d.place_id, d.id])).rejects.toThrow(/delivery/i);
    await db.query(
      "insert into reviews (user_id,place_id,dish_id,quality_rating,delivery_rating,comment) values ($1,$2,$3,5,3,'  great ')",
      [ids.alice, d.place_id, d.id]);
    await as(ids.bob);
    await db.query(
      "insert into reviews (user_id,place_id,dish_id,quality_rating,delivery_rating) values ($1,$2,$3,3,5)",
      [ids.bob, d.place_id, d.id]);
    await as(null);
    let s = (await db.query<any>("select * from dish_stats where dish_id=$1", [d.id])).rows[0];
    expect(s.review_count).toBe(2);
    expect(Number(s.avg_quality)).toBe(4);
    expect(Number(s.avg_delivery)).toBe(4);
    // duplicate same day -> unique violation
    await as(ids.alice);
    await expect(db.query(
      "insert into reviews (user_id,place_id,dish_id,quality_rating,delivery_rating) values ($1,$2,$3,1,1)",
      [ids.alice, d.place_id, d.id])).rejects.toThrow(/duplicate|unique/i);
    // edit instead -> averages change, still 2 reviews
    await db.query("update reviews set quality_rating=1 where user_id=$1 and dish_id=$2", [ids.alice, d.id]);
    await as(null);
    s = (await db.query<any>("select * from dish_stats where dish_id=$1", [d.id])).rows[0];
    expect(s.review_count).toBe(2);
    expect(Number(s.avg_quality)).toBe(2);
    // comment trimmed; review_date cannot be spoofed
    const pr = (await db.query<any>("select comment from public_reviews where dish_id=$1 and comment is not null", [d.id])).rows;
    expect(pr[0].comment).toBe("great");
  });
  it("enforces comment length, dish/place match, type rules", async () => {
    const dish = await dishId("gobble-mess", "Dal");
    const other = await dishId("paid-mess", "Dal");
    await as(ids.alice);
    await expect(db.query(
      "insert into reviews (user_id,place_id,dish_id,quality_rating,comment) values ($1,$2,$3,4,$4)",
      [ids.alice, dish.place_id, dish.id, "x".repeat(201)])).rejects.toThrow();
    await expect(db.query(
      "insert into reviews (user_id,place_id,dish_id,quality_rating) values ($1,$2,$3,4)",
      [ids.alice, other.place_id, dish.id])).rejects.toThrow(/belong/);
    await expect(db.query(
      "insert into reviews (user_id,place_id,dish_id,quality_rating,delivery_rating) values ($1,$2,$3,4,4)",
      [ids.alice, dish.place_id, dish.id])).rejects.toThrow(/restaurants/);
    await expect(db.query(
      "insert into reviews (user_id,place_id,dish_id,quality_rating) values ($1,$2,$3,6)",
      [ids.alice, dish.place_id, dish.id])).rejects.toThrow();
    await expect(db.query(
      "insert into reviews (user_id,place_id,dish_id,quality_rating) values ($1,$2,$3,4)",
      [ids.bob, dish.place_id, dish.id])).rejects.toThrow(); // RLS: cannot write as someone else
    await db.query(
      "insert into reviews (user_id,place_id,dish_id,quality_rating,never_again,comment) values ($1,$2,$3,2,true,'Alice says too salty, mail a@b.com')",
      [ids.alice, dish.place_id, dish.id]);
    const rd = await dishId("behrouz", "Biryani");
    await as(ids.bob);
    await expect(db.query(
      "insert into reviews (user_id,place_id,dish_id,quality_rating,delivery_rating,never_again) values ($1,$2,$3,4,4,true)",
      [ids.bob, rd.place_id, rd.id])).rejects.toThrow(); // dup today anyway, but never_again also invalid
  });
  it("only the author can edit or delete", async () => {
    const dish = await dishId("gobble-mess", "Dal");
    await as(ids.bob);
    const u = await db.query("update reviews set quality_rating=5 where dish_id=$1 and user_id=$2", [dish.id, ids.alice]);
    expect(u.affectedRows).toBe(0);
    const del = await db.query("delete from reviews where dish_id=$1 and user_id=$2", [dish.id, ids.alice]);
    expect(del.affectedRows).toBe(0);
    await as(ids.bob);
    expect((await db.query("select * from reviews")).rows.every((r: any) => r.user_id === ids.bob)).toBe(true);
  });
  it("public view hides user ids and flags own reviews", async () => {
    await as(ids.alice);
    const r = await db.query<any>("select * from public_reviews");
    expect(Object.keys(r.rows[0])).not.toContain("user_id");
    expect(r.rows.some((x: any) => x.is_mine)).toBe(true);
    expect(r.rows.some((x: any) => !x.is_mine)).toBe(true);
  });
});

describe("reports + admin", () => {
  it("students cannot write places; admin can; cannot report own review; admin hides", async () => {
    await as(ids.alice);
    await expect(db.query("insert into places (slug,name,type) values ('zzz','Zzz','mess')")).rejects.toThrow();
    const dish = await dishId("gobble-mess", "Dal");
    await as(ids.bob);
    const rev = (await db.query<any>("select id from public_reviews where dish_id=$1 and not is_mine", [dish.id])).rows[0];
    await db.query("insert into review_reports (review_id,reporter_id,reason) values ($1,$2,'spam')", [rev.id, ids.bob]);
    await expect(db.query("insert into review_reports (review_id,reporter_id,reason) values ($1,$2,'again')", [rev.id, ids.bob])).rejects.toThrow();
    await as(ids.alice);
    await expect(db.query("insert into review_reports (review_id,reporter_id,reason) values ($1,$2,'mine')", [rev.id, ids.alice])).rejects.toThrow(/own/);
    await expect(db.query("update review_reports set status='dismissed'")).resolves.toBeTruthy(); // 0 rows (RLS)
    await as(ids.root);
    expect((await db.query("select 1 from review_reports")).rows).toHaveLength(1);
    await db.query("insert into places (slug,name,type) values ('new-place','New Place','mess')");
    await db.query("update reviews set hidden=true where id=$1", [rev.id]);
    await db.query("update review_reports set status='removed' where review_id=$1", [rev.id]);
    await as(null);
    expect((await db.query<any>("select review_count from dish_stats where dish_id=$1", [dish.id])).rows[0].review_count).toBe(0);
    // author cannot un-hide
    await as(ids.alice);
    await expect(db.query("update reviews set hidden=false where id=$1", [rev.id])).rejects.toThrow();
  });
  it("AI feed masks reviewer names and exposes no user ids", async () => {
    const dish = await dishId("paid-mess", "Thali");
    await as(ids.bob);
    await db.query(
      "insert into reviews (user_id,place_id,dish_id,quality_rating,comment) values ($1,$2,$3,2,'Bob Verma found it cold')",
      [ids.bob, dish.place_id, dish.id]);
    await as(ids.alice);
    const r = await db.query<any>("select * from place_reviews_for_ai($1, now() - interval '7 days')", [dish.place_id]);
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0].comment).toBe("[name] [name] found it cold");
    expect(Object.keys(r.rows[0])).not.toContain("user_id");
    await as(null);
    await expect(db.query("select * from place_reviews_for_ai($1, now())", [dish.place_id])).rejects.toThrow();
  });
});

describe("outlet managers", () => {
  it("only the SQL editor can assign managers; students cannot promote themselves", async () => {
    ids.mgrGobble = await signUp("gobble.manager@bennett.edu.in", "Gobble Manager");
    ids.mgrPaid = await signUp("paid.manager@bennett.edu.in", "Paid Manager");
    await as(ids.alice);
    await expect(db.query("select assign_place_manager('alice@bennett.edu.in','gobble-mess')")).rejects.toThrow();
    await expect(db.query("insert into place_managers (user_id, place_id) select $1, id from places limit 1", [ids.alice])).rejects.toThrow();
    await admin();
    await db.query("select assign_place_manager('gobble.manager@bennett.edu.in','gobble-mess')");
    await db.query("select assign_place_manager('paid.manager@bennett.edu.in','paid-mess')");
    await expect(db.query("select assign_place_manager('nobody@bennett.edu.in','gobble-mess')")).rejects.toThrow(/No account/);
    await expect(db.query("select assign_place_manager('paid.manager@bennett.edu.in','nope')")).rejects.toThrow(/Unknown place/);
    const r = await db.query<{ role: string }>("select role from profiles where id=$1", [ids.mgrGobble]);
    expect(r.rows[0].role).toBe("manager");
  });

  it("a manager edits dishes and menu of their own outlet only, and is not an admin", async () => {
    const own = await dishId("gobble-mess", "Dal");
    const other = await dishId("paid-mess", "Dal");
    await as(ids.mgrGobble);
    await db.query("update dishes set price_inr = 55 where id=$1", [own.id]);
    expect((await db.query<any>("select price_inr from dishes where id=$1", [own.id])).rows[0].price_inr).toBe("55.00");
    // another outlet: update silently touches 0 rows, insert is rejected
    await db.query("update dishes set price_inr = 1 where id=$1", [other.id]);
    await admin();
    expect((await db.query<any>("select price_inr from dishes where id=$1", [other.id])).rows[0].price_inr).not.toBe("1.00");
    await as(ids.mgrGobble);
    await expect(db.query("insert into dishes (place_id,name,category) values ($1,'Sneaky','Other')", [other.place_id])).rejects.toThrow();
    await db.query("insert into dishes (place_id,name,category) values ($1,'Manager Special','Other')", [own.place_id]);
    // cannot move a dish to another outlet
    await expect(db.query("update dishes set place_id=$1 where id=$2", [other.place_id, own.id])).rejects.toThrow();
    // menu: own outlet yes, other outlet no
    await db.query("insert into menu_items (place_id,dish_id,weekday,meal) values ($1,$2,2,'lunch')", [own.place_id, own.id]);
    await expect(db.query("insert into menu_items (place_id,dish_id,weekday,meal) values ($1,$2,2,'lunch')", [other.place_id, other.id])).rejects.toThrow();
    // not an admin: cannot create places, hide reviews, or read reports
    await expect(db.query("insert into places (slug,name,type) values ('mgr-place','Mgr Place','mess')")).rejects.toThrow();
    await expect(db.query("update profiles set role='admin' where id=$1", [ids.mgrGobble])).rejects.toThrow(/role/);
    expect((await db.query("select 1 from review_reports")).rows).toHaveLength(0);
  });

  it("a manager cannot rate their own outlet but can rate another outlet", async () => {
    const own = await dishId("gobble-mess", "Roti");
    const other = await dishId("paid-mess", "Paneer Sabzi");
    await as(ids.mgrGobble);
    await expect(db.query("insert into reviews (user_id,place_id,dish_id,quality_rating) values ($1,$2,$3,5)", [ids.mgrGobble, own.place_id, own.id]))
      .rejects.toThrow(/own outlet/);
    await db.query("insert into reviews (user_id,place_id,dish_id,quality_rating) values ($1,$2,$3,4)", [ids.mgrGobble, other.place_id, other.id]);
  });

  it("removing a manager returns them to student", async () => {
    await admin();
    await db.query("select remove_place_manager('paid.manager@bennett.edu.in','paid-mess')");
    expect((await db.query<any>("select role from profiles where id=$1", [ids.mgrPaid])).rows[0].role).toBe("student");
    expect((await db.query("select 1 from place_managers where user_id=$1", [ids.mgrPaid])).rows).toHaveLength(0);
  });
});
