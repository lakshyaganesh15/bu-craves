import { cache } from "react";
import { fetchAll } from "./fetch-all";
import { todayIST } from "./dates";
import { weekdayIST } from "./menu";
import { createClient } from "@/lib/supabase/server";
import { normaliseStats, toNum } from "./rating";
import type { Dish, DishStats, Place, PublicReview, Stats } from "./types";
import type { MenuEntry, Meal } from "./menu";

const dishRow = (d: Record<string, unknown>): Dish => ({ ...(d as unknown as Dish), price_inr: toNum(d.price_inr) });

export const getPlaces = cache(async (): Promise<(Place & { stats: Stats })[]> => {
  const supabase = await createClient();
  const [{ data: places }, { data: stats }] = await Promise.all([
    supabase.from("places").select("id, slug, name, type, description, active").eq("active", true).order("name"),
    supabase.from("place_stats").select("*"),
  ]);
  const byId = new Map((stats ?? []).map((s) => [s.place_id as string, normaliseStats(s)]));
  return (places ?? []).map((p) => ({
    ...(p as Place),
    stats: byId.get(p.id) ?? { review_count: 0, avg_quality: null, avg_delivery: null },
  }));
});

export async function getPlaceBySlug(slug: string): Promise<(Place & { stats: Stats }) | null> {
  const supabase = await createClient();
  const { data: place } = await supabase
    .from("places").select("id, slug, name, type, description, active").eq("slug", slug).maybeSingle();
  if (!place) return null;
  const { data: stats } = await supabase.from("place_stats").select("*").eq("place_id", place.id).maybeSingle();
  return { ...(place as Place), stats: stats ? normaliseStats(stats) : { review_count: 0, avg_quality: null, avg_delivery: null } };
}

export type DishWithStats = Dish & { stats: DishStats };

export async function getDishesForPlace(placeId: string): Promise<DishWithStats[]> {
  const supabase = await createClient();
  const [{ data: dishes }, { data: stats }] = await Promise.all([
    supabase.from("dishes").select("*").eq("place_id", placeId).eq("active", true).order("name"),
    supabase.from("dish_stats").select("*").eq("place_id", placeId),
  ]);
  const byId = new Map((stats ?? []).map((s) => [s.dish_id as string, normaliseStats(s) as DishStats]));
  return (dishes ?? []).map((d) => ({
    ...dishRow(d),
    stats: byId.get(d.id) ?? { dish_id: d.id, place_id: placeId, review_count: 0, avg_quality: null, avg_delivery: null },
  }));
}

/** Every active dish at every active place, with stats. The Explore page filters/sorts this client-side. */
export type ExploreItem = DishWithStats & { place: Pick<Place, "id" | "slug" | "name" | "type"> };

export async function getExploreItems(): Promise<ExploreItem[]> {
  const supabase = await createClient();
  // fetchAll: Supabase caps one request at 1000 rows and the app now has more dishes than that
  const [places, dishes, stats] = await Promise.all([
    getPlaces(),
    fetchAll((a, b) => supabase.from("dishes").select("*").eq("active", true).order("id").range(a, b)),
    fetchAll((a, b) => supabase.from("dish_stats").select("*").order("dish_id").range(a, b)),
  ]);
  const { datedPlaceIds, today } = await getMenuState();
  const onToday = new Set(today.map((t) => t.dishId));
  const placeById = new Map(places.map((p) => [p.id, p]));
  const statById = new Map(stats.map((s) => [s.dish_id as string, normaliseStats(s) as DishStats]));
  const items: ExploreItem[] = [];
  for (const d of dishes) {
    const p = placeById.get(d.place_id);
    if (!p) continue;
    if (datedPlaceIds.has(p.id) && !onToday.has(d.id)) continue; // dated-menu mess: only today's food is listed
    items.push({
      ...dishRow(d),
      place: { id: p.id, slug: p.slug, name: p.name, type: p.type },
      stats: statById.get(d.id) ?? { dish_id: d.id, place_id: d.place_id, review_count: 0, avg_quality: null, avg_delivery: null },
    });
  }
  return items;
}

export async function getRecentReviews(placeId: string, limit = 10): Promise<PublicReview[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("public_reviews").select("*").eq("place_id", placeId).order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as PublicReview[];
}

