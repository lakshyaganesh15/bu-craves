import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/session";
import { todayIST } from "@/lib/dates";
import { toNum } from "@/lib/rating";
import { RateForm, type RateDish, type RatePlace, type TodayReview } from "@/components/RateForm";
import { getMenuState } from "@/lib/queries";
import { fetchAll } from "@/lib/fetch-all";
import { MEALS, currentMealIST, isMeal, mealStarted } from "@/lib/menu";
import { isUuid } from "@/lib/validation";
import { redirect } from "next/navigation";

export const metadata = { title: "Rate" };

export default async function RatePage({ searchParams }: { searchParams: Promise<{ place?: string; dish?: string; meal?: string }> }) {
  const me = await getCurrentUser();
  if (!me) redirect("/login?next=/rate");
  const { place: placeSlug, dish: dishParam, meal: mealParam } = await searchParams;
  const supabase = await createClient();

  const [{ data: places }, dishes, { data: mine }, menuState] = await Promise.all([
    supabase.from("places").select("id, slug, name, type").eq("active", true).order("name"),
    fetchAll((a, b) => supabase.from("dishes").select("id, place_id, name, category, food_pref").eq("active", true).order("id").range(a, b)),
    supabase.from("reviews").select("dish_id, quality_rating, delivery_rating, comment, never_again, tags, meal").eq("user_id", me.id).eq("review_date", todayIST()),
    getMenuState(),
  ]);

  const ps: RatePlace[] = (places ?? []).map((p) => ({ id: p.id, slug: p.slug, name: p.name, type: p.type }));
  const menu = menuState.today;
  const onToday = new Set(menu.map((m) => m.dishId));
  const startedMeals = MEALS.map((m) => m.key).filter((k) => mealStarted(k));
  const ds: RateDish[] = dishes.filter((d) => !menuState.datedPlaceIds.has(d.place_id) || onToday.has(d.id)).map((d) => ({ id: d.id, placeId: d.place_id, name: d.name, category: d.category, foodPref: d.food_pref }));
  const today: TodayReview[] = (mine ?? []).map((r) => ({
    dishId: r.dish_id, quality: Number(r.quality_rating), delivery: toNum(r.delivery_rating), comment: r.comment, neverAgain: r.never_again, tags: (r.tags as string[] | null) ?? [], meal: r.meal,
  }));

  const initialDish = isUuid(dishParam) ? ds.find((d) => d.id === dishParam) : undefined;
  const initialPlace = initialDish ? ps.find((p) => p.id === initialDish.placeId) : ps.find((p) => p.slug === placeSlug);
  const initialDishId = initialDish?.id ?? (initialPlace && ds.filter((d) => d.placeId === initialPlace.id).length === 1 ? ds.find((d) => d.placeId === initialPlace.id)!.id : "");

  return (
    <div className="space-y-4">
      <div className="text-center">
        <p className="kicker">Quick rating</p>
        <h1 className="font-display mt-1 text-4xl font-bold leading-tight sm:text-5xl">How was it?</h1>
        <p className="mt-1 text-ink/60">Takes under 10 seconds.</p>
      </div>
      <RateForm places={ps} dishes={ds} today={today} menuToday={menu.map((m) => ({ dishId: m.dishId, meal: m.meal }))} initialPlaceId={initialPlace?.id ?? ""} initialDishId={initialDishId} initialMeal={isMeal(mealParam) ? mealParam : null} clockMeal={currentMealIST()} datedPlaceIds={[...menuState.datedPlaceIds]} startedMeals={startedMeals} />
    </div>
  );
}
