import { fmtRating, ratingState } from "@/lib/rating";
import { IconHeart, IconStar } from "./art/icons";

/** Compact rating (quality or delivery) with the honest states: Not Yet Rated / Limited Reviews / ranked. */
export function RatingLine({
  label, avg, count, min,
}: { label?: string; avg: number | null; count: number; min: number; size?: number }) {
  const state = ratingState(count, min);
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      {label && <span className="w-[4.2rem] shrink-0 text-[10px] font-bold uppercase tracking-[0.14em] text-ink/45">{label}</span>}
      {state === "none" || avg == null ? (
        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-ink/55">Not Yet Rated</span>
      ) : (
        <>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 py-0.5 pl-1.5 pr-2.5 font-bold ring-1 ring-amber-200">
            <IconStar size={14} className="text-star" />{fmtRating(avg)}
          </span>
          <span className="text-xs text-ink/55">{count} review{count === 1 ? "" : "s"}</span>
          {state === "limited" && (
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">Limited Reviews</span>
          )}
        </>
      )}
    </div>
  );
}

export function LovedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-leaf ring-1 ring-emerald-200">
      <IconHeart size={11} />Loved by students
    </span>
  );
}

export function NeverAgainBadge({ count }: { count?: number }) {
  return (
    <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700 ring-1 ring-red-200">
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
