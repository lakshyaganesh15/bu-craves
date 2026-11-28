"use client";
import Link from "next/link";
import { useState } from "react";
import type { AskResponse } from "@/app/api/ask/route";
import { DishThumb } from "./DishThumb";
import { FoodPrefMark } from "./RatingLine";
import { ScoreRing } from "./ScoreRing";
import { IconArrow, IconSpark } from "./art/icons";
import { ReelLoader } from "./food/ReelLoader";
import { CHIP_SLOTS, slotPhoto } from "@/lib/craving";
import { imageFor } from "@/lib/photos";
import { fmtPrice } from "@/lib/rating";
import type { Diet, Where } from "@/lib/ai/ask";

const EXAMPLES = ["Something spicy and filling", "A light snack with chai", "Best biryani on campus", "Sweet something after dinner"];
type State = { phase: "idle" } | { phase: "loading" } | { phase: "done"; data: Extract<AskResponse, { status: "ok" }> } | { phase: "failed"; message: string };

function Seg<T extends string | number | null>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { v: T; t: string }[] }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="w-16 text-xs font-bold uppercase tracking-wider text-ink/45">{label}</span>
      {options.map((o) => <button key={String(o.v)} type="button" className="chip" aria-pressed={value === o.v} onClick={() => onChange(o.v)}>{o.t}</button>)}
    </div>
  );
}

export function AskFood({ minReviews }: { minReviews: number }) {
  const [question, setQuestion] = useState("");
  const [diet, setDiet] = useState<Diet>("any");
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [where, setWhere] = useState<Where>("any");
  const [servingNow, setServingNow] = useState(false);
  const [state, setState] = useState<State>({ phase: "idle" });

  async function ask(q = question) {
    setState({ phase: "loading" });
    try {
      const res = await fetch("/api/ask", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, filters: { diet, maxPrice, where, servingNow } }),
      });
      const data = (await res.json()) as AskResponse;
      if (data.status === "ok") setState({ phase: "done", data });
      else setState({ phase: "failed", message: data.message });
    } catch {
      setState({ phase: "failed", message: "Couldn't reach the server. Please try again." });
    }
  }

  return (
    <div className="space-y-6">
      <form className="card space-y-4 !bg-paper/90 p-5 backdrop-blur-sm" onSubmit={(e) => { e.preventDefault(); void ask(); }}>
        <div>
          <label htmlFor="ask-q" className="mb-1 block text-sm font-semibold">What are you craving?</label>
          <div className="flex gap-2">
            <input id="ask-q" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={200} autoComplete="off"
              placeholder="e.g. spicy veg lunch under ₹150" className="input min-w-0 flex-1" />
            <button className="btn btn-primary shrink-0" disabled={state.phase === "loading"}><IconSpark size={16} /> Ask</button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {EXAMPLES.map((ex, i) => {
              const ph = slotPhoto(CHIP_SLOTS[i], "portrait");
              return (
                <button key={ex} type="button" className="chip group !gap-2 !pl-1.5 !text-xs" onClick={() => { setQuestion(ex); void ask(ex); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {ph && <img src={ph.src} alt="" width={24} height={24} loading="lazy" className="h-6 w-6 rounded-full object-cover transition-transform duration-300 group-hover:scale-125 group-hover:rotate-6" />}
                  {ex}
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-2 border-t border-line pt-4">
          <Seg label="Diet" value={diet} onChange={setDiet} options={[{ v: "any", t: "Any" }, { v: "veg", t: "Veg" }, { v: "non_veg", t: "Non-veg" }]} />
          <Seg label="Budget" value={maxPrice} onChange={setMaxPrice} options={[{ v: null, t: "Any" }, { v: 100, t: "Under ₹100" }, { v: 150, t: "Under ₹150" }, { v: 250, t: "Under ₹250" }]} />
          <Seg label="Where" value={where} onChange={setWhere} options={[{ v: "any", t: "Anywhere" }, { v: "campus", t: "On campus" }, { v: "outside", t: "Delivery" }]} />
          <label className="flex min-h-10 items-center gap-3 text-sm font-medium">
            <input type="checkbox" checked={servingNow} onChange={(e) => setServingNow(e.target.checked)} className="h-5 w-5 accent-[#D94F30]" />
            Only what&apos;s on today&apos;s menu for this meal
          </label>
        </div>
      </form>

      <div aria-live="polite">
        {state.phase === "loading" && (
          <div className="card flex flex-wrap items-center gap-5 p-6" role="status"><ReelLoader /><div><p className="font-display text-lg font-bold">Looking through the menus…</p><p className="text-sm text-ink/55">Matching your craving with dishes students rate well.</p></div></div>
        )}
        {state.phase === "failed" && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm font-semibold text-red-700">{state.message}</p>}
        {state.phase === "done" && (
          <div className="space-y-4">
            {state.data.message && <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">{state.data.message}</p>}
            {state.data.intro && <p className="font-display text-xl font-bold">{state.data.intro}</p>}
            {state.data.picks.length > 0 && (
              <ul className="grid gap-4 md:grid-cols-2">
                {state.data.picks.map((p, i) => {
                  const img = imageFor(p.category, p.name, "landscape", p.foodPref);
                  const photo = img.kind === "photo";
                  return (
                    <li key={p.dishId} className="reveal card group overflow-hidden !bg-paper/95" style={{ ["--i" as string]: i }}>
                      {photo && (
                        <div className="relative h-36 overflow-hidden bg-ink">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={img.src} alt={img.label} width={480} height={270} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
                          <span className="font-pixel absolute left-3 top-3 rounded bg-ink/70 px-2 py-1 text-[10px] text-cream backdrop-blur">#{i + 1}</span>
                        </div>
                      )}
                      <div className="p-4">
                        <div className="flex items-start gap-4">
                          {!photo && <DishThumb category={p.category} name={p.name} pref={p.foodPref} className="h-[4.25rem] w-[4.25rem]" />}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2"><FoodPrefMark pref={p.foodPref} /><h3 className="truncate text-lg font-bold">{p.name}</h3></div>
                            <p className="text-xs text-ink/50">{p.placeName} · {p.category}</p>
                            <p className="mt-1 text-sm font-bold">{fmtPrice(p.price)}</p>
                            {p.priceNote && <p className="text-[11px] leading-tight text-ink/45">{p.priceNote}</p>}
                          </div>
                        </div>
                        <p className="mt-3 text-sm text-ink/75">{p.reason}</p>
                        <div className="mt-3 flex items-center gap-2 rounded-lg bg-cream p-3 ring-1 ring-line">
                          <ScoreRing value={p.avgQuality} count={p.reviewCount} min={minReviews} size={52} label="Food" />
                          <Link href={`/places/${p.placeSlug}`} className="btn btn-ghost !min-h-9 ml-auto !px-4 text-sm">See place <IconArrow size={15} /></Link>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="text-xs text-ink/45">Suggestions come from the dishes and student ratings in BU Craves. Prices and ratings are real data, the one-line reasons are written by AI.</p>
          </div>
        )}
      </div>
    </div>
  );
}
