"use client";
import { StarInput } from "./StarInput";
import { MAX_TAGS, tagsFor, type TagDef } from "@/lib/tags";

export interface ReviewDraft {
  quality: number;
  delivery: number;
  comment: string;
  neverAgain: boolean;
  tags: string[];
}
export const EMPTY_DRAFT: ReviewDraft = { quality: 0, delivery: 0, comment: "", neverAgain: false, tags: [] };
const MAX = 200;

function TagRow({ title, tags, selected, toggle, full }: { title: string; tags: TagDef[]; selected: string[]; toggle: (k: string) => void; full: boolean }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-ink/45">{title}</p>
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => {
          const on = selected.includes(t.key);
          const bad = t.group.endsWith("_bad");
          return (
            <button type="button" key={t.key} aria-pressed={on} disabled={!on && full} onClick={() => toggle(t.key)}
              className={`min-h-10 rounded-full border-[1.5px] px-3.5 text-[0.85rem] font-semibold transition disabled:opacity-40 ${
                on ? (bad ? "border-red-300 bg-red-50 text-red-700" : "border-emerald-300 bg-emerald-50 text-leaf") : "border-line bg-white text-ink/75 hover:border-[#f0b9a2]"}`}>
              {on && <span aria-hidden="true">✓ </span>}{t.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The shared fields of a review: used by the quick-rate screen and the profile editor. */
export function ReviewFields({ draft, onChange, isRestaurant }: { draft: ReviewDraft; onChange: (d: ReviewDraft) => void; isRestaurant: boolean }) {
  const set = <K extends keyof ReviewDraft>(k: K, v: ReviewDraft[K]) => onChange({ ...draft, [k]: v });
  const type = isRestaurant ? "restaurant" : "mess";
  const toggle = (k: string) => set("tags", draft.tags.includes(k) ? draft.tags.filter((x) => x !== k) : [...draft.tags, k]);
  const full = draft.tags.length >= MAX_TAGS;
  const happy = draft.quality >= 4;
  const food = happy ? [...tagsFor(type, "food_good"), ...tagsFor(type, "food_bad")] : [...tagsFor(type, "food_bad"), ...tagsFor(type, "food_good")];
  const delivery = happy ? [...tagsFor(type, "delivery_good"), ...tagsFor(type, "delivery_bad")] : [...tagsFor(type, "delivery_bad"), ...tagsFor(type, "delivery_good")];

  return (
    <div className="space-y-5">
      <StarInput label={isRestaurant ? "Food quality" : "How was it?"} hint={isRestaurant ? "taste, portion, freshness" : undefined} value={draft.quality} onChange={(v) => set("quality", v)} />
      {isRestaurant && <StarInput label="Delivery to campus gate" hint="time, packaging, temperature" value={draft.delivery} onChange={(v) => set("delivery", v)} />}

      <div className="space-y-3 rounded-3xl bg-cream/70 p-4 ring-1 ring-line/70">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-extrabold">{draft.quality && !happy ? "What went wrong?" : "What stood out?"} <span className="font-normal text-ink/45">(optional)</span></p>
          <p className="text-xs text-ink/45" aria-live="polite">{draft.tags.length}/{MAX_TAGS}</p>
        </div>
        <TagRow title="Food" tags={food} selected={draft.tags} toggle={toggle} full={full} />
        {isRestaurant && <TagRow title="Delivery" tags={delivery} selected={draft.tags} toggle={toggle} full={full} />}
      </div>

      <div>
        <label htmlFor="comment" className="mb-1.5 block text-sm font-extrabold">Tell us more <span className="font-normal text-ink/50">(optional)</span></label>
        <textarea id="comment" value={draft.comment} maxLength={MAX} rows={3} onChange={(e) => set("comment", e.target.value)}
          placeholder="e.g. The pav was dry and the sabzi too spicy. Keep it kind and specific." className="input !min-h-24 resize-none !rounded-2xl" />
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
