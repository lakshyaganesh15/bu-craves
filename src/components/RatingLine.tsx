import { Stars } from "./Stars";
import { fmtRating, ratingState } from "@/lib/rating";

/** One rating (quality or delivery) with the honest states: Not Yet Rated / Limited Reviews / ranked. */
export function RatingLine({
  label, avg, count, min, size = 16,
}: { label?: string; avg: number | null; count: number; min: number; size?: number }) {
  const state = ratingState(count, min);
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      {label && <span className="w-16 shrink-0 text-xs font-medium uppercase tracking-wide text-ink/50">{label}</span>}
      {state === "none" || avg == null ? (
        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-ink/60">Not Yet Rated</span>
      ) : (
        <>
          <Stars value={avg} size={size} />
          <span className="font-semibold">{fmtRating(avg)}</span>
          <span className="text-ink/55">({count} review{count === 1 ? "" : "s"})</span>
          {state === "limited" && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-amber-200">Limited Reviews</span>
          )}
        </>
      )}
    </div>
  );
}

export function LovedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-leaf ring-1 ring-emerald-200">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6 5c2 0 3.2 1.1 4 2.3C10.8 6.1 12 5 14 5c3.3 0 5.1 3.4 3.6 6.8C19.5 16.4 12 21 12 21z" /></svg>
      Loved by students
    </span>
  );
}

export function NeverAgainBadge({ count }: { count?: number }) {
  return (
    <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
      Never again{count != null ? ` · ${count}` : ""}
    </span>
  );
}

export function FoodPrefMark({ pref }: { pref: "veg" | "non_veg" | "egg" | "unspecified" }) {
  if (pref === "unspecified") return null;
  const color = pref === "veg" ? "#228b57" : pref === "egg" ? "#f5b942" : "#b42318";
  const label = pref === "veg" ? "Veg" : pref === "egg" ? "Egg" : "Non-veg";
  return (
    <span title={label} aria-label={label} className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border-2 bg-white" style={{ borderColor: color }}>
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
    </span>
  );
}
