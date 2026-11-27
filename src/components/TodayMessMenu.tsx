import Link from "next/link";
import { DishThumb } from "./DishThumb";
import { FoodPrefMark } from "./RatingLine";
import { MealIcon } from "./MealIcon";
import { IconArrow } from "./art/icons";
import { MEALS, mealStarted, sortForMeal, type Meal } from "@/lib/menu";
import { fmtRating } from "@/lib/rating";
import type { FoodPref } from "@/lib/types";

export interface TodayDish { id: string; name: string; category: string; foodPref: FoodPref; meal: Meal; avg: number | null; count: number }

/**
 * Today's menu of a mess that publishes a menu per day: Breakfast, Lunch, Evening Snacks, Dinner in separate sections,
 * main food first and drinks last. Only these dishes can be rated today, and a meal can be rated once it has started.
 */
export function TodayMessMenu({ placeSlug, dateLabel, dishes, servingNow, now = new Date() }: { placeSlug: string; dateLabel: string; dishes: TodayDish[]; servingNow: Meal | null; now?: Date }) {
  const meals = MEALS.map((m) => ({ ...m, dishes: sortForMeal(dishes.filter((d) => d.meal === m.key)) }));
  if (dishes.length === 0) {
    return <div className="card p-6 text-center text-ink/60"><p className="font-display text-lg font-bold text-ink">Today&apos;s menu isn&apos;t published yet</p><p className="mt-1 text-sm">Check back soon. Ratings open when the menu is up and the meal has started.</p></div>;
  }
  return (
    <div className="space-y-5">
      <p className="rounded-lg bg-olive-50 px-4 py-3 text-sm font-medium text-leaf ring-1 ring-olive-100">
        {dateLabel} · Only today&apos;s food is shown. You can rate a meal once it has started, until the end of the day.
      </p>
      {meals.map((m) => {
        if (m.dishes.length === 0) return null;
        const started = mealStarted(m.key, now);
        const live = m.key === servingNow;
        return (
          <section key={m.key} aria-label={m.label} className="card p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center gap-3 border-b border-line pb-3">
              <MealIcon meal={m.key} live={live} />
              <h3 className="font-display text-2xl font-semibold tracking-[-0.02em]">{m.label}</h3>
              <span className="tabular text-xs text-ink/50">{m.time}</span>
              {live ? <span className="font-pixel ml-auto rounded bg-brand px-2 py-1 text-[10px] text-cream">Serving now</span>
                : !started ? <span className="ml-auto rounded-full bg-sand px-3 py-1 text-xs font-bold text-ink/60">Rating opens at {m.time.split(" – ")[0]}{/AM|PM/.test(m.time.split(" – ")[0]) ? "" : ` ${m.time.slice(-2)}`}</span>
                : <span className="ml-auto rounded-full bg-olive-50 px-3 py-1 text-xs font-bold text-leaf">Open for rating</span>}
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {m.dishes.map((d) => (
                <li key={`${m.key}-${d.id}`} className="flex items-center gap-3 rounded-lg border border-line bg-paper p-2.5">
                  <DishThumb category={d.category} name={d.name} pref={d.foodPref} className="h-11 w-11" rounded="rounded-md" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-medium"><FoodPrefMark pref={d.foodPref} />{d.name}</p>
                    <p className="text-xs text-ink/50">{d.category}{d.count > 0 ? ` · ${fmtRating(d.avg)}★ (${d.count})` : " · no ratings yet"}</p>
                  </div>
                  {started
                    ? <Link href={`/rate?place=${placeSlug}&dish=${d.id}&meal=${m.key}`} className="btn btn-ghost !min-h-9 !px-3 text-sm">Rate <IconArrow size={14} /></Link>
                    : <span className="rounded-full bg-sand px-2.5 py-1 text-[11px] font-bold text-ink/45">Not yet</span>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
