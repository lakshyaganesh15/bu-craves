"use client";
import { useState } from "react";

const STAR = "M12 2.5l2.94 6.1 6.56.9-4.8 4.6 1.2 6.6L12 17.5 6.1 20.7l1.2-6.6-4.8-4.6 6.56-.9L12 2.5z";
const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

/** Large, tappable star selector (radio group semantics, keyboard accessible). */
export function StarInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">{label}</legend>
      <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer p-0.5" onMouseEnter={() => setHover(n)}>
            <input type="radio" name={label} value={n} checked={value === n} onChange={() => onChange(n)} className="peer sr-only" aria-label={`${n} star${n > 1 ? "s" : ""}`} />
            <svg width="44" height="44" viewBox="0 0 24 24" className="rounded-lg transition-transform peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-brand active:scale-90"
              fill={n <= shown ? "#f5b942" : "#e8dfd2"} aria-hidden="true">
              <path d={STAR} />
            </svg>
          </label>
        ))}
        <span className="ml-2 min-w-20 text-sm font-medium text-ink/60" aria-live="polite">{WORDS[shown]}</span>
      </div>
    </fieldset>
  );
}
