// "Nearby restaurants": compare the same dish across outside restaurants. Zomato-style ratings are hand-entered snapshots shown NEXT TO
// the BU student ratings, never mixed into them. All BU numbers come from the database.
import type { ExploreItem } from "./queries";
import { ratingState } from "./rating";

export interface ExternalRating { source: string; rating: number | null; count: number | null; date: string | null; url: string | null; phone?: string | null }
export interface PortionTags { good: number; small: number }
export interface NearbyRow {
  placeId: string; placeSlug: string; placeName: string; dishId: string;
  price: number | null; priceNote: string | null; deliveryNote: string | null;
  external: ExternalRating | null;
  food: number | null; delivery: number | null; reviews: number; ratingOk: boolean;
  /** Average of food and delivery, only once the dish has enough student reviews. */
  overall: number | null;
  portion: "good" | "mixed" | "small" | null;
  /** position in the hand-made list (1 = first); used before students have rated */
  order: number;
}

export const itemKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

/** The dishes sold by outside restaurants, grouped by name, most-shared first (these become the "item" chips). */
export function nearbyItems(items: ExploreItem[], limit = 12): { key: string; label: string; restaurants: number }[] {
  const groups = new Map<string, { label: string; places: Set<string> }>();
  for (const i of items) {
    if (i.place.type !== "restaurant") continue;
    const k = itemKey(i.name);
    const g = groups.get(k) ?? { label: i.name, places: new Set<string>() };
    g.places.add(i.place.id);
    groups.set(k, g);
  }
  return [...groups.entries()]
    .map(([key, g]) => ({ key, label: g.label, restaurants: g.places.size }))
    .sort((a, b) => b.restaurants - a.restaurants || a.label.localeCompare(b.label))
    .slice(0, limit);
}

export const overallScore = (food: number | null, delivery: number | null): number | null =>
  food == null || delivery == null ? null : Math.round(((food + delivery) / 2) * 10) / 10;

/** "Quantity of food" signal from the portion tags students used. */
export function portionSignal(good: number, small: number): NearbyRow["portion"] {
  if (good + small === 0) return null;
  if (good >= 2 * small) return "good";
  if (small >= 2 * good) return "small";
  return "mixed";
}

export function buildRows(
  items: ExploreItem[], key: string, external: Map<string, ExternalRating>, deliveryNotes: Map<string, string>,
  portions: Map<string, PortionTags>, minReviews: number,
): NearbyRow[] {
  const rows = items.filter((i) => i.place.type === "restaurant" && itemKey(i.name) === key).map((i): NearbyRow => {
    const ok = ratingState(i.stats.review_count, minReviews) === "ok";
    const p = portions.get(i.id) ?? { good: 0, small: 0 };
    return {
      placeId: i.place.id, placeSlug: i.place.slug, placeName: i.place.name, dishId: i.id,
      price: i.price_inr, priceNote: i.price_note ?? null, deliveryNote: deliveryNotes.get(i.place.id) ?? null,
      external: external.get(i.place.id) ?? null,
      food: ok ? i.stats.avg_quality : null, delivery: ok ? i.stats.avg_delivery : null, reviews: i.stats.review_count, ratingOk: ok,
      overall: ok ? overallScore(i.stats.avg_quality, i.stats.avg_delivery) : null,
      portion: portionSignal(p.good, p.small),
      order: (i as unknown as { display_order?: number | null }).display_order ?? 999,
    };
  });
  // students' score first (dishes with enough reviews); everything else in the listed order (the document's "best rated" order), then external rating, then price
  return rows.sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1) || a.order - b.order || (b.external?.rating ?? -1) - (a.external?.rating ?? -1) || (a.price ?? 1e9) - (b.price ?? 1e9));
}
