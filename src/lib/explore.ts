import { compareBy, type SortKey } from "./rating";
import type { FoodPref, PlaceType } from "./types";

export interface ExploreRow {
  dishId: string;
  dishName: string;
  category: string;
  price: number | null;
  priceNote: string | null;
  foodPref: FoodPref;
  verified: boolean;
  placeSlug: string;
  placeName: string;
  placeType: PlaceType;
  reviewCount: number;
  avgQuality: number | null;
  avgDelivery: number | null;
  deliveryCount: number;
  neverAgainCount: number;
}

export const matchesQuery = (r: ExploreRow, q: string) => {
  const n = q.trim().toLowerCase();
  return !n || [r.dishName, r.category, r.placeName].some((s) => s.toLowerCase().includes(n));
};

export interface ExploreFilters {
  category: string;
  pref: "all" | FoodPref;
  ptype: PlaceType | "all";
}

export function filterAndSort(rows: ExploreRow[], q: string, f: ExploreFilters, sort: SortKey, min: number): ExploreRow[] {
  const cmp = compareBy(sort, min);
  const rank = (r: ExploreRow) => ({
    price: r.price,
    stats: { review_count: r.reviewCount, avg_quality: r.avgQuality, avg_delivery: r.avgDelivery, delivery_count: r.deliveryCount },
  });
  return rows
    .filter((r) => matchesQuery(r, q))
    .filter((r) => (f.category === "all" || r.category === f.category) && (f.pref === "all" || r.foodPref === f.pref) && (f.ptype === "all" || r.placeType === f.ptype))
    .sort((a, b) => cmp(rank(a), rank(b)) || a.placeName.localeCompare(b.placeName));
}
