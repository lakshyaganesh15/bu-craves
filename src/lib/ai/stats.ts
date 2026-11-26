// All numbers in the AI report are computed here, from database rows. The LLM never produces numbers.
import { isNegativeTag, tagLabel } from "../tags";
import { MEALS } from "../menu";

export interface AiReviewRow {
  dish_id: string;
  dish_name: string;
  quality_rating: number;
  delivery_rating: number | null;
  never_again: boolean;
  comment: string | null;
  created_at: string;
  meal?: string | null;
  tags?: string[] | null;
}

export interface DishReportStats {
  dishId: string;
  name: string;
  reviewCount: number;
  avgQuality: number;
  neverAgainCount: number;
}

export interface TagCount { tag: string; label: string; uses: number; negative: boolean }
export interface MealStat { meal: string; label: string; reviewCount: number; avgQuality: number }

export interface ReportStats {
  windowDays: number;
  reviewCount: number;
  commentCount: number;
  avgQuality: number | null;
  avgDelivery: number | null;
  deliveryCount: number;
  neverAgainCount: number;
  qualityDistribution: Record<"1" | "2" | "3" | "4" | "5", number>;
  dishes: DishReportStats[];
  tags: TagCount[];
  meals: MealStat[];
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function computeReportStats(rows: AiReviewRow[], windowDays: number): ReportStats {
  const dist = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 } as ReportStats["qualityDistribution"];
  const byDish = new Map<string, { name: string; q: number[]; na: number }>();
  const del: number[] = [];
  const tagUses = new Map<string, number>();
  const mealQ = new Map<string, number[]>();
  let never = 0, comments = 0;

  for (const r of rows) {
    dist[String(r.quality_rating) as keyof typeof dist]++;
    if (r.delivery_rating != null) del.push(r.delivery_rating);
    if (r.never_again) never++;
    if (r.comment) comments++;
    for (const t of r.tags ?? []) tagUses.set(t, (tagUses.get(t) ?? 0) + 1);
    if (r.meal) mealQ.set(r.meal, [...(mealQ.get(r.meal) ?? []), r.quality_rating]);
    const d = byDish.get(r.dish_id) ?? { name: r.dish_name, q: [], na: 0 };
    d.q.push(r.quality_rating);
    if (r.never_again) d.na++;
    byDish.set(r.dish_id, d);
  }
  const avg = (a: number[]) => (a.length ? r1(a.reduce((x, y) => x + y, 0) / a.length) : null);
  const dishes = [...byDish.entries()]
    .map(([dishId, d]) => ({ dishId, name: d.name, reviewCount: d.q.length, avgQuality: avg(d.q)!, neverAgainCount: d.na }))
    .sort((a, b) => b.reviewCount - a.reviewCount || a.name.localeCompare(b.name));

  return {
    windowDays,
    reviewCount: rows.length,
    commentCount: comments,
    avgQuality: avg(rows.map((r) => r.quality_rating)),
    avgDelivery: avg(del),
    deliveryCount: del.length,
    neverAgainCount: never,
    qualityDistribution: dist,
    dishes,
    tags: [...tagUses.entries()].map(([tag, uses]) => ({ tag, label: tagLabel(tag), uses, negative: isNegativeTag(tag) })).sort((a, b) => b.uses - a.uses || a.label.localeCompare(b.label)),
    meals: MEALS.flatMap((m) => {
      const q = mealQ.get(m.key);
      return q?.length ? [{ meal: m.key, label: m.label, reviewCount: q.length, avgQuality: avg(q)! }] : [];
    }),
  };
}
