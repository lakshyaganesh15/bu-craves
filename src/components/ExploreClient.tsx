"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { RatingLine, LovedBadge, FoodPrefMark, NeverAgainBadge } from "./RatingLine";
import { compareBy, fmtPrice, lovedByStudents, type SortKey } from "@/lib/rating";
import { FOOD_PREF_LABEL, PLACE_TYPE_LABEL, type FoodPref, type PlaceType } from "@/lib/types";

export interface ExploreRow {
  dishId: string;
  dishName: string;
  category: string;
  price: number | null;
  foodPref: FoodPref;
  verified: boolean;
  placeSlug: string;
  placeName: string;
  placeType: PlaceType;
  reviewCount: number;
  avgQuality: number | null;
  avgDelivery: number | null;
  deliveryCount: number;
  neverAgainCount: number;
}

const SORTS: { key: SortKey; label: string }[] = [
  { key: "quality", label: "Best quality" },
  { key: "delivery", label: "Best delivery" },
  { key: "price", label: "Lowest price" },
  { key: "reviews", label: "Most reviewed" },
];
const PREFS: { key: "all" | FoodPref; label: string }[] = [
  { key: "all", label: "All" },
  { key: "veg", label: "Veg" },
  { key: "non_veg", label: "Non-veg" },
  { key: "egg", label: "Egg" },
];

/** Search + filter + sort entirely in the browser: no page reloads. */
export function ExploreClient({ rows, initialQuery, initialType, min }: {
  rows: ExploreRow[]; initialQuery: string; initialType: PlaceType | null; min: number;
}) {
  const [q, setQ] = useState(initialQuery);
  const [sort, setSort] = useState<SortKey>("quality");
  const [category, setCategory] = useState("all");
  const [pref, setPref] = useState<"all" | FoodPref>("all");
  const [ptype, setPtype] = useState<PlaceType | "all">(initialType ?? "all");

  const needle = q.trim().toLowerCase();
  const matched = useMemo(
    () => rows.filter((r) => !needle || [r.dishName, r.category, r.placeName].some((s) => s.toLowerCase().includes(needle))),
    [rows, needle],
  );
  const categories = useMemo(() => {
    const m = new Map<string, number>();
    matched.forEach((r) => m.set(r.category, (m.get(r.category) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [matched]);

  const shown = useMemo(() => {
    const list = matched.filter(
      (r) => (category === "all" || r.category === category) && (pref === "all" || r.foodPref === pref) && (ptype === "all" || r.placeType === ptype),
    );
    const cmp = compareBy(sort, min);
    return [...list].sort((a, b) =>
      cmp(
        { price: a.price, stats: { review_count: a.reviewCount, avg_quality: a.avgQuality, avg_delivery: a.avgDelivery, delivery_count: a.deliveryCount } },
        { price: b.price, stats: { review_count: b.reviewCount, avg_quality: b.avgQuality, avg_delivery: b.avgDelivery, delivery_count: b.deliveryCount } },
      ) || a.placeName.localeCompare(b.placeName),
    );
  }, [matched, category, pref, ptype, sort, min]);

  const placesCount = new Set(shown.map((r) => r.placeSlug)).size;

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="explore-q" className="sr-only">Search a dish or category</label>
        <div className="card flex items-center gap-2 p-2 pl-5">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#E85D32" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input id="explore-q" type="search" value={q} onChange={(e) => { setQ(e.target.value); setCategory("all"); }}
            placeholder="Search a dish or category, e.g. Biryani" autoComplete="off"
            className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-ink/45" />
          {q && <button onClick={() => setQ("")} className="btn btn-ghost !min-h-10 !px-3 text-sm" aria-label="Clear search">Clear</button>}
        </div>
      </div>

      {/* Sort */}
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink/50">Sort by</p>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Sort by">
          {SORTS.map((s) => (
            <button key={s.key} className="chip" aria-pressed={sort === s.key} onClick={() => setSort(s.key)}>{s.label}</button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-2">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Diet">
          {PREFS.map((p) => (
            <button key={p.key} className="chip" aria-pressed={pref === p.key} onClick={() => setPref(p.key)}>{p.label}</button>
          ))}
          <span className="mx-1 w-px self-stretch bg-line" />
          {(["all", "mess", "food_point", "restaurant"] as const).map((t) => (
            <button key={t} className="chip" aria-pressed={ptype === t} onClick={() => setPtype(t)}>
              {t === "all" ? "Any place" : PLACE_TYPE_LABEL[t]}
            </button>
          ))}
        </div>
        {categories.length > 1 && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Category">
            <button className="chip" aria-pressed={category === "all"} onClick={() => setCategory("all")}>All categories</button>
            {categories.map(([c, n]) => (
              <button key={c} className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{c} · {n}</button>
            ))}
          </div>
        )}
      </div>

      <p className="text-sm text-ink/60" aria-live="polite">
        {shown.length === 0 ? "No matches" : `${shown.length} item${shown.length === 1 ? "" : "s"} at ${placesCount} place${placesCount === 1 ? "" : "s"}`}
        {needle && ` for “${q.trim()}”`}
      </p>

      {shown.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="font-semibold">Nothing matches that yet</p>
          <p className="mt-1 text-sm text-ink/60">Try a different word or clear a filter.</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {shown.map((r) => {
            const loved = lovedByStudents({ review_count: r.reviewCount, avg_quality: r.avgQuality, avg_delivery: r.avgDelivery }, min);
            return (
              <li key={r.dishId} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FoodPrefMark pref={r.foodPref} />
                      <h3 className="truncate font-semibold">{r.dishName}</h3>
                    </div>
                    <Link href={`/places/${r.placeSlug}`} className="text-sm font-medium text-brand hover:underline">{r.placeName}</Link>
                    <span className="text-xs text-ink/50"> · {PLACE_TYPE_LABEL[r.placeType]}</span>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-semibold">{fmtPrice(r.price)}</p>
                    <p className="text-xs text-ink/50">{FOOD_PREF_LABEL[r.foodPref]}</p>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5">
                  <RatingLine label="Quality" avg={r.avgQuality} count={r.reviewCount} min={min} />
                  {r.placeType === "restaurant" && (
                    <RatingLine label="Delivery" avg={r.avgDelivery} count={r.deliveryCount} min={min} />
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {loved && <LovedBadge />}
                  {r.neverAgainCount > 0 && r.placeType !== "restaurant" && <NeverAgainBadge count={r.neverAgainCount} />}
                  {!r.verified && <span className="text-[11px] text-ink/40">unverified, editable</span>}
                  <Link href={`/rate?place=${r.placeSlug}&dish=${r.dishId}`} className="ml-auto text-sm font-semibold text-brand">Rate →</Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
