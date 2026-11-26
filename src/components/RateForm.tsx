"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { submitReview } from "@/actions/reviews";
import { EMPTY_DRAFT, ReviewFields, type ReviewDraft } from "./ReviewFields";
import { FoodPrefMark } from "./RatingLine";
import { PLACE_TYPE_PLURAL, type FoodPref, type PlaceType } from "@/lib/types";

export interface RatePlace { id: string; slug: string; name: string; type: PlaceType }
export interface RateDish { id: string; placeId: string; name: string; foodPref: FoodPref }
export interface TodayReview { dishId: string; quality: number; delivery: number | null; comment: string | null; neverAgain: boolean }

export function RateForm({ places, dishes, today, initialPlaceId, initialDishId }: {
  places: RatePlace[]; dishes: RateDish[]; today: TodayReview[]; initialPlaceId: string; initialDishId: string;
}) {
  const todayMap = useMemo(() => new Map(today.map((t) => [t.dishId, t])), [today]);
  const draftFor = (dishId: string): ReviewDraft => {
    const t = todayMap.get(dishId);
    return t ? { quality: t.quality, delivery: t.delivery ?? 0, comment: t.comment ?? "", neverAgain: t.neverAgain } : EMPTY_DRAFT;
  };

  const [placeId, setPlaceId] = useState(initialPlaceId);
  const [dishId, setDishId] = useState(initialDishId);
  const [draft, setDraft] = useState<ReviewDraft>(() => draftFor(initialDishId));
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ mode: "created" | "updated"; slug: string } | null>(null);
  const [pending, start] = useTransition();

  const place = places.find((p) => p.id === placeId);
  const placeDishes = dishes.filter((d) => d.placeId === placeId);
  const isRestaurant = place?.type === "restaurant";
  const existing = dishId ? todayMap.get(dishId) : undefined;

  function pickPlace(id: string) {
    setPlaceId(id); setError("");
    const ds = dishes.filter((d) => d.placeId === id);
    const first = ds.length === 1 ? ds[0].id : "";
    setDishId(first); setDraft(draftFor(first));
  }
  function pickDish(id: string) { setDishId(id); setDraft(draftFor(id)); setError(""); }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!place || !dishId) return setError("Choose a place and a dish first.");
    if (!draft.quality) return setError("Tap the stars to rate the food.");
    if (isRestaurant && !draft.delivery) return setError("Please rate the delivery too.");
    start(async () => {
      const res = await submitReview({
        placeId, dishId, quality: draft.quality, delivery: isRestaurant ? draft.delivery : null,
        comment: draft.comment, neverAgain: !isRestaurant && draft.neverAgain,
      });
      if (res.ok) setDone({ mode: res.mode ?? "created", slug: res.placeSlug ?? place.slug });
      else setError(res.error ?? "Something went wrong.");
    });
  }

  if (done) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-leaf">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold" role="status">{done.mode === "updated" ? "Review updated!" : "Thanks — your voice counts!"}</h2>
        <p className="mt-1 text-ink/60">Your rating is now part of the averages.</p>
        <div className="mt-6 flex flex-col gap-2">
          <Link href={`/places/${done.slug}`} className="btn btn-primary">See {place?.name}</Link>
          <button className="btn btn-ghost" onClick={() => { setDone(null); setDishId(""); setDraft(EMPTY_DRAFT); }}>Rate another dish</button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card mx-auto max-w-xl space-y-6 p-5 sm:p-7" noValidate>
      <div>
        <label htmlFor="place" className="mb-1 block text-sm font-semibold">Where did you eat?</label>
        <select id="place" className="input" value={placeId} onChange={(e) => pickPlace(e.target.value)}>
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
          <p className="mb-2 text-sm font-semibold">Which dish?</p>
          {placeDishes.length === 0 ? (
            <p className="text-sm text-ink/60">No dishes listed here yet. An admin can add some.</p>
          ) : (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Dish">
              {placeDishes.map((d) => (
                <button type="button" key={d.id} role="radio" aria-checked={dishId === d.id} aria-pressed={dishId === d.id}
                  onClick={() => pickDish(d.id)} className="chip !min-h-12 gap-2 !px-4">
                  <FoodPrefMark pref={d.foodPref} />{d.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {dishId && (
        <>
          {existing && (
            <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200" role="status">
              You already rated this dish today — saving will <strong>update</strong> your review.
            </p>
          )}
          <ReviewFields draft={draft} onChange={setDraft} isRestaurant={!!isRestaurant} />
        </>
      )}

      {error && <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>}

      <button className="btn btn-primary w-full" disabled={pending || !dishId}>
        {pending ? "Saving…" : existing ? "Update my rating" : "Submit rating"}
      </button>
    </form>
  );
}
