"use client";
import Link from "next/link";
import { useState } from "react";
import { DishArt } from "./art/DishArt";
import { FoodPrefMark } from "./RatingLine";
import { IconArrow } from "./art/icons";
import { MEALS, WEEKDAYS, type Meal } from "@/lib/menu";
import { fmtPrice } from "@/lib/rating";
import type { FoodPref } from "@/lib/types";

export interface MenuDish { id: string; name: string; category: string; foodPref: FoodPref; price: number | null; weekday: number; meal: Meal }

/** Weekly menu with instant day switching (no reload). Today is highlighted; the meal being served is marked "Serving now". */
export function MenuByDay({ placeSlug, items, today, servingNow }: { placeSlug: string; items: MenuDish[]; today: number; servingNow: Meal | null }) {
  const [day, setDay] = useState(today);
  const meals = MEALS.map((m) => ({ ...m, dishes: items.filter((i) => i.weekday === day && i.meal === m.key) })).filter((m) => m.dishes.length);
  return (
    <div className="card p-4 sm:p-6">
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Day of the week">
        {WEEKDAYS.map((d) => (
          <button key={d.n} className="chip !min-h-12 flex-col !gap-0 !px-4 !py-1.5" aria-pressed={day === d.n} onClick={() => setDay(d.n)}>
            <span className="text-[13px] font-extrabold">{d.short}</span>
            <span className={`text-[10px] font-bold ${day === d.n ? "text-white/70" : d.n === today ? "text-brand" : "text-ink/35"}`}>{d.n === today ? "Today" : "·"}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-6" aria-live="polite">
        {meals.length === 0 && <p className="rounded-2xl bg-cream p-4 text-center text-sm text-ink/55">No menu listed for {WEEKDAYS[day - 1].long}.</p>}
        {meals.map((m) => (
          <section key={m.key} aria-label={m.label}>
            <div className="mb-2 flex items-center gap-2">
              <h3 className="font-display text-xl font-bold">{m.label}</h3>
              <span className="text-xs font-semibold text-ink/45">{m.time}</span>
              {day === today && m.key === servingNow && <span className="rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">Serving now</span>}
            </div>
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {m.dishes.map((d) => (
                <li key={d.id} className="flex items-center gap-3 rounded-2xl bg-cream/70 p-2.5 ring-1 ring-line/70">
                  <DishArt category={d.category} name={d.name} className="h-12 w-12" rounded="rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-bold"><FoodPrefMark pref={d.foodPref} />{d.name}</p>
                    <p className="text-xs text-ink/50">{d.price != null ? fmtPrice(d.price) : d.category}</p>
                  </div>
                  {day === today && (
                    <Link href={`/rate?place=${placeSlug}&dish=${d.id}&meal=${m.key}`} className="btn btn-ghost !min-h-9 !px-3.5 text-sm">Rate <IconArrow size={14} /></Link>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
