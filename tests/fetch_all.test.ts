import { describe, expect, it } from "vitest";
import { fetchAll } from "@/lib/fetch-all";

// A fake table that, like Supabase, never returns more than 1000 rows per request.
const table = (n: number) => {
  const calls: [number, number][] = [];
  const build = async (from: number, to: number) => {
    calls.push([from, to]);
    const end = Math.min(to, from + 999, n - 1);
    return { data: from >= n ? [] : Array.from({ length: end - from + 1 }, (_, i) => from + i) };
  };
  return { build, calls };
};

describe("fetchAll (Supabase returns at most 1000 rows per request)", () => {
  it("returns every row when there are more than 1000", async () => {
    const t = table(2350);
    const rows = await fetchAll(t.build);
    expect(rows).toHaveLength(2350);
    expect(new Set(rows).size).toBe(2350); // no duplicates, no gaps
    expect(rows[0]).toBe(0); expect(rows[2349]).toBe(2349);
    expect(t.calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });
  it("stops after a short page, and handles exactly 1000 and empty tables", async () => {
    expect(await fetchAll(table(1015).build)).toHaveLength(1015);
    const t = table(1000);
    expect(await fetchAll(t.build)).toHaveLength(1000);
    expect(t.calls).toHaveLength(2); // one full page, then an empty page
    expect(await fetchAll(table(0).build)).toEqual([]);
  });
  it("never loops forever", async () => {
    const calls: number[] = [];
    await fetchAll(async (from) => { calls.push(from); return { data: new Array(1000).fill(0) }; }, 1000, 5);
    expect(calls).toHaveLength(5);
  });
});
