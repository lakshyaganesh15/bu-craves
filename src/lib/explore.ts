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
  /** one outlet (place slug), or "all" */
  place?: string;
  /** only dishes priced at or under this many rupees (dishes with no price are left out) */
  maxPrice?: number | null;
}

export function filterAndSort(rows: ExploreRow[], q: string, f: ExploreFilters, sort: SortKey, min: number): ExploreRow[] {
  const cmp = compareBy(sort, min);
  const rank = (r: ExploreRow) => ({
    price: r.price,
    stats: { review_count: r.reviewCount, avg_quality: r.avgQuality, avg_delivery: r.avgDelivery, delivery_count: r.deliveryCount },
  });
  return rows
    .filter((r) => matchesQuery(r, q))
    .filter((r) => (f.category === "all" || r.category === f.category) && (f.pref === "all" || r.foodPref === f.pref) && (f.ptype === "all" || r.placeType === f.ptype) && (!f.place || f.place === "all" || r.placeSlug === f.place) && (f.maxPrice == null || (r.price != null && r.price <= f.maxPrice)))
    .sort((a, b) => cmp(rank(a), rank(b)) || a.placeName.localeCompare(b.placeName));
}

/** Outlets present in the rows, grouped for a dropdown: messes, campus food points, then restaurants (A-Z inside each). */
export function outletOptions(rows: ExploreRow[]): { type: PlaceType; label: string; outlets: { slug: string; name: string; count: number }[] }[] {
  const m = new Map<string, { slug: string; name: string; type: PlaceType; count: number }>();
  for (const r of rows) { const o = m.get(r.placeSlug); if (o) o.count++; else m.set(r.placeSlug, { slug: r.placeSlug, name: r.placeName, type: r.placeType, count: 1 }); }
  const groups: [PlaceType, string][] = [["mess", "Campus mess"], ["food_point", "Campus food points"], ["restaurant", "Outside restaurants"]];
  return groups.map(([type, label]) => ({ type, label, outlets: [...m.values()].filter((o) => o.type === type).sort((a, b) => a.name.localeCompare(b.name)) })).filter((g) => g.outlets.length);
}
