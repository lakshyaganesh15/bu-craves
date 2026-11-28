"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { FeaturedCard } from "./FeaturedCard";
import { DishThumb } from "./DishThumb";
import { imageFor } from "@/lib/photos";
import { LovedBadge, FoodPrefMark, NeverAgainBadge } from "./RatingLine";
import { ScoreRing } from "./ScoreRing";
import { DishArt } from "./art/DishArt";
import { IconArrow, IconSearch } from "./art/icons";
import { fmtPrice, lovedByStudents, ratingState, type SortKey } from "@/lib/rating";
import { ShareButton } from "./ShareButton";
import { outletOptions, filterAndSort, matchesQuery, type ExploreRow } from "@/lib/explore";
import { FOOD_PREF_LABEL, PLACE_TYPE_LABEL, type FoodPref, type PlaceType } from "@/lib/types";
export type { ExploreRow };

const SORTS: { key: SortKey; label: string; crown: string }[] = [
  { key: "quality", label: "Best quality", crown: "Best food" },
  { key: "delivery", label: "Best delivery", crown: "Fastest rated" },
  { key: "price", label: "Lowest price", crown: "Cheapest" },
  { key: "reviews", label: "Most reviewed", crown: "Most reviewed" },
];
const PREFS: { key: "all" | FoodPref; label: string; dot?: string }[] = [
  { key: "all", label: "All" },
  { key: "veg", label: "Veg", dot: "#52613B" },
  { key: "non_veg", label: "Non-veg", dot: "#b42318" },
  { key: "egg", label: "Egg", dot: "#F2BF55" },
];

