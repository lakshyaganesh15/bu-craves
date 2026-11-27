"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { DishThumb } from "./DishThumb";
import { FoodPrefMark } from "./RatingLine";
import { MealIcon } from "./MealIcon";
import { IconArrow } from "./art/icons";
import { MEALS, WEEKDAYS, type Meal } from "@/lib/menu";
import { fmtPrice } from "@/lib/rating";
import type { FoodPref } from "@/lib/types";

export interface MenuDish { id: string; name: string; category: string; foodPref: FoodPref; price: number | null; weekday: number; meal: Meal }

/** Weekly menu with instant day switching (no reload). Today is marked; the meal being served says "Serving now". */
export function MenuByDay({ placeSlug, items, today, servingNow }: { placeSlug: string; items: MenuDish[]; today: number; servingNow: Meal | null }) {
  const [day, setDay] = useState(today);
  const meals = MEALS.map((m) => ({ ...m, dishes: items.filter((i) => i.weekday === day && i.meal === m.key) })).filter((m) => m.dishes.length);
  return (
    <div className="card p-4 sm:p-6">
      <LayoutGroup id="days">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Day of the week">
          {WEEKDAYS.map((d) => (
            <button key={d.n} aria-pressed={day === d.n} onClick={() => setDay(d.n)}
              className="relative flex min-h-14 min-w-14 flex-1 flex-col items-center justify-center rounded-lg px-3 text-center transition-colors hover:bg-sand/60">
              {day === d.n && <motion.span layoutId="day-pill" className="absolute inset-0 rounded-lg bg-ink" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              <span className={`relative text-sm font-semibold ${day === d.n ? "text-cream" : ""}`}>{d.short}</span>
              <span className={`relative text-[10px] font-medium ${day === d.n ? "text-cream/70" : d.n === today ? "text-brand-600" : "text-ink/35"}`}>{d.n === today ? "Today" : "·"}</span>
            </button>
          ))}
        </div>
      </LayoutGroup>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={day} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease: [0.22, 0.7, 0.2, 1] }} className="mt-5 space-y-7">
          {meals.length === 0 && <p className="rounded-lg bg-cream p-4 text-center text-sm text-ink/60">No menu listed for {WEEKDAYS[day - 1].long}.</p>}
          {meals.map((m) => {
            const now = day === today && m.key === servingNow;
            return (
              <section key={m.key} aria-label={m.label}>
                <div className="mb-3 flex items-center gap-3 border-b border-line pb-2">
                  <MealIcon meal={m.key} live={now} />
                  <h3 className="font-display text-2xl font-semibold tracking-[-0.02em]">{m.label}</h3>
                  <span className="tabular text-xs text-ink/50">{m.time}</span>
                  {now && <span className="font-pixel ml-auto rounded bg-brand px-2 py-1 text-[10px] text-cream">Serving now</span>}
                </div>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {m.dishes.map((d) => (
                    <li key={d.id} className="flex items-center gap-3 rounded-lg border border-line bg-paper p-2.5">
                      <DishThumb category={d.category} name={d.name} pref={d.foodPref} className="h-11 w-11" rounded="rounded-md" />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 truncate font-medium"><FoodPrefMark pref={d.foodPref} />{d.name}</p>
                        <p className="text-xs text-ink/50">{d.price != null ? fmtPrice(d.price) : d.category}</p>
                      </div>
                      {day === today && <Link href={`/rate?place=${placeSlug}&dish=${d.id}&meal=${m.key}`} className="btn btn-ghost !min-h-9 !px-3 text-sm">Rate <IconArrow size={14} /></Link>}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
