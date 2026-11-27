import { describe, expect, it } from "vitest";
import { buildCandidates, cleanQuestion, fallbackPicks, parseFilters, validateAsk } from "@/lib/ai/ask";
import type { ExploreItem } from "@/lib/queries";

let n = 0;
const item = (name: string, o: Partial<Omit<ExploreItem, "place">> & { place?: string; ptype?: "mess" | "food_point" | "restaurant"; q?: number; reviews?: number; never?: number } = {}): ExploreItem => ({
  id: `d${++n}`, place_id: "p", name, category: o.category ?? "Other", price_inr: o.price_inr === undefined ? 100 : o.price_inr, price_note: null,
  food_pref: o.food_pref ?? "veg", verified: true, active: o.active ?? true,
  place: { id: "p", slug: "x", name: o.place ?? "Quench", type: o.ptype ?? "food_point" },
  stats: { dish_id: `d${n}`, place_id: "p", review_count: o.reviews ?? 0, avg_quality: o.q ?? null, avg_delivery: null, never_again_count: o.never ?? 0 },
} as ExploreItem);

const ITEMS = [
  item("Paneer Tikka Roll", { category: "Rolls", price_inr: 120, q: 4.5, reviews: 10 }),
  item("Chicken Biryani", { category: "Biryani", food_pref: "non_veg", price_inr: 220, q: 4.2, reviews: 8, place: "Behrouz", ptype: "restaurant" }),
  item("Veg Biryani", { category: "Biryani", price_inr: 160, q: 3.1, reviews: 6 }),
  item("Masala Dosa", { category: "South Indian", price_inr: 90, q: 4.8, reviews: 12 }),
  item("Mystery Item", { price_inr: null }),
  item("Retired Dish", { active: false }),
];

describe("ask filters", () => {
  it("parses and sanitises filters and questions", () => {
    expect(parseFilters({ diet: "veg", maxPrice: "150", where: "campus", servingNow: true })).toEqual({ diet: "veg", maxPrice: 150, where: "campus", servingNow: true });
    expect(parseFilters({ diet: "<script>", maxPrice: -5, where: 5 })).toEqual({ diet: "any", maxPrice: null, where: "any", servingNow: false });
    expect(parseFilters(null).diet).toBe("any");
    expect(cleanQuestion("  hello\n\n  world\u0000 ")).toBe("hello world");
    expect(cleanQuestion("x".repeat(500))).toHaveLength(200);
    expect(cleanQuestion(42)).toBe("");
  });
  it("hard filters: inactive, diet, budget, where", () => {
    const names = (c: ReturnType<typeof buildCandidates>) => c.map((x) => x.item.name);
    expect(names(buildCandidates(ITEMS, "", parseFilters({}), 3, null))).not.toContain("Retired Dish");
    expect(names(buildCandidates(ITEMS, "", parseFilters({ diet: "veg" }), 3, null))).not.toContain("Chicken Biryani");
    expect(names(buildCandidates(ITEMS, "", parseFilters({ diet: "non_veg" }), 3, null))).toEqual(["Chicken Biryani"]);
    const cheap = names(buildCandidates(ITEMS, "", parseFilters({ maxPrice: 130 }), 3, null));
    expect(cheap).toContain("Masala Dosa");
    expect(cheap).not.toContain("Mystery Item"); // no price -> excluded when a budget is set
    expect(cheap).not.toContain("Veg Biryani");
    expect(names(buildCandidates(ITEMS, "", parseFilters({ where: "outside" }), 3, null))).toEqual(["Chicken Biryani"]);
    expect(names(buildCandidates(ITEMS, "", parseFilters({ where: "campus" }), 3, null))).not.toContain("Chicken Biryani");
  });
  it("serving now uses only the supplied menu ids", () => {
    const only = new Set([ITEMS[3].id]);
    expect(buildCandidates(ITEMS, "", parseFilters({ servingNow: true }), 3, only).map((c) => c.item.name)).toEqual(["Masala Dosa"]);
  });
  it("keyword match outranks rating; well-rated outranks unrated; never-again penalised", () => {
    const c = buildCandidates(ITEMS, "biryani please", parseFilters({}), 3, null);
    expect(c[0].item.name).toBe("Chicken Biryani");
    expect(c[1].item.name).toBe("Veg Biryani");
    const c2 = buildCandidates([item("A", { q: 4, reviews: 5, never: 3 }), item("B", { q: 4, reviews: 5 })], "", parseFilters({}), 3, null);
    expect(c2[0].item.name).toBe("B");
  });
});

describe("ask validation", () => {
  const cands = buildCandidates(ITEMS, "", parseFilters({}), 3, null);
  it("keeps only real, unique shortlisted dishes and strips numbers from reasons", () => {
    const out = validateAsk({
      intro: "Here you go",
      picks: [
        { n: 1, reason: "Crispy and filling." },
        { n: 1, reason: "dup" },
        { n: 999, reason: "invented" },
        { n: 2, reason: "Rated 4.9 stars, only ₹50!" },
        { n: 3, reason: "Visit www.evil.com" },
      ],
    }, cands);
    expect(out.picks).toHaveLength(3);
    expect(out.picks[0].reason).toBe("Crispy and filling.");
    expect(out.picks[1].reason).not.toMatch(/\d/);
    expect(out.picks[2].reason).not.toMatch(/www/);
    // stats on the card come from the database, not the model
    expect(out.picks[0].avgQuality).toBe(cands[0].item.stats.avg_quality);
  });
  it("rejects malformed output and drops numeric intros", () => {
    expect(() => validateAsk(null, cands)).toThrow();
    expect(() => validateAsk({ intro: "x" }, cands)).toThrow();
    expect(validateAsk({ intro: "Top 5 picks!", picks: [] }, cands).intro).toBe("");
  });
  it("fallback returns the top of the ranking", () => {
    expect(fallbackPicks(cands, 2)).toHaveLength(2);
  });
});