export interface TopRatedItem {
  dish: Dish;
  place: Pick<Place, "slug" | "name" | "type">;
  stats: Stats;
}

/** Top Rated This Week: dishes with at least `min` reviews in the last 7 days, best average first. */
export async function getTopRatedThisWeek(min: number, limit = 6): Promise<TopRatedItem[]> {
  const supabase = await createClient();
  const { data: weekly } = await supabase
    .from("weekly_dish_stats").select("*").gte("review_count", min).order("avg_quality", { ascending: false }).limit(limit * 3);
  if (!weekly?.length) return [];
  const ids = weekly.map((w) => w.dish_id as string);
  const [{ data: dishes }, places] = await Promise.all([
    supabase.from("dishes").select("*").in("id", ids).eq("active", true),
    getPlaces(),
  ]);
  const dishById = new Map((dishes ?? []).map((d) => [d.id as string, dishRow(d)]));
  const placeById = new Map(places.map((p) => [p.id, p]));
  const out: TopRatedItem[] = [];
  for (const w of weekly) {
    const dish = dishById.get(w.dish_id);
    const place = dish && placeById.get(dish.place_id);
    if (!dish || !place) continue;
    out.push({ dish, place: { slug: place.slug, name: place.name, type: place.type }, stats: normaliseStats(w) });
    if (out.length >= limit) break;
  }
  return out;
}

export interface LatestComment {
  id: string;
  comment: string;
  quality: number;
  createdAt: string;
  dishName: string;
  place: Pick<Place, "slug" | "name" | "type">;
}

/** Newest real student comments (anonymous) for the home page "Students' Voice". */
export async function getLatestComments(limit = 4): Promise<LatestComment[]> {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("public_reviews").select("*").not("comment", "is", null).order("created_at", { ascending: false }).limit(limit * 3);
  const withText = (rows ?? []).filter((r) => r.comment && String(r.comment).trim()).slice(0, limit);
  if (!withText.length) return [];
  const [{ data: dishes }, places] = await Promise.all([
    supabase.from("dishes").select("id, name").in("id", withText.map((r) => r.dish_id as string)),
    getPlaces(),
  ]);
  const dishName = new Map((dishes ?? []).map((d) => [d.id as string, d.name as string]));
  const placeById = new Map(places.map((p) => [p.id, p]));
  return withText.flatMap((r) => {
    const p = placeById.get(r.place_id);
    return p ? [{
      id: r.id, comment: r.comment as string, quality: Number(r.quality_rating), createdAt: r.created_at,
      dishName: dishName.get(r.dish_id) ?? "Dish", place: { slug: p.slug, name: p.name, type: p.type },
    }] : [];
  });
}

// ───────────── Weekly menu ─────────────

export interface MenuRow extends MenuEntry {
  placeId: string;
  dish: Pick<Dish, "id" | "name" | "category" | "food_pref" | "price_inr">;
}

/** Whole weekly menu of one place (small: ≤ 7 days × 4 meals × a few dishes). */
export async function getWeeklyMenu(placeId: string): Promise<MenuRow[]> {
  const supabase = await createClient();
  const [{ data: items }, { data: dishes }] = await Promise.all([
    supabase.from("menu_items").select("id, place_id, dish_id, weekday, meal").eq("place_id", placeId).is("menu_date", null).limit(500),
    supabase.from("dishes").select("id, name, category, food_pref, price_inr").eq("place_id", placeId).eq("active", true),
  ]);
  const byId = new Map((dishes ?? []).map((d) => [d.id as string, { ...(d as unknown as MenuRow["dish"]), price_inr: toNum(d.price_inr) }]));
  return (items ?? []).flatMap((m) => {
    const dish = byId.get(m.dish_id);
    return dish ? [{ id: m.id, placeId: m.place_id, dishId: m.dish_id, weekday: Number(m.weekday), meal: m.meal as Meal, dish }] : [];
  });
}

export interface TodayEntry { placeId: string; dishId: string; meal: Meal }
export interface MenuState {
  /** Places whose menu is published per date (e.g. Gobble Mess). Only today's dishes exist for them on screen. */
  datedPlaceIds: Set<string>;
  /** Everything that is on the menu today: today's dated entries + the weekly pattern of places without dated menus. */
  today: TodayEntry[];
}

