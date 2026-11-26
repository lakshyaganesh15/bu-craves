import type { Stats } from "./types";

export type RatingState = "none" | "limited" | "ok";

/** none = never rated, limited = fewer than `min` reviews, ok = enough reviews to rank. */
export function ratingState(count: number, min: number): RatingState {
  if (!count || count <= 0) return "none";
  return count < min ? "limited" : "ok";
}

export const toNum = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export const fmtRating = (v: number | null | undefined): string => (v == null ? "–" : v.toFixed(1));

export function fmtPrice(p: number | null | undefined): string {
  if (p == null) return "Price not listed";
  return `₹${Number.isInteger(p) ? p : p.toFixed(2)}`;
}

/** "Loved by students": enough reviews and a high average. */
export function lovedByStudents(stats: Stats, min: number): boolean {
  return ratingState(stats.review_count, min) === "ok" && (stats.avg_quality ?? 0) >= 4.2;
}

export function normaliseStats<T extends Record<string, unknown>>(row: T): T & Stats {
  return {
    ...row,
    review_count: Number(row.review_count ?? 0),
    avg_quality: toNum(row.avg_quality),
    avg_delivery: toNum(row.avg_delivery),
    delivery_count: Number(row.delivery_count ?? 0),
    never_again_count: Number(row.never_again_count ?? 0),
  };
}

/** Comparator for the Explore page. Ranked (enough reviews) first, then limited, then unrated. */
export type SortKey = "quality" | "delivery" | "price" | "reviews";

export interface Rankable {
  stats: Stats;
  price: number | null;
}

export function compareBy(key: SortKey, min: number) {
  const tier = (s: Stats) => {
    const st = ratingState(s.review_count, min);
    return st === "ok" ? 0 : st === "limited" ? 1 : 2;
  };
  return (a: Rankable, b: Rankable): number => {
    switch (key) {
      case "quality":
        return tier(a.stats) - tier(b.stats) || (b.stats.avg_quality ?? 0) - (a.stats.avg_quality ?? 0) || b.stats.review_count - a.stats.review_count;
      case "delivery": {
        const da = a.stats.avg_delivery, db = b.stats.avg_delivery;
        if (da == null && db == null) return b.stats.review_count - a.stats.review_count;
        if (da == null) return 1;
        if (db == null) return -1;
        const ta = ratingState(a.stats.delivery_count ?? 0, min) === "ok" ? 0 : 1;
        const tb = ratingState(b.stats.delivery_count ?? 0, min) === "ok" ? 0 : 1;
        return ta - tb || db - da || (b.stats.delivery_count ?? 0) - (a.stats.delivery_count ?? 0);
      }
      case "price":
        if (a.price == null && b.price == null) return 0;
        if (a.price == null) return 1;
        if (b.price == null) return -1;
        return a.price - b.price;
      case "reviews":
        return b.stats.review_count - a.stats.review_count;
    }
  };
}
