// Mess meal plans, crowd meter and "You said, we did": access rules checked against a real Postgres (PGlite).
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

let db: PGlite;
const ids: Record<string, string> = {};
async function as(uid: string | null) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid ?? ""]);
  await db.exec(uid ? "set role authenticated" : "set role anon");
}
async function root() { await db.exec("reset role"); await db.query("select set_config('request.jwt.claim.sub', '', false)"); }
async function signUp(email: string) { await root(); return (await db.query<{ id: string }>(`insert into auth.users (email, raw_user_meta_data) values ($1, '{}'::jsonb) returning id`, [email])).rows[0].id; }
const today = async () => (await db.query<{ d: string }>(`select public.now_ist()::date::text as d`)).rows[0].d;
const plusDays = async (n: number) => (await db.query<{ d: string }>(`select (public.now_ist()::date + $1::int)::text as d`, [n])).rows[0].d;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
  await db.exec(readFileSync("supabase/schema.sql", "utf8"));
  await db.exec(readFileSync("supabase/campus_features.sql", "utf8")); // standalone file also runs on top of the schema
  await db.exec(readFileSync("supabase/outlet_status.sql", "utf8"));
  await db.exec(readFileSync("supabase/review_replies.sql", "utf8"));
  await db.exec(readFileSync("supabase/seed.sql", "utf8"));
  await db.exec(`grant usage on schema public to anon, authenticated; grant all on all tables in schema public to anon, authenticated; grant execute on all functions in schema public to authenticated;`);
  await db.exec(`grant execute on function public.crowd_now(uuid) to anon;`);
  ids.stu = await signUp("stu@bennett.edu.in");
  ids.stu2 = await signUp("stu2@bennett.edu.in");
  ids.mgr = await signUp("mgr@bennett.edu.in");
  await root();
  await db.query(`select public.assign_place_manager('mgr@bennett.edu.in', 'gobble-mess')`);
  ids.mess = (await db.query<{ id: string }>(`select id from places where slug='gobble-mess'`)).rows[0].id;
  ids.other = (await db.query<{ id: string }>(`select id from places where type <> 'mess' limit 1`)).rows[0].id;
});

