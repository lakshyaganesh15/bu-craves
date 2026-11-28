"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { submitReview } from "@/actions/reviews";
import { EMPTY_DRAFT, ReviewFields, type ReviewDraft } from "./ReviewFields";
import { FoodPrefMark } from "./RatingLine";
import { DishThumb } from "./DishThumb";
import { IconCheck } from "./art/icons";
import { ChefCelebrate } from "./pixel/PixelSprite";
import { PLACE_TYPE_PLURAL, type FoodPref, type PlaceType } from "@/lib/types";
import { MEALS, MEAL_LABEL, isMeal, sortForMeal, type Meal } from "@/lib/menu";
import { MealIcon } from "./MealIcon";

export interface RatePlace { id: string; slug: string; name: string; type: PlaceType }
export interface RateDish { id: string; placeId: string; name: string; category: string; foodPref: FoodPref }
export interface TodayReview { dishId: string; quality: number; delivery: number | null; comment: string | null; neverAgain: boolean; tags: string[]; meal: string | null }
export interface MenuToday { dishId: string; meal: Meal }


export function RateForm({ places, dishes, today, menuToday, initialPlaceId, initialDishId, initialMeal, clockMeal, datedPlaceIds = [], startedMeals = [] }: {
  places: RatePlace[]; dishes: RateDish[]; today: TodayReview[]; menuToday: MenuToday[]; initialPlaceId: string; initialDishId: string; initialMeal: Meal | null; clockMeal: Meal;
  /** Places with a menu per date (Gobble Mess): only today's dishes are listed, in the meals they are served, once the meal has started. */
  datedPlaceIds?: string[]; startedMeals?: Meal[];
}) {
  const todayMap = useMemo(() => new Map(today.map((t) => [t.dishId, t])), [today]);
  const draftFor = (dishId: string): ReviewDraft => {
    const t = todayMap.get(dishId);
    return t ? { quality: t.quality, delivery: t.delivery ?? 0, comment: t.comment ?? "", neverAgain: t.neverAgain, tags: t.tags } : EMPTY_DRAFT;
  };

  const [placeId, setPlaceId] = useState(initialPlaceId);
  const [dishId, setDishId] = useState(initialDishId);
  const [draft, setDraft] = useState<ReviewDraft>(() => draftFor(initialDishId));
  const menuByDish = useMemo(() => {
    const m = new Map<string, Meal[]>();
    menuToday.forEach((x) => m.set(x.dishId, [...(m.get(x.dishId) ?? []), x.meal]));
    return m;
  }, [menuToday]);
  const mealFor = (dishId: string, fallback: Meal): Meal => {
    const t = todayMap.get(dishId);
    if (t?.meal && isMeal(t.meal)) return t.meal;
    const onMenu = menuByDish.get(dishId);
    if (onMenu?.length) {
      const open = onMenu.filter((x) => startedMeals.includes(x));
      return onMenu.includes(fallback) && (open.includes(fallback) || !open.length) ? fallback : (open[0] ?? onMenu[0]);
    }
    return fallback;
  };
  const [meal, setMeal] = useState<Meal>(() => (initialMeal ?? (initialDishId ? mealFor(initialDishId, clockMeal) : clockMeal)));
  const [dishQuery, setDishQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ mode: "created" | "updated"; slug: string } | null>(null);
  const [pending, start] = useTransition();

  const place = places.find((p) => p.id === placeId);
  const dated = datedPlaceIds.includes(placeId);
  const placeDishesRaw = dishes.filter((d) => d.placeId === placeId);
  const placeDishes = dated
    ? sortForMeal(placeDishesRaw) // today's food only (the server already filtered): main food first, drinks last
    : placeDishesRaw.sort((a, b) => Number(menuByDish.has(b.id)) - Number(menuByDish.has(a.id)) || a.name.localeCompare(b.name));
  const mealOptions = dated && dishId ? MEALS.filter((m) => menuByDish.get(dishId)?.includes(m.key)) : MEALS;
  const mealClosed = dated && !!dishId && !startedMeals.includes(meal);
  const isRestaurant = place?.type === "restaurant";
  const dq = dishQuery.trim().toLowerCase();
  const matching = dq ? placeDishes.filter((d) => d.name.toLowerCase().includes(dq) || d.category.toLowerCase().includes(dq)) : placeDishes;
  const LIMIT = 12;
  let listed = dq || showAll || dated ? matching : matching.slice(0, LIMIT);
  const picked = placeDishes.find((d) => d.id === dishId);
  if (picked && !listed.some((d) => d.id === picked.id)) listed = [picked, ...listed];
  const existing = dishId ? todayMap.get(dishId) : undefined;
  const step = !place ? 1 : !dishId ? 2 : 3;

  function pickPlace(id: string) {
    setPlaceId(id); setError(""); setDishQuery(""); setShowAll(false);
    const ds = dishes.filter((d) => d.placeId === id);
    const first = ds.length === 1 ? ds[0].id : "";
    setDishId(first); setDraft(draftFor(first));
  }
  function pickDish(id: string, forMeal?: Meal) { setDishId(id); setDraft(draftFor(id)); setMeal((m) => forMeal ?? mealFor(id, m)); setError(""); }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!place || !dishId) return setError("Choose a place and a dish first.");
    if (!draft.quality) return setError("Tap the stars to rate the food.");
    if (isRestaurant && !draft.delivery) return setError("Please rate the delivery too.");
    if (mealClosed) return setError(`${MEAL_LABEL[meal]} hasn't started yet. You can rate it from ${MEALS.find((m) => m.key === meal)?.time.split(" – ")[0]} ${MEALS.find((m) => m.key === meal)?.time.slice(-2)}.`);
    start(async () => {
      const res = await submitReview({
        placeId, dishId, quality: draft.quality, delivery: isRestaurant ? draft.delivery : null,
        comment: draft.comment, neverAgain: !isRestaurant && draft.neverAgain,
        tags: draft.tags, meal: isRestaurant ? null : meal,
      });
      if (res.ok) setDone({ mode: res.mode ?? "created", slug: res.placeSlug ?? place.slug });
      else setError(res.error ?? "Something went wrong.");
    });
  }

  if (done) {
    return (
      <div className="card mx-auto max-w-md overflow-hidden p-8 text-center" data-ambient>
        <div className="flex justify-center pt-6"><ChefCelebrate size={5} /></div>
        <h2 className="font-display mt-4 text-3xl font-semibold tracking-[-0.03em]" role="status">{done.mode === "updated" ? "Review updated" : "Thank you, chef."}</h2>
        <p className="mt-1 text-ink/65">{done.mode === "updated" ? "Your changes are now part of the averages." : "Your rating is now part of the averages."}</p>
        <div className="mt-7 flex flex-col gap-2.5">
          <Link href={`/places/${done.slug}`} className="btn btn-primary">See {place?.name}</Link>
          <button className="btn btn-ghost" onClick={() => { setDone(null); setDishId(""); setDraft(EMPTY_DRAFT); }}>Rate another dish</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card mx-auto max-w-xl space-y-7 !bg-paper/90 p-5 backdrop-blur-sm sm:p-8" noValidate>
      <ol className="flex items-center gap-2 text-xs font-extrabold" aria-label="Progress">
        {["Place", "Dish", "Rate"].map((t, i) => (
          <li key={t} className="flex flex-1 items-center gap-2">
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition ${step > i + 1 ? "bg-leaf text-cream" : step === i + 1 ? "bg-brand text-cream" : "bg-sand text-ink/40"}`}>
              {step > i + 1 ? <IconCheck size={14} /> : i + 1}
            </span>
            <span className={step >= i + 1 ? "text-ink" : "text-ink/35"}>{t}</span>
            {i < 2 && <span className={`h-0.5 flex-1 rounded ${step > i + 1 ? "bg-leaf" : "bg-line"}`} />}
          </li>
        ))}
      </ol>

      <div>
        <label htmlFor="place" className="mb-1.5 block text-sm font-extrabold">Where did you eat?</label>
        <select id="place" className="input !font-semibold" value={placeId} onChange={(e) => pickPlace(e.target.value)}>
          <option value="">Choose a place…</option>
          {(["mess", "food_point", "restaurant"] as const).map((t) => (
            <optgroup key={t} label={PLACE_TYPE_PLURAL[t]}>
              {places.filter((p) => p.type === t).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </optgroup>
          ))}
        </select>
      </div>

      {place && (
        <div>
          <p className="mb-2 text-sm font-extrabold">Which dish?</p>
          {placeDishes.length === 0 ? (
            <p className="text-sm text-ink/60">No dishes listed here yet. An admin can add some.</p>
          ) : (
            <>
            {placeDishes.length > 8 && (
              <div className="mb-3">
                <label htmlFor="dish-search" className="sr-only">Search dishes</label>
                <input id="dish-search" type="search" className="input" value={dishQuery} onChange={(e) => setDishQuery(e.target.value)} placeholder={`Search ${placeDishes.length} dishes…`} autoComplete="off" />
              </div>
            )}
            {matching.length === 0 && <p className="text-sm text-ink/55">No dish matches “{dishQuery}”.</p>}
            {dated ? (
              <div className="space-y-6" aria-label="Today's menu by meal">
                {MEALS.map((m) => {
                  const inMeal = placeDishes.filter((d) => menuByDish.get(d.id)?.includes(m.key) && (!dq || d.name.toLowerCase().includes(dq) || d.category.toLowerCase().includes(dq)));
                  if (inMeal.length === 0) return null;
                  const open = startedMeals.includes(m.key);
                  return (
                    <section key={m.key} aria-label={m.label}>
                      <div className="mb-2 flex flex-wrap items-center gap-2 border-b border-line pb-2">
                        <MealIcon meal={m.key} size={2} />
                        <h3 className="font-display text-xl font-semibold">{m.label}</h3>
                        <span className="tabular text-xs text-ink/45">{m.time}</span>
                        <span className={`ml-auto rounded-full px-2.5 py-0.5 text-[11px] font-bold ${open ? "bg-olive-50 text-leaf" : "bg-sand text-ink/55"}`}>{open ? "Open for rating" : `Opens ${m.time.split(" – ")[0]} ${m.time.slice(-2)}`}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label={`${m.label} dishes`}>
                        {inMeal.map((d) => {
                          const on = dishId === d.id && meal === m.key;
                          return (
                            <button type="button" key={`${m.key}-${d.id}`} role="radio" aria-checked={on} onClick={() => pickDish(d.id, m.key)}
                              className={`group relative flex flex-col items-center gap-2 rounded-lg border-2 p-2.5 text-center transition ${on ? "border-brand bg-brand-50" : "border-line bg-white hover:border-ink/40"} ${open ? "" : "opacity-70"}`}>
                              <DishThumb category={d.category} name={d.name} pref={d.foodPref} className="h-16 w-full" rounded="rounded-lg" />
                              <span className="flex items-center gap-1.5 text-sm font-bold leading-tight"><FoodPrefMark pref={d.foodPref} />{d.name}</span>
                              {on && <span className="star-pop absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white shadow"><IconCheck size={13} /></span>}
                              {todayMap.has(d.id) && todayMap.get(d.id)?.meal === m.key ? <span className="text-[10px] font-bold text-amber-700">rated today</span> : <span className="text-[10px] font-semibold text-ink/40">{d.category}</span>}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            ) : (
            <>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Dish">
              {listed.map((d) => {
                const on = dishId === d.id;
                return (
                  <button type="button" key={d.id} role="radio" aria-checked={on} onClick={() => pickDish(d.id)}
                    className={`group relative flex flex-col items-center gap-2 rounded-lg border-2 p-2.5 text-center transition ${on ? "border-brand bg-brand-50" : "border-line bg-white hover:border-ink/40"}`}>
                    <DishThumb category={d.category} name={d.name} pref={d.foodPref} className="h-16 w-full" rounded="rounded-lg" />
                    <span className="flex items-center gap-1.5 text-sm font-bold leading-tight"><FoodPrefMark pref={d.foodPref} />{d.name}</span>
                    {on && <span className="star-pop absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white shadow"><IconCheck size={13} /></span>}
                    {todayMap.has(d.id) ? <span className="text-[10px] font-bold text-amber-700">rated today</span>
                      : menuByDish.has(d.id) && <span className="text-[10px] font-bold text-leaf">On today&apos;s menu</span>}
                  </button>
                );
              })}
            </div>
            {!dq && !showAll && matching.length > LIMIT && (
              <button type="button" className="btn btn-ghost mt-3 w-full" onClick={() => setShowAll(true)}>Show all {matching.length} dishes</button>
            )}
            </>
            )}
            </>
          )}
        </div>
      )}

      {dishId && (
        <>
          {existing && (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200" role="status">
              You already rated this dish today — saving will <strong>update</strong> your review.
            </p>
          )}
          {!isRestaurant && !dated && (
            <div>
              <p className="mb-2 text-sm font-extrabold">Which meal?</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Meal">
                {mealOptions.map((m) => (
                  <button type="button" key={m.key} role="radio" aria-checked={meal === m.key} aria-pressed={meal === m.key} className="chip" onClick={() => setMeal(m.key)}>
                    <MealIcon meal={m.key} size={2} />{m.label}{dated && !startedMeals.includes(m.key) ? <span className="text-[10px] font-bold text-ink/45"> · opens {m.time.split(" – ")[0]} {m.time.slice(-2)}</span> : null}
                  </button>
                ))}
              </div>
              {mealClosed
                ? <p className="mt-1.5 text-xs font-semibold text-amber-700">{MEAL_LABEL[meal]} hasn&apos;t started yet. You can rate it once it starts, until the end of the day.</p>
                : <p className="mt-1.5 text-xs text-ink/45">Shown to the kitchen as {MEAL_LABEL[meal].toLowerCase()} feedback.</p>}
            </div>
          )}
          {dated && <p className={`text-sm font-semibold ${mealClosed ? "text-amber-700" : "text-ink/55"}`}>{mealClosed ? `${MEAL_LABEL[meal]} hasn\u2019t started yet. You can rate it once it starts, until the end of the day.` : `Rating ${MEAL_LABEL[meal].toLowerCase()}.`}</p>}
          <ReviewFields draft={draft} onChange={setDraft} isRestaurant={!!isRestaurant} />
        </>
      )}

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

      <button className="btn btn-primary w-full !min-h-14 text-base" disabled={pending || !dishId || mealClosed}>
        {pending ? "Saving…" : existing ? "Update my rating" : "Submit rating"}
      </button>
    </form>
  );
}
