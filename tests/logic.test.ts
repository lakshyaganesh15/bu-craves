import { describe, expect, it } from "vitest";
import { normaliseCampusEmail, validateReview, validateDishInput } from "@/lib/validation";
import { compareBy, ratingState, lovedByStudents } from "@/lib/rating";
import { scrubComment } from "@/lib/ai/scrub";
import { computeReportStats } from "@/lib/ai/stats";
import { validateAiReport, ReportValidationError } from "@/lib/ai/report";
import { rateLimit, resetRateLimits } from "@/lib/ai/ratelimit";
import { todayIST } from "@/lib/dates";

describe("email domain", () => {
  it("accepts only the allowed domain", () => {
    expect(normaliseCampusEmail("Ravi.Kumar@Bennett.edu.in", "bennett.edu.in")).toBe("ravi.kumar@bennett.edu.in");
    for (const bad of ["a@gmail.com", "a@bennett.edu.in.evil.com", "a@evilbennett.edu.in", "a@b@bennett.edu.in", "@bennett.edu.in", "", null, 5])
      expect(normaliseCampusEmail(bad, "bennett.edu.in")).toBeNull();
  });
});

describe("review validation", () => {
  const ids = { placeId: "11111111-1111-4111-8111-111111111111", dishId: "22222222-2222-4222-8222-222222222222" };
  it("restaurant needs delivery, mess must not keep one, never-again only for mess/food points", () => {
    expect("error" in validateReview({ ...ids, quality: 4 }, "restaurant")).toBe(true);
    const r = validateReview({ ...ids, quality: 4, delivery: 5, neverAgain: true }, "restaurant");
    expect("value" in r && r.value.neverAgain).toBe(false);
    const m = validateReview({ ...ids, quality: 2, delivery: 5, neverAgain: true }, "mess");
    expect("value" in m && m.value.delivery === null && m.value.neverAgain).toBe(true);
  });
  it("rejects bad ratings and long comments", () => {
    for (const q of [0, 6, 2.5, "x", null]) expect("error" in validateReview({ ...ids, quality: q }, "mess")).toBe(true);
    expect("error" in validateReview({ ...ids, quality: 3, comment: "x".repeat(201) }, "mess")).toBe(true);
    expect("value" in validateReview({ ...ids, quality: 3, comment: "x".repeat(200) }, "mess")).toBe(true);
  });
  it("validates dishes (price optional, bounds)", () => {
    const base = { placeId: ids.placeId, name: "Dal", category: "Dal", foodPref: "veg" };
    expect("value" in validateDishInput({ ...base, price: "" })).toBe(true);
    expect("error" in validateDishInput({ ...base, price: -1 })).toBe(true);
  });
});

describe("rating states and sorting", () => {
  it("not rated / limited / ok", () => {
    expect(ratingState(0, 3)).toBe("none");
    expect(ratingState(2, 3)).toBe("limited");
    expect(ratingState(3, 3)).toBe("ok");
    expect(lovedByStudents({ review_count: 2, avg_quality: 5, avg_delivery: null }, 3)).toBe(false);
    expect(lovedByStudents({ review_count: 3, avg_quality: 4.5, avg_delivery: null }, 3)).toBe(true);
  });
  const mk = (rc: number, q: number | null, dc = 0, d: number | null = null, price: number | null = null) =>
    ({ price, stats: { review_count: rc, avg_quality: q, avg_delivery: d, delivery_count: dc } });
  it("ranked > limited > unrated, never treating unrated as 0 stars first", () => {
    const rows = [mk(0, null), mk(1, 5), mk(5, 3.5), mk(4, 4.2)];
    const s = [...rows].sort(compareBy("quality", 3));
    expect(s.map((r) => r.stats.avg_quality)).toEqual([4.2, 3.5, 5, null]);
  });
  it("delivery, price and review count sorts", () => {
    const rows = [mk(3, 4, 3, 3.0, 300), mk(5, 3, 5, 4.5, 250), mk(1, 5, 0, null, null), mk(2, 4, 1, 5, 400)];
    expect([...rows].sort(compareBy("delivery", 3)).map((r) => r.stats.avg_delivery)).toEqual([4.5, 3, 5, null]);
    expect([...rows].sort(compareBy("price", 3)).map((r) => r.price)).toEqual([250, 300, 400, null]);
    expect([...rows].sort(compareBy("reviews", 3)).map((r) => r.stats.review_count)).toEqual([5, 3, 2, 1]);
  });
});

describe("AI report safety", () => {
  const rows = [
    { dish_id: "a", dish_name: "Dal", quality_rating: 2, delivery_rating: null, never_again: true, comment: "cold", created_at: "" },
    { dish_id: "a", dish_name: "Dal", quality_rating: 1, delivery_rating: null, never_again: true, comment: "bland", created_at: "" },
    { dish_id: "b", dish_name: "Rice", quality_rating: 5, delivery_rating: null, never_again: false, comment: null, created_at: "" },
  ];
  const stats = computeReportStats(rows, 7);
  const good = {
    sentiment: "Mixed", sentimentReason: "Dal drew complaints while rice was liked.",
    problems: [{ area: "food_quality", issue: "Dal served cold", evidence: "Students mention it was cold" }],
    fixes: ["Serve dal hotter"], mostDislikedDishes: ["dal", "Pizza"], mostAppreciatedDishes: ["Rice"],
    managementSummary: "Overall 3 reviews this week; dal needs attention.",
  };
  it("computes stats from rows", () => {
    expect(stats.reviewCount).toBe(3);
    expect(stats.avgQuality).toBe(2.7);
    expect(stats.neverAgainCount).toBe(2);
    expect(stats.avgDelivery).toBeNull();
  });
  it("accepts a valid report, drops unknown dish names", () => {
    const r = validateAiReport(good, stats);
    expect(r.mostDislikedDishes).toEqual(["Dal"]);
  });
  it("rejects invented statistics, percentages and bad shape", () => {
    expect(() => validateAiReport({ ...good, managementSummary: "87% of students are unhappy" }, stats)).toThrow(ReportValidationError);
    expect(() => validateAiReport({ ...good, managementSummary: "42 students complained" }, stats)).toThrow(ReportValidationError);
    expect(() => validateAiReport({ ...good, sentiment: "Great" }, stats)).toThrow(ReportValidationError);
    expect(() => validateAiReport("nope", stats)).toThrow(ReportValidationError);
  });
  it("scrubs emails, phones, links, handles", () => {
    expect(scrubComment("mail me a.b@bennett.edu.in or call +91 98765 43210 see https://x.co @bob")).toBe("mail me [email] or call [phone] see [link] [handle]");
    expect(scrubComment("   ")).toBeNull();
  });
  it("rate limiter blocks after the limit and recovers", () => {
    resetRateLimits();
    const t = 1_000_000;
    for (let i = 0; i < 5; i++) expect(rateLimit("k", 5, 60_000, t + i).ok).toBe(true);
    expect(rateLimit("k", 5, 60_000, t + 10).ok).toBe(false);
    expect(rateLimit("k", 5, 60_000, t + 61_000).ok).toBe(true);
  });
  it("IST date", () => {
    expect(todayIST(new Date("2026-01-01T19:00:00Z"))).toBe("2026-01-02"); // 00:30 IST next day
  });
});
