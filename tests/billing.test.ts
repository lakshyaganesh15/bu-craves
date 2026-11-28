// Counter billing: only the outlet's manager can bill, prices come from the database, per-day numbering and daily tally.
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
async function signUp(email: string) {
  await root();
  return (await db.query<{ id: string }>(`insert into auth.users (email, raw_user_meta_data) values ($1, '{}'::jsonb) returning id`, [email])).rows[0].id;
}
async function dish(slug: string, name: string) {
  await root();
  return (await db.query<{ id: string }>(`select d.id from dishes d join places p on p.id=d.place_id where p.slug=$1 and d.name=$2`, [slug, name])).rows[0].id;
}
const bill = (place: string, items: { dish_id: string; qty: number }[]) => db.query<{ b: { bill_no: number; total: number; items: unknown[] } }>(`select public.create_bill($1, $2::jsonb) as b`, [place, JSON.stringify(items)]);

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;`);
  await db.exec(readFileSync("supabase/schema.sql", "utf8"));
  await db.exec(readFileSync("supabase/billing.sql", "utf8")); // standalone file is idempotent on top of the schema
  await db.exec(readFileSync("supabase/seed.sql", "utf8"));
  await db.exec(`grant usage on schema public to anon, authenticated; grant all on all tables in schema public to anon, authenticated; grant execute on all functions in schema public to authenticated;`);
  ids.mgr = await signUp("mgr@bennett.edu.in");
  ids.other = await signUp("other@bennett.edu.in");
  ids.stu = await signUp("stu@bennett.edu.in");
  await root();
  await db.query(`select public.assign_place_manager('mgr@bennett.edu.in', 'behrouz')`);
  await db.query(`select public.assign_place_manager('other@bennett.edu.in', 'gobble-mess')`);
  ids.place = (await db.query<{ id: string }>(`select id from places where slug='behrouz'`)).rows[0].id;
  ids.biryani = await dish("behrouz", "Biryani");
  ids.gobbleDal = await dish("gobble-mess", "Dal");
  await db.query(`update dishes set price_inr = 250 where id = $1`, [ids.biryani]);
});

describe("counter billing", () => {
  it("manager creates a bill; the price comes from the database, not the caller", async () => {
    await as(ids.mgr);
    const r = (await bill(ids.place, [{ dish_id: ids.biryani, qty: 2 }])).rows[0].b;
    expect(r.bill_no).toBe(1);
    expect(Number(r.total)).toBe(500);
    expect(r.items).toHaveLength(1);
  });
  it("numbers bills per outlet per day and tallies dishes ordered today", async () => {
    await as(ids.mgr);
    expect((await bill(ids.place, [{ dish_id: ids.biryani, qty: 1 }])).rows[0].b.bill_no).toBe(2);
    const s = (await db.query<{ s: { bills: number; revenue: number; items: { name: string; qty: number; bills: number }[] } }>(
      `select public.bill_day_summary($1, public.now_ist()::date) as s`, [ids.place])).rows[0].s;
    expect(s.bills).toBe(2);
    expect(Number(s.revenue)).toBe(750);
    expect(s.items[0]).toMatchObject({ name: "Biryani", qty: 3, bills: 2 });
  });
  it("rejects other outlets' managers, students, anonymous users and foreign dishes", async () => {
    await as(ids.other);
    await expect(bill(ids.place, [{ dish_id: ids.biryani, qty: 1 }])).rejects.toThrow(/Only the outlet manager/);
    await as(ids.stu);
    await expect(bill(ids.place, [{ dish_id: ids.biryani, qty: 1 }])).rejects.toThrow(/Only the outlet manager/);
    await as(null);
    await expect(bill(ids.place, [{ dish_id: ids.biryani, qty: 1 }])).rejects.toThrow();
    await as(ids.mgr);
    await expect(bill(ids.place, [{ dish_id: ids.gobbleDal, qty: 1 }])).rejects.toThrow(/does not belong/);
  });
  it("validates quantity and item count", async () => {
    await as(ids.mgr);
    await expect(bill(ids.place, [{ dish_id: ids.biryani, qty: 0 }])).rejects.toThrow(/Quantity/);
    await expect(bill(ids.place, [{ dish_id: ids.biryani, qty: 51 }])).rejects.toThrow(/Quantity/);
    await expect(bill(ids.place, [])).rejects.toThrow(/between 1 and 30/);
  });
  it("students and other managers cannot read bills; no direct inserts", async () => {
    await as(ids.stu);
    expect((await db.query(`select * from bills`)).rows).toHaveLength(0);
    await as(ids.other);
    expect((await db.query(`select * from bills`)).rows).toHaveLength(0);
    await as(ids.mgr);
    expect((await db.query(`select * from bills`)).rows.length).toBe(2);
    await expect(db.query(`insert into bills (place_id, bill_no) values ($1, 99)`, [ids.place])).rejects.toThrow();
  });
});