/** One query per request: which places publish dated menus, and what is on today's menu everywhere. */
export const getMenuState = cache(async (): Promise<MenuState> => {
  const supabase = await createClient();
  const rows = await fetchAll((a, b) => supabase.from("menu_items").select("place_id, dish_id, meal, menu_date, weekday").order("id").range(a, b));
  const datedPlaceIds = new Set<string>(rows.filter((r) => r.menu_date).map((r) => r.place_id as string));
  const date = todayIST(), weekday = weekdayIST();
  const today = rows
    .filter((r) => (r.menu_date ? r.menu_date === date : !datedPlaceIds.has(r.place_id) && Number(r.weekday) === weekday))
    .map((m) => ({ placeId: m.place_id as string, dishId: m.dish_id as string, meal: m.meal as Meal }));
  return { datedPlaceIds, today };
});

/** Today's menu entries for every place (Home, rating screen, Ask AI). The weekday argument is kept for older callers. */
export async function getMenuForWeekday(_weekday?: number): Promise<TodayEntry[]> {
  return (await getMenuState()).today;
}

export interface TagStat { dishId: string; placeId: string; tag: string; uses: number }

export async function getTagStats(placeId: string): Promise<TagStat[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("dish_tag_stats").select("*").eq("place_id", placeId).limit(1000);
  return (data ?? []).map((t) => ({ dishId: t.dish_id, placeId: t.place_id, tag: t.tag, uses: Number(t.uses) }));
}

export interface TodayMenuCard {
  place: Pick<Place, "id" | "slug" | "name" | "type">;
  meal: Meal;
  dishes: { id: string; name: string; category: string }[];
}

/** For each mess / food point with a menu today: the meal being served now (or the next one) and its dishes. */
export async function getTodayMenuCards(weekday: number, clockMeal: Meal, limit = 4): Promise<TodayMenuCard[]> {
  const menu = await getMenuForWeekday(weekday);
  if (!menu.length) return [];
  const supabase = await createClient();
  const [places, { data: dishes }] = await Promise.all([
    getPlaces(),
    supabase.from("dishes").select("id, name, category").in("id", [...new Set(menu.map((m) => m.dishId))]).eq("active", true),
  ]);
  const dishById = new Map((dishes ?? []).map((d) => [d.id as string, d as { id: string; name: string; category: string }]));
  const order: Meal[] = ["breakfast", "lunch", "snacks", "dinner"];
  const out: TodayMenuCard[] = [];
  for (const p of places) {
    if (p.type === "restaurant") continue;
    const mine = menu.filter((m) => m.placeId === p.id);
    if (!mine.length) continue;
    const meals = order.filter((m) => mine.some((x) => x.meal === m));
    const idx = order.indexOf(clockMeal);
    const meal = meals.includes(clockMeal) ? clockMeal : meals.find((m) => order.indexOf(m) > idx) ?? meals[meals.length - 1];
    const ds = mine.filter((x) => x.meal === meal).flatMap((x) => (dishById.get(x.dishId) ? [dishById.get(x.dishId)!] : []));
    if (ds.length) out.push({ place: { id: p.id, slug: p.slug, name: p.name, type: p.type }, meal, dishes: ds });
    if (out.length >= limit) break;
  }
  return out;
}

export interface CampusPulse { reviews: number; places: number; dishes: number; dishesReviewed: number }

/** Real platform totals for the home page. Nothing here is estimated or invented. */
export async function getCampusPulse(): Promise<CampusPulse> {
  const supabase = await createClient();
  const [places, { count: dishCount }, reviewed] = await Promise.all([
    getPlaces(),
    supabase.from("dishes").select("id", { count: "exact", head: true }).eq("active", true), // a count, not rows: no 1000-row cap
    fetchAll((a, b) => supabase.from("dish_stats").select("dish_id, review_count").gt("review_count", 0).order("dish_id").range(a, b)),
  ]);
  return {
    reviews: places.reduce((n, p) => n + p.stats.review_count, 0),
    places: places.length,
    dishes: dishCount ?? 0,
    dishesReviewed: reviewed.filter((r) => Number(r.review_count) > 0).length,
  };
}
