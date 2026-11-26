// Route + action tests with a mocked Supabase client and a mocked Gemini endpoint.
import { beforeEach, describe, expect, it, vi } from "vitest";

const state: { user: { id: string } | null; rows: unknown[]; role: "student" | "admin" | null; signUpCalled: number } = {
  user: { id: "u1" }, rows: [], role: "student", signUpCalled: 0,
};

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: state.user } }),
      signUp: async () => { state.signUpCalled++; return { data: { session: null }, error: null }; },
    },
    rpc: async () => ({ data: state.rows, error: null }),
    from: (t: string) => {
      const chain: any = {
        select: () => chain, eq: () => chain, order: () => chain, limit: () => chain, in: () => chain,
        maybeSingle: async () => (t === "places" ? { data: { id: "11111111-1111-4111-8111-111111111111", name: "Gobble Mess", type: "mess" } } : { data: state.role ? { full_name: "A B", role: state.role } : null }),
        then: (res: any) => res({ data: [], error: null }),
      };
      return chain;
    },
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: (u: string) => { throw new Error("REDIRECT:" + u); },
  notFound: () => { throw new Error("NEXT_NOT_FOUND"); },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }) }));

import { POST } from "@/app/api/report/route";
import { resetRateLimits } from "@/lib/ai/ratelimit";
import { signUp } from "@/actions/auth";
import { savePlace } from "@/actions/admin";
import AdminPage from "@/app/admin/page";

const PLACE = "11111111-1111-4111-8111-111111111111";
const req = () => new Request("http://x/api/report", { method: "POST", body: JSON.stringify({ placeId: PLACE }), headers: { "x-forwarded-for": "1.2.3.4" } }) as any;
const row = (q: number, comment: string | null) => ({ dish_id: "d1", dish_name: "Dal", quality_rating: q, delivery_rating: null, never_again: q < 3, comment, created_at: new Date().toISOString() });
const goodAi = {
  sentiment: "Mixed", sentimentReason: "Some students liked it, others found the dal cold.",
  problems: [{ area: "food_quality", issue: "Dal is served cold", evidence: "Several comments mention cold dal" }],
  fixes: ["Keep dal warm during service"], mostDislikedDishes: ["Dal"], mostAppreciatedDishes: [],
  managementSummary: "Mixed feedback; focus on serving temperature.",
};
const geminiOk = (obj: unknown) => vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }), { status: 200 }));

beforeEach(() => {
  resetRateLimits();
  state.user = { id: "u1" }; state.role = "student"; state.rows = []; state.signUpCalled = 0;
  delete process.env.GEMINI_API_KEY;
  vi.unstubAllGlobals();
});

describe("POST /api/report", () => {
  it("requires login", async () => {
    state.user = null;
    expect((await POST(req())).status).toBe(401);
  });
  it("too few reviews -> the exact friendly message, no AI call", async () => {
    process.env.GEMINI_API_KEY = "k";
    const f = vi.fn(); vi.stubGlobal("fetch", f);
    state.rows = [row(2, "cold"), row(4, null)];
    const j = await (await POST(req())).json();
    expect(j.status).toBe("insufficient");
    expect(j.message).toBe("We need more student feedback to generate a reliable report. Encourage your friends to share their food experiences!");
    expect(f).not.toHaveBeenCalled();
  });
  it("missing key -> real DB statistics + friendly message", async () => {
    state.rows = [row(2, "cold"), row(4, null), row(1, "bad")];
    const j = await (await POST(req())).json();
    expect(j.status).toBe("ai_unavailable");
    expect(j.stats.reviewCount).toBe(3);
    expect(j.stats.avgQuality).toBe(2.3);
    expect(j.report).toBeUndefined();
  });
  it("enough reviews + key -> validated AI report; emails scrubbed before sending", async () => {
    process.env.GEMINI_API_KEY = "secret-key";
    const f = geminiOk(goodAi); vi.stubGlobal("fetch", f);
    state.rows = [row(2, "cold, mail me x@y.com"), row(4, null), row(1, "bad")];
    const j = await (await POST(req())).json();
    expect(j.status).toBe("ok");
    expect(j.report.sentiment).toBe("Mixed");
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("generativelanguage.googleapis.com");
    expect(url).not.toContain("secret-key"); // key is a header, never in the URL
    expect(String(init.body)).not.toContain("x@y.com");
    expect(String(init.body)).toContain("[email]");
  });
  it("AI failure or invented numbers -> falls back to statistics", async () => {
    process.env.GEMINI_API_KEY = "k";
    state.rows = [row(2, "cold"), row(4, null), row(1, "bad")];
    vi.stubGlobal("fetch", vi.fn(async () => new Response("boom", { status: 500 })));
    expect((await (await POST(req())).json()).status).toBe("ai_unavailable");
    resetRateLimits();
    vi.stubGlobal("fetch", geminiOk({ ...goodAi, managementSummary: "93% of students hated it" }));
    expect((await (await POST(req())).json()).status).toBe("ai_unavailable");
  });
  it("rate limits repeated presses", async () => {
    state.rows = [row(2, "a"), row(4, null), row(1, "b")];
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) codes.push((await POST(req())).status);
    expect(codes.slice(0, 5).every((c) => c === 200)).toBe(true);
    expect(codes[5]).toBe(429);
  });
});

describe("auth + admin guards", () => {
  it("non-Bennett email is rejected server-side before reaching Supabase", async () => {
    const fd = new FormData();
    fd.set("email", "me@gmail.com"); fd.set("fullName", "Me Too"); fd.set("password", "password123");
    const r = await signUp({}, fd);
    expect(r.error).toMatch(/@bennett\.edu\.in/);
    expect(state.signUpCalled).toBe(0);
  });
  it("Bennett email proceeds to Supabase", async () => {
    const fd = new FormData();
    fd.set("email", "me@bennett.edu.in"); fd.set("fullName", "Me Too"); fd.set("password", "password123");
    const r = await signUp({}, fd);
    expect(state.signUpCalled).toBe(1);
    expect(r.info).toMatch(/confirmation/i);
  });
  it("a student cannot open the admin page or run admin actions", async () => {
    state.role = "student";
    await expect(AdminPage()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(await savePlace({ name: "X Place", type: "mess" })).toEqual({ ok: false, error: "Admins only." });
  });
  it("a logged-out visitor cannot either", async () => {
    state.user = null; state.role = null;
    await expect(AdminPage()).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