/** Search + filter + sort entirely in the browser: no page reloads. */
export function ExploreClient({ rows, initialQuery, initialType, min }: {
  rows: ExploreRow[]; initialQuery: string; initialType: PlaceType | null; min: number;
}) {
  const reduce = useReducedMotion();
  const [q, setQ] = useState(initialQuery);
  const [sort, setSort] = useState<SortKey>("quality");
  const [category, setCategory] = useState("all");
  const [pref, setPref] = useState<"all" | FoodPref>("all");
  const [ptype, setPtype] = useState<PlaceType | "all">(initialType ?? "all");
  const [place, setPlace] = useState("all");
  const [budget, setBudget] = useState<number | null>(null);

  const [visible, setVisible] = useState(24);
  const needle = q.trim();
  const outlets = useMemo(() => outletOptions(rows).map((g) => ({ ...g, outlets: ptype === "all" || g.type === ptype ? g.outlets : [] })).filter((g) => g.outlets.length), [rows, ptype]);
  // Dish chips and their counts follow the search, the outlet, the place type and the veg filter, so "B2B" + "Drinks" works in two taps.
  const matched = useMemo(() => rows.filter((r) => matchesQuery(r, q) && (place === "all" || r.placeSlug === place) && (ptype === "all" || r.placeType === ptype) && (pref === "all" || r.foodPref === pref) && (budget == null || (r.price != null && r.price <= budget))), [rows, q, place, ptype, pref, budget]);
  const categories = useMemo(() => {
    const m = new Map<string, number>();
    matched.forEach((r) => m.set(r.category, (m.get(r.category) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [matched]);
  const shown = useMemo(
    () => filterAndSort(rows, q, { category, pref, ptype, place, maxPrice: budget }, sort, min),
    [rows, q, category, pref, ptype, place, budget, sort, min],
  );
  useEffect(() => setVisible(24), [q, category, pref, ptype, place, budget, sort]);
  // A chosen dish type that the new selection does not have falls back to "All dishes" instead of showing nothing.
  useEffect(() => { if (category !== "all" && !categories.some(([c]) => c === category)) setCategory("all"); }, [categories, category]);
  // Picking a place type that does not include the chosen outlet clears the outlet.
  useEffect(() => { if (place !== "all" && !outlets.some((g) => g.outlets.some((o) => o.slug === place))) setPlace("all"); }, [outlets, place]);
  const placesCount = new Set(shown.map((r) => r.placeSlug)).size;

  // "Top pick" ribbon: only when the leader really has data for the chosen sort.
  const leader = shown[0];
  const leaderOk = !!leader && shown.length > 1 && (
    sort === "quality" ? ratingState(leader.reviewCount, min) === "ok"
    : sort === "delivery" ? ratingState(leader.deliveryCount, min) === "ok"
    : sort === "price" ? leader.price != null
    : leader.reviewCount > 0);
  const crown = SORTS.find((s) => s.key === sort)!.crown;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 rounded-xl border border-ink/25 bg-paper p-2 pl-5 focus-within:border-brand">
        <label htmlFor="explore-q" className="sr-only">Search a dish or category</label>
        <IconSearch size={22} className="shrink-0 text-brand" strokeWidth={2.6} />
        <input id="explore-q" type="search" value={q} onChange={(e) => { setQ(e.target.value); setCategory("all"); }}
          placeholder="Search a dish or category, e.g. Biryani" autoComplete="off"
          className="h-12 min-w-0 flex-1 bg-transparent text-base font-medium outline-none placeholder:text-ink/45" />
        {q && <button onClick={() => setQ("")} className="btn btn-ghost !min-h-10 !px-4 text-sm" aria-label="Clear search">Clear</button>}
      </div>

      <div className="space-y-3">
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Sort by">
          <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.16em] text-ink/40">Sort</span>
          <LayoutGroup id="sort">
            {SORTS.map((s) => (
              <button key={s.key} className="chip" aria-pressed={sort === s.key} onClick={() => setSort(s.key)}>
                {sort === s.key && <motion.span layoutId="sort-dot" className="h-1.5 w-1.5 rounded-full bg-star" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                {s.label}
              </button>
            ))}
          </LayoutGroup>
        </div>
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filters">
          <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.16em] text-ink/40">Filter</span>
          {PREFS.map((p) => (
            <button key={p.key} className="chip" aria-pressed={pref === p.key} onClick={() => setPref(p.key)}>
              {p.dot && <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.dot }} />}{p.label}
            </button>
          ))}
          <span className="mx-1 h-6 w-px shrink-0 bg-line" />
          {(["all", "mess", "food_point", "restaurant"] as const).map((t) => (
            <button key={t} className="chip" aria-pressed={ptype === t} onClick={() => setPtype(t)}>
              {t === "all" ? "Any place" : PLACE_TYPE_LABEL[t]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Outlet">
          <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.16em] text-ink/40">Outlet</span>
          <label className="sr-only" htmlFor="explore-outlet">Choose an outlet</label>
          <select id="explore-outlet" value={place} onChange={(e) => { setPlace(e.target.value); setCategory("all"); }}
            className="chip !min-h-10 max-w-full cursor-pointer appearance-none bg-paper pr-10 font-semibold" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%2324211e' stroke-width='2'/%3E%3C/svg%3E\")", backgroundRepeat: "no-repeat", backgroundPosition: "right 12px center" }}>
            <option value="all">All outlets</option>
            {outlets.map((g) => (
              <optgroup key={g.type} label={g.label}>
                {g.outlets.map((o) => <option key={o.slug} value={o.slug}>{o.name} ({o.count})</option>)}
              </optgroup>
            ))}
          </select>
          {place !== "all" && <button type="button" className="text-sm font-semibold text-brand underline" onClick={() => setPlace("all")}>Show all outlets</button>}
        </div>
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Budget">
          <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.16em] text-ink/40">Budget</span>
          {([null, 100, 150, 250] as const).map((b) => (
            <button key={String(b)} className="chip" aria-pressed={budget === b} onClick={() => { setBudget(b); setCategory("all"); }}>{b == null ? "Any price" : `Under ₹${b}`}</button>
          ))}
        </div>
        {categories.length > 1 && (
          <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Category">
            <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.16em] text-ink/40">Dish</span>
            <button className="chip" aria-pressed={category === "all"} onClick={() => setCategory("all")}>All dishes</button>
            {categories.map(([c, n]) => (
              <button key={c} className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>
                <DishArt category={c} className="h-6 w-6" rounded="rounded-full" />{c}<span className="text-ink/40">{n}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-end justify-between" aria-live="polite">
        <h2 className="font-display text-2xl font-bold">
          {needle ? <>“{needle}” <span className="text-ink/40">·</span> </> : <>{place !== "all" ? (outlets.flatMap((g) => g.outlets).find((o) => o.slug === place)?.name ?? "") : "All dishes"}{category !== "all" ? ` · ${category}` : ""}{budget != null ? ` · under ₹${budget}` : ""} · </>}
          <span className="text-brand">{placesCount} place{placesCount === 1 ? "" : "s"}</span>
        </h2>
        <p className="text-sm text-ink/50">{shown.length} item{shown.length === 1 ? "" : "s"}</p>
      </div>

      {shown.length === 0 ? (
        <div className="card p-10 text-center">
          <DishArt category="plate" className="mx-auto h-20 w-20" rounded="rounded-xl" />
          <p className="font-display mt-4 text-xl font-bold">Nothing matches that yet</p>
          <p className="mt-1 text-sm text-ink/60">Try a different word, or clear a filter.</p>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          <AnimatePresence initial={false} mode="popLayout">
          {shown.slice(0, visible).map((r, idx) => {
            const loved = lovedByStudents({ review_count: r.reviewCount, avg_quality: r.avgQuality, avg_delivery: r.avgDelivery }, min);
            const isRest = r.placeType === "restaurant";
            const top = leaderOk && idx === 0;
            const featured = idx < 2 && shown.length > 3 && !needle;
            const hoverImg = featured ? null : imageFor(r.category, r.dishName, "landscape", r.foodPref);
            return (
              <motion.li key={r.dishId} layout={idx < 30 ? "position" : false} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}
                whileHover={reduce ? undefined : { scale: 1.03, transition: { type: "spring", stiffness: 260, damping: 22 } }}
                transition={{ duration: 0.3, delay: Math.min(idx, 8) * 0.03, ease: [0.22, 0.7, 0.2, 1] }} className="card card-hover group/card relative isolate flex flex-col overflow-hidden p-4 hover:z-20 hover:shadow-[0_22px_40px_-18px_rgba(36,33,30,.45)]">
                {hoverImg && hoverImg.kind === "photo" && (
                  <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-500 group-hover/card:opacity-100 group-focus-within/card:opacity-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={hoverImg.src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover/card:scale-110" />
                    <span className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,252,245,.02),rgba(255,252,245,.14)_55%,rgba(255,252,245,.3))]" />
                  </span>
                )}
                {top && (
                  <span className="font-pixel absolute right-3 top-3 z-10 rounded bg-brand px-2.5 py-1.5 text-[10px] text-cream">{crown}</span>
                )}
                {featured && (
                  <div className="mb-3">
                    <FeaturedCard href={`/places/${r.placeSlug}`} image={imageFor(r.category, r.dishName, "landscape", r.foodPref).src}
                      imageLabel={imageFor(r.category, r.dishName, "landscape", r.foodPref).label} category={r.category} name={r.dishName}>{null}</FeaturedCard>
                  </div>
                )}
                <div className="flex items-start gap-4">
                  {!featured && <DishThumb category={r.category} name={r.dishName} pref={r.foodPref} className="h-[4.5rem] w-[4.5rem]" />}
                  <div className="min-w-0 flex-1 rounded-lg py-1 pr-8 transition-colors duration-300 group-hover/card:bg-paper/90 group-hover/card:pl-2 group-focus-within/card:bg-paper/90">
                    <div className="flex items-center gap-2">
                      <FoodPrefMark pref={r.foodPref} />
                      <h3 className="truncate text-lg font-bold leading-tight">{r.dishName}</h3>
                    </div>
                    <Link href={`/places/${r.placeSlug}`} className="mt-0.5 inline-block text-[0.95rem] font-bold text-brand hover:underline">{r.placeName}</Link>
                    <p className="text-xs text-ink/50">{PLACE_TYPE_LABEL[r.placeType]} · {FOOD_PREF_LABEL[r.foodPref]}</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-lg bg-cream p-3 ring-1 ring-line transition-colors duration-300 group-hover/card:bg-cream/65 group-hover/card:ring-0">
                  <ScoreRing value={r.avgQuality} count={r.reviewCount} min={min} size={60} label="Food" />
                  {isRest && <ScoreRing value={r.avgDelivery} count={r.deliveryCount} min={min} size={60} label="Delivery" />}
                  <div className="ml-auto text-right">
                    <p className="font-display text-xl font-bold leading-none">{fmtPrice(r.price).replace("Price not listed", "—")}</p>
                    <p className="mt-1 max-w-[9rem] text-[11px] leading-tight text-ink/45">{r.price == null ? "price not listed" : r.priceNote ?? "per serving"}</p>
                    <p className="mt-2 text-xs font-semibold text-ink/60">{r.reviewCount} review{r.reviewCount === 1 ? "" : "s"}</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg p-1.5 -mx-1.5 transition-colors duration-300 group-hover/card:bg-paper/85">
                  {loved && <LovedBadge />}
                  {r.neverAgainCount > 0 && !isRest && <NeverAgainBadge count={r.neverAgainCount} />}
                  {!r.verified && <span className="text-[11px] text-ink/35">unverified, editable</span>}
                  <ShareButton className="ml-auto" text={`Try ${r.dishName} at ${r.placeName}${r.avgQuality != null && ratingState(r.reviewCount, min) === "ok" ? `, rated ${r.avgQuality.toFixed(1)}/5 by Bennett students` : ""} on BU Craves`} path={`/places/${r.placeSlug}`} />
                  <Link href={`/rate?place=${r.placeSlug}&dish=${r.dishId}`} className="btn btn-ghost !min-h-9 !px-4 text-sm">Rate <IconArrow size={15} /></Link>
                </div>
              </motion.li>
            );
          })}
          </AnimatePresence>
        </ul>
      )}
      {shown.length > visible && (
        <div className="pt-2 text-center"><button className="btn btn-ghost" onClick={() => setVisible((v) => v + 24)}>Show more ({shown.length - visible} left)</button></div>
      )}
    </div>
  );
}
