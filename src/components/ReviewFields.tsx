"use client";
import { StarInput } from "./StarInput";

export interface ReviewDraft {
  quality: number;
  delivery: number;
  comment: string;
  neverAgain: boolean;
}
export const EMPTY_DRAFT: ReviewDraft = { quality: 0, delivery: 0, comment: "", neverAgain: false };
const MAX = 200;

/** The shared fields of a review: used by the quick-rate screen and the profile editor. */
export function ReviewFields({ draft, onChange, isRestaurant }: { draft: ReviewDraft; onChange: (d: ReviewDraft) => void; isRestaurant: boolean }) {
  const set = <K extends keyof ReviewDraft>(k: K, v: ReviewDraft[K]) => onChange({ ...draft, [k]: v });
  return (
    <div className="space-y-5">
      <StarInput label={isRestaurant ? "Food quality" : "How was it?"} hint={isRestaurant ? "taste, portion, freshness" : undefined} value={draft.quality} onChange={(v) => set("quality", v)} />
      {isRestaurant && <StarInput label="Delivery to campus gate" hint="time, packaging, temperature" value={draft.delivery} onChange={(v) => set("delivery", v)} />}
      <div>
        <label htmlFor="comment" className="mb-1.5 block text-sm font-extrabold">Comment <span className="font-normal text-ink/50">(optional)</span></label>
        <textarea id="comment" value={draft.comment} maxLength={MAX} rows={3} onChange={(e) => set("comment", e.target.value)}
          placeholder="What was good or bad? Keep it kind and specific." className="input !min-h-24 resize-none !rounded-2xl" />
        <p className={`mt-1 text-right text-xs ${draft.comment.length >= MAX - 20 ? "text-brand" : "text-ink/45"}`} aria-live="polite">{draft.comment.length}/{MAX}</p>
      </div>
      {!isRestaurant && (
        <label className="flex min-h-16 cursor-pointer items-center justify-between gap-4 rounded-3xl bg-red-50/60 px-4 py-2.5 ring-1 ring-red-100 transition has-[:checked]:bg-red-50 has-[:checked]:ring-red-300">
          <span>
            <span className="block font-semibold">Never make this again</span>
            <span className="block text-xs text-ink/55">A suggestion to the kitchen — nothing is removed automatically.</span>
          </span>
          <input type="checkbox" role="switch" checked={draft.neverAgain} onChange={(e) => set("neverAgain", e.target.checked)} className="peer sr-only" />
          <span className="relative h-8 w-14 shrink-0 rounded-full bg-stone-300 transition peer-checked:bg-brand peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-brand
            after:absolute after:left-1 after:top-1 after:h-6 after:w-6 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-6" />
        </label>
      )}
    </div>
  );
}