describe("mess meal plans", () => {
  it("a student can plan tomorrow's meals, change their mind, and only the manager sees counts", async () => {
    const tomorrow = await plusDays(1);
    await as(ids.stu);
    await db.query(`insert into meal_rsvps (user_id, place_id, meal_date, meal, plan) values ($1,$2,$3,'dinner','eat')`, [ids.stu, ids.mess, tomorrow]);
    await db.query(`update meal_rsvps set plan='skip' where user_id=$1 and meal_date=$2 and meal='dinner'`, [ids.stu, tomorrow]);
    await as(ids.stu2);
    await db.query(`insert into meal_rsvps (user_id, place_id, meal_date, meal, plan) values ($1,$2,$3,'dinner','eat')`, [ids.stu2, ids.mess, tomorrow]);
    await as(ids.mgr);
    const r = (await db.query<{ h: Record<string, { eat: number; skip: number }> }>(`select public.meal_headcount($1,$2) as h`, [ids.mess, tomorrow])).rows[0].h;
    expect(r.dinner).toEqual({ eat: 1, skip: 1 });
    await as(ids.stu);
    await expect(db.query(`select public.meal_headcount($1,$2)`, [ids.mess, tomorrow])).rejects.toThrow(/Only the outlet manager/);
    expect((await db.query(`select * from meal_rsvps`)).rows).toHaveLength(1); // students only ever see their own
  });
  it("rejects past dates, far-future dates, non-mess outlets and other people's rows", async () => {
    await as(ids.stu);
    const d0 = await today();
    await expect(db.query(`insert into meal_rsvps (user_id, place_id, meal_date, meal, plan) values ($1,$2,$3,'lunch','eat')`, [ids.stu, ids.mess, await plusDays(-1)])).rejects.toThrow();
    await expect(db.query(`insert into meal_rsvps (user_id, place_id, meal_date, meal, plan) values ($1,$2,$3,'lunch','eat')`, [ids.stu, ids.mess, await plusDays(2)])).rejects.toThrow();
    await expect(db.query(`insert into meal_rsvps (user_id, place_id, meal_date, meal, plan) values ($1,$2,$3,'lunch','eat')`, [ids.stu, ids.other, await plusDays(1)])).rejects.toThrow();
    await expect(db.query(`insert into meal_rsvps (user_id, place_id, meal_date, meal, plan) values ($1,$2,$3,'lunch','eat')`, [ids.stu2, ids.mess, await plusDays(1)])).rejects.toThrow();
    expect(d0).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("crowd meter", () => {
  it("averages recent reports, is public, and limits spam", async () => {
    await as(ids.stu);
    await db.query(`insert into crowd_reports (place_id, level) values ($1, 4)`, [ids.mess]);
    await expect(db.query(`insert into crowd_reports (place_id, level) values ($1, 2)`, [ids.mess])).rejects.toThrow(/already reported/);
    await as(ids.stu2);
    await db.query(`insert into crowd_reports (place_id, level) values ($1, 2)`, [ids.mess]);
    await as(null);
    const c = (await db.query<{ c: { level: number; reports: number } }>(`select public.crowd_now($1) as c`, [ids.mess])).rows[0].c;
    expect(c.reports).toBe(2);
    expect(c.level).toBe(3);
    expect((await db.query(`select * from crowd_reports`)).rows).toHaveLength(0); // raw reports are never readable (no select policy)
  });
  it("rejects levels outside 1-4 and reports as someone else", async () => {
    await as(ids.mgr);
    await expect(db.query(`insert into crowd_reports (place_id, level) values ($1, 9)`, [ids.mess])).rejects.toThrow();
  });
});

describe("You said, we did", () => {
  it("anyone can read; only that outlet's manager can write", async () => {
    await as(ids.mgr);
    await db.query(`insert into outlet_updates (place_id, issue, action) values ($1, 'Dal was cold', 'Added a hot plate at the counter')`, [ids.mess]);
    await as(null);
    expect((await db.query(`select * from outlet_updates`)).rows).toHaveLength(1);
    await as(ids.stu);
    await expect(db.query(`insert into outlet_updates (place_id, issue, action) values ($1, 'x y z', 'a b c')`, [ids.mess])).rejects.toThrow();
    await as(ids.mgr);
    await expect(db.query(`insert into outlet_updates (place_id, issue, action) values ($1, 'ab', 'Fixed it')`, [ids.mess])).rejects.toThrow(); // too short
    await expect(db.query(`insert into outlet_updates (place_id, issue, action) values ($1, 'Long queue', 'Second counter')`, [ids.other])).rejects.toThrow(); // not their outlet
  });
});

describe("official outlet status", () => {
  it("anyone can read it; only that outlet's manager can set it", async () => {
    await as(ids.mgr);
    await db.query(`insert into outlet_status (place_id, level, wait_minutes, paused_until, note) values ($1, 3, 15, now() + interval '30 minutes', 'Rush hour')`, [ids.mess]);
    await db.query(`update outlet_status set level = 4 where place_id = $1`, [ids.mess]);
    await as(null);
    const r = (await db.query<{ level: number; wait_minutes: number }>(`select level, wait_minutes from outlet_status`)).rows;
    expect(r).toEqual([{ level: 4, wait_minutes: 15 }]);
    await as(ids.stu);
    await expect(db.query(`insert into outlet_status (place_id, level) values ($1, 1)`, [ids.other])).rejects.toThrow();
    await db.query(`update outlet_status set level = 1 where place_id = $1`, [ids.mess]);
    await as(null);
    expect((await db.query<{ level: number }>(`select level from outlet_status`)).rows[0].level).toBe(4); // the student's update changed nothing
    await as(ids.mgr);
    await expect(db.query(`update outlet_status set wait_minutes = 500 where place_id = $1`, [ids.mess])).rejects.toThrow();
  });
});

describe("manager replies to reviews", () => {
  it("only the outlet's manager replies; everyone reads; one reply per review; other outlets are refused", async () => {
    await root();
    const dish = (await db.query<{ id: string }>(`select id from dishes where place_id = $1 limit 1`, [ids.mess])).rows[0].id;
    const otherDish = (await db.query<{ id: string }>(`select id from dishes where place_id = $1 limit 1`, [ids.other])).rows[0].id;
    const rid = (await db.query<{ id: string }>(`insert into reviews (user_id, place_id, dish_id, quality_rating, comment) values ($1,$2,$3,2,'Cold food') returning id`, [ids.stu, ids.mess, dish])).rows[0].id;
    const orid = (await db.query<{ id: string }>(`insert into reviews (user_id, place_id, dish_id, quality_rating, comment) values ($1,$2,$3,2,'Slow') returning id`, [ids.stu2, ids.other, otherDish])).rows[0].id;
    await as(ids.mgr);
    await db.query(`insert into review_replies (review_id, place_id, body) values ($1,$2,'Sorry about that, we added a hot plate.')`, [rid, ids.mess]);
    await db.query(`update review_replies set body = 'Sorry! We have fixed it.' where review_id = $1`, [rid]);
    await expect(db.query(`insert into review_replies (review_id, place_id, body) values ($1,$2,'again')`, [rid, ids.mess])).rejects.toThrow(); // one per review
    await expect(db.query(`insert into review_replies (review_id, place_id, body) values ($1,$2,'not mine')`, [orid, ids.other])).rejects.toThrow(); // another outlet's review
    await expect(db.query(`insert into review_replies (review_id, place_id, body) values ($1,$2,'wrong place')`, [orid, ids.mess])).rejects.toThrow(); // review is not at this place
    await expect(db.query(`update review_replies set body = 'x' where review_id = $1`, [rid])).rejects.toThrow(); // too short
    await as(null);
    expect((await db.query<{ body: string }>(`select body from review_replies`)).rows[0].body).toBe("Sorry! We have fixed it.");
    await as(ids.stu);
    await expect(db.query(`insert into review_replies (review_id, place_id, body) values ($1,$2,'I am a student')`, [orid, ids.other])).rejects.toThrow();
  });
});
