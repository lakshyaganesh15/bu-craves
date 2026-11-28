import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/session";
import { todayIST } from "@/lib/dates";
import { toNum } from "@/lib/rating";
import { PlateWheel } from "@/components/food/PlateWheel";
import { mixedCuisinePhotos, rateBackdropPhotos } from "@/lib/craving";
import { FoodBackdrop } from "@/components/food/FoodBackdrop";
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

  const wheelPhotos = mixedCuisinePhotos();
  return (
    <div className="space-y-4">
      <FoodBackdrop photos={rateBackdropPhotos()} />
      <section className="relative mx-auto max-w-xl overflow-hidden rounded-3xl bg-ink px-6 py-6 text-cream sm:px-8" aria-labelledby="rate-h">
        <span className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-brand/30 blur-3xl" aria-hidden="true" />
        <div className="relative grid grid-cols-[1fr_auto] items-center gap-3">
          <div>
            <p className="font-pixel text-[0.65rem] uppercase tracking-widest text-star">Quick rating</p>
            <h1 id="rate-h" className="font-display mt-2 text-[clamp(2.2rem,8vw,3.2rem)] font-semibold leading-[0.95] tracking-[-0.045em]">How was <span className="font-serif font-normal italic text-flame">it?</span></h1>
            <p className="mt-2 text-sm text-cream/70">Takes under 10 seconds.</p>
          </div>
          <PlateWheel photos={wheelPhotos} className="w-36 sm:w-44" />
        </div>
      </section>
      <RateForm places={ps} dishes={ds} today={today} menuToday={menu.map((m) => ({ dishId: m.dishId, meal: m.meal }))} initialPlaceId={initialPlace?.id ?? ""} initialDishId={initialDishId} initialMeal={isMeal(mealParam) ? mealParam : null} clockMeal={currentMealIST()} datedPlaceIds={[...menuState.datedPlaceIds]} startedMeals={startedMeals} />
    </div>
  );
}
