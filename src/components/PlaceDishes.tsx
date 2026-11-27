"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DishThumb } from "./DishThumb";
import { FoodPrefMark, LovedBadge, NeverAgainBadge } from "./RatingLine";
import { ScoreRing } from "./ScoreRing";
import { IconArrow, IconSearch } from "./art/icons";
import { fmtPrice, lovedByStudents } from "@/lib/rating";
import { isNegativeTag, tagLabel } from "@/lib/tags";
import type { FoodPref } from "@/lib/types";

export interface PlaceDish {
  id: string; name: string; category: string; foodPref: FoodPref; verified: boolean;
  price: number | null; priceNote: string | null;
  reviewCount: number; avgQuality: number | null; avgDelivery: number | null; deliveryCount: number; neverAgainCount: number;
  tags: { tag: string; uses: number }[];
}

const PAGE = 12;

/** The dishes of one place, with search + category filter + "show more" (some outlets have 100+ dishes). */
export function PlaceDishes({ placeSlug, dishes, isRestaurant, min }: { placeSlug: string; dishes: PlaceDish[]; isRestaurant: boolean; min: number }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [visible, setVisible] = useState(PAGE);
  useEffect(() => setVisible(PAGE), [q, cat]);

  const categories = useMemo(() => {
    const m = new Map<string, number>();
    dishes.forEach((d) => m.set(d.category, (m.get(d.category) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [dishes]);
  const needle = q.trim().toLowerCase();
  const shown = useMemo(
    () => dishes.filter((d) => (cat === "all" || d.category === cat) && (!needle || d.name.toLowerCase().includes(needle) || d.category.toLowerCase().includes(needle))),
    [dishes, cat, needle],
  );

  if (dishes.length === 0) return <p className="card p-5 text-ink/60">No dishes listed yet.</p>;
  return (
    <div className="space-y-4">
      {dishes.length > 8 && (
        <div className="space-y-3">
          <div className="glass flex items-center gap-2 rounded-full p-1.5 pl-4 ring-1 ring-brand/10 focus-within:ring-2 focus-within:ring-brand/40">
            <IconSearch size={18} className="shrink-0 text-brand" strokeWidth={2.6} />
            <label htmlFor="dish-q" className="sr-only">Search dishes here</label>
            <input id="dish-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${dishes.length} dishes…`} autoComplete="off"
              className="h-10 min-w-0 flex-1 bg-transparent text-[0.95rem] font-medium outline-none placeholder:text-ink/45" />
          </div>
          {categories.length > 1 && (
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Category">
              <button className="chip" aria-pressed={cat === "all"} onClick={() => setCat("all")}>All · {dishes.length}</button>
              {categories.map(([c, n]) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c} · {n}</button>)}
            </div>
          )}
        </div>
      )}

      {shown.length === 0 ? <p className="card p-5 text-center text-ink/60">No dishes match.</p> : (
        <ul className="grid gap-4 md:grid-cols-2">
          {shown.slice(0, visible).map((d, i) => {
            const stats = { review_count: d.reviewCount, avg_quality: d.avgQuality, avg_delivery: d.avgDelivery };
            return (
              <li key={d.id} className="reveal card card-hover p-4" style={{ ["--i" as string]: Math.min(i, 8) }}>
                <div className="flex items-start gap-4">
                  <DishThumb category={d.category} name={d.name} pref={d.foodPref} className="h-[4.25rem] w-[4.25rem]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><FoodPrefMark pref={d.foodPref} /><h3 className="truncate text-lg font-bold">{d.name}</h3></div>
                    <p className="text-xs text-ink/50">{d.category}{!d.verified && " · unverified, editable"}</p>
                    <p className="mt-1 text-sm font-bold">{fmtPrice(d.price)}</p>
                    {d.priceNote && <p className="text-[11px] leading-tight text-ink/45">{d.priceNote}</p>}
                  </div>
                </div>
                {d.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {[...d.tags].sort((a, b) => b.uses - a.uses).slice(0, 3).map((t) => (
                      <span key={t.tag} className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${isNegativeTag(t.tag) ? "bg-red-50 text-red-700" : "bg-olive-50 text-leaf"}`}>{tagLabel(t.tag)} ×{t.uses}</span>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-cream p-3 ring-1 ring-line">
                  <ScoreRing value={d.avgQuality} count={d.reviewCount} min={min} size={52} label="Food" />
                  {isRestaurant && <ScoreRing value={d.avgDelivery} count={d.deliveryCount} min={min} size={52} label="Delivery" />}
                  <div className="ml-auto flex flex-col items-end gap-1.5">
                    {lovedByStudents(stats, min) && <LovedBadge />}
                    {d.neverAgainCount > 0 && !isRestaurant && <NeverAgainBadge count={d.neverAgainCount} />}
                    <Link href={`/rate?place=${placeSlug}&dish=${d.id}`} className="btn btn-ghost !min-h-9 !px-4 text-sm">Rate <IconArrow size={15} /></Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {shown.length > visible && (
        <div className="text-center"><button className="btn btn-ghost" onClick={() => setVisible((v) => v + PAGE * 2)}>Show more ({shown.length - visible} left)</button></div>
      )}
    </div>
  );
}
