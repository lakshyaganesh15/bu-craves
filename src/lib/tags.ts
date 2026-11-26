import type { PlaceType } from "./types";

export type TagGroup = "food_bad" | "food_good" | "delivery_bad" | "delivery_good";
export interface TagDef { key: string; label: string; group: TagGroup }

/** Quick problem / praise tags. Keep the keys in sync with the check constraint in supabase/schema.sql (a test enforces it). */
export const TAGS: TagDef[] = [
  { key: "too_spicy", label: "Too spicy", group: "food_bad" },
  { key: "too_oily", label: "Too oily", group: "food_bad" },
  { key: "too_salty", label: "Too salty", group: "food_bad" },
  { key: "too_sweet", label: "Too sweet", group: "food_bad" },
  { key: "bland", label: "Bland", group: "food_bad" },
  { key: "undercooked", label: "Undercooked", group: "food_bad" },
  { key: "overcooked", label: "Overcooked", group: "food_bad" },
  { key: "cold", label: "Served cold", group: "food_bad" },
  { key: "stale", label: "Stale", group: "food_bad" },
  { key: "small_portion", label: "Small portion", group: "food_bad" },
  { key: "poor_quality", label: "Cheap quality", group: "food_bad" },
  { key: "artificial_taste", label: "Artificial taste", group: "food_bad" },
  { key: "unhygienic", label: "Hygiene concern", group: "food_bad" },
  { key: "tasty", label: "Tasty", group: "food_good" },
  { key: "fresh", label: "Fresh", group: "food_good" },
  { key: "good_portion", label: "Good portion", group: "food_good" },
  { key: "great_value", label: "Great value", group: "food_good" },
  { key: "well_cooked", label: "Well cooked", group: "food_good" },
  { key: "late_delivery", label: "Late delivery", group: "delivery_bad" },
  { key: "cold_on_arrival", label: "Arrived cold", group: "delivery_bad" },
  { key: "bad_packaging", label: "Bad packaging", group: "delivery_bad" },
  { key: "wrong_or_missing_item", label: "Wrong / missing item", group: "delivery_bad" },
  { key: "fast_delivery", label: "Fast delivery", group: "delivery_good" },
  { key: "well_packed", label: "Well packed", group: "delivery_good" },
];

export const MAX_TAGS = 5;
export const TAG_LABEL: Record<string, string> = Object.fromEntries(TAGS.map((t) => [t.key, t.label]));
const BY_KEY = new Map(TAGS.map((t) => [t.key, t]));

export const isNegativeTag = (key: string) => BY_KEY.get(key)?.group.endsWith("_bad") ?? false;
export const isDeliveryTag = (key: string) => BY_KEY.get(key)?.group.startsWith("delivery") ?? false;
export const tagLabel = (key: string) => TAG_LABEL[key] ?? key;

/** Tags a student may pick for a place type (delivery tags are for restaurants only). */
export const tagsFor = (type: PlaceType, group: TagGroup) =>
  TAGS.filter((t) => t.group === group && (type === "restaurant" || !t.group.startsWith("delivery")));

/** Returns a de-duplicated list of valid tags, or null when something is invalid. */
export function cleanTags(raw: unknown, type: PlaceType): string[] | null {
  if (raw == null) return [];
  if (!Array.isArray(raw)) return null;
  const out = new Set<string>();
  for (const k of raw) {
    const t = typeof k === "string" ? BY_KEY.get(k) : undefined;
    if (!t) return null;
    if (type !== "restaurant" && t.group.startsWith("delivery")) return null;
    out.add(t.key);
  }
  return out.size <= MAX_TAGS ? [...out].sort() : null;
}
