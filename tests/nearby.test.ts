import { describe, expect, it } from "vitest";
import { buildRows, itemKey, nearbyItems, overallScore, portionSignal } from "@/lib/nearby";
import type { ExploreItem } from "@/lib/queries";

let n = 0;
const dish = (place: string, ptype: "restaurant" | "food_point", name: string, o: { price?: number | null; food?: number | null; delivery?: number | null; reviews?: number; order?: number } = {}): ExploreItem => ({
  display_order: o.order ?? null,
  id: `d${++n}`, place_id: place, name, category: "Biryani", price_inr: o.price ?? null, price_note: null, food_pref: "unspecified", verified: true, active: true,
  place: { id: place, slug: place, name: place.toUpperCase(), type: ptype },
  stats: { dish_id: `d${n}`, place_id: place, review_count: o.reviews ?? 0, avg_quality: o.food ?? null, avg_delivery: o.delivery ?? null },
} as ExploreItem);

const ITEMS = [
  dish("behrouz", "restaurant", "Chicken Biryani", { price: 320, food: 4.0, delivery: 3.0, reviews: 5 }),
  dish("grill", "restaurant", "Chicken Biryani", { price: 280, food: 4.5, delivery: 4.5, reviews: 4 }),
  dish("night", "restaurant", "chicken  biryani", { price: 250, food: 4.9, delivery: 5, reviews: 1 }), // limited reviews: must not win
  dish("grill", "restaurant", "Veg Biryani", { price: 220 }),
  dish("behrouz", "restaurant", "Veg Biryani", { price: 260 }),
  dish("grill", "restaurant", "Paneer Tikka", { price: 200 }),
  dish("southern", "food_point", "Chicken Biryani", { price: 90, food: 5, reviews: 9 }), // campus outlet: not part of the nearby comparison
];

describe("nearby restaurants comparison", () => {
  it("groups dishes by name across restaurants only, most shared first", () => {
    const g = nearbyItems(ITEMS);
    expect(g.map((x) => [x.key, x.restaurants])).toEqual([["chicken biryani", 3], ["veg biryani", 2], ["paneer tikka", 1]]);
    expect(itemKey("  Chicken   Biryani ")).toBe("chicken biryani");
  });
  it("overall score is the average of food and delivery, only when both exist", () => {
    expect(overallScore(4, 3)).toBe(3.5);
    expect(overallScore(4.5, 4.5)).toBe(4.5);
    expect(overallScore(4, null)).toBeNull();
  });
  it("ranks by student score; a dish with too few reviews never wins; external ratings are kept separate", () => {
    const ext = new Map([["behrouz", { source: "Zomato", rating: 4.2, count: 1200, date: "2026-11-27", url: null }]]);
    const rows = buildRows(ITEMS, "chicken biryani", ext, new Map(), new Map(), 3);
    expect(rows.map((r) => r.placeName)).toEqual(["GRILL", "BEHROUZ", "NIGHT"]);
    expect(rows[0].overall).toBe(4.5);
    expect(rows[1].overall).toBe(3.5);
    expect(rows[1].external?.rating).toBe(4.2);
    expect(rows[2].overall).toBeNull(); // 1 review: "Limited reviews", its 4.9 is hidden
    expect(rows[2].food).toBeNull();
    expect(rows.some((r) => r.placeName === "SOUTHERN")).toBe(false);
  });
  it("before students rate, restaurants follow the listed order; rated ones come first", () => {
    const items = [
      dish("c", "restaurant", "Biryani", { order: 3 }), dish("a", "restaurant", "Biryani", { order: 1 }), dish("b", "restaurant", "Biryani", { order: 2 }),
      dish("d", "restaurant", "Biryani", { order: 4, food: 4, delivery: 4, reviews: 5 }),
    ];
    expect(buildRows(items, "biryani", new Map(), new Map(), new Map(), 3).map((r) => r.placeName)).toEqual(["D", "A", "B", "C"]);
  });
  it("portion signal from the good/small portion tags", () => {
    expect(portionSignal(0, 0)).toBeNull();
    expect(portionSignal(4, 1)).toBe("good");
    expect(portionSignal(1, 3)).toBe("small");
    expect(portionSignal(2, 2)).toBe("mixed");
  });
});
