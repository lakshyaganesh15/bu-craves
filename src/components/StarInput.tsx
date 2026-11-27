"use client";
import { useState } from "react";
import { PixelFace } from "./pixel/PixelFace";

const STAR = "M12 2.5l2.94 6.1 6.56.9-4.8 4.6 1.2 6.6L12 17.5 6.1 20.7l1.2-6.6-4.8-4.6 6.56-.9L12 2.5z";
const WORDS = ["Tap a star", "Poor", "Fair", "Good", "Very good", "Excellent!"];

/** Large, tappable star selector (radio group semantics, keyboard accessible) with a live reaction. */
export function StarInput({ label, hint, value, onChange }: { label: string; hint?: string; value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <fieldset className="rounded-xl border border-line bg-paper p-4">
      <legend className="sr-only">{label}</legend>
      <div className="mb-2 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3" aria-hidden="true">
        <p className="text-sm font-extrabold">{label}</p>
        {hint && <p className="text-xs text-ink/45">{hint}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <div className="-ml-1 flex items-center" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer p-[3px] sm:p-1" onMouseEnter={() => setHover(n)}>
              <input type="radio" name={label} value={n} checked={value === n} onChange={() => onChange(n)} className="peer sr-only" aria-label={`${n} star${n > 1 ? "s" : ""}`} />
              <svg viewBox="0 0 24 24" aria-hidden="true"
                className={`h-[2.55rem] w-[2.55rem] rounded-lg sm:h-12 sm:w-12 drop-shadow-sm transition-transform duration-150 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-brand active:scale-90 ${value === n ? "star-pop" : ""}`}
                fill={n <= shown ? "#F2BF55" : "#E8DFCB"} stroke={n <= shown ? "#C98E1E" : "#D5C9AF"} strokeWidth="0.8" strokeLinejoin="round">
                <path d={STAR} />
              </svg>
            </label>
          ))}
        </div>
        <div className="flex items-center gap-2 sm:min-w-[5rem] sm:flex-col sm:items-end sm:gap-0 sm:text-right" aria-live="polite">
          <span className="block h-9 w-10">{shown > 0 ? <PixelFace value={shown} size={4} /> : null}</span>
          <p className="text-xs font-bold text-ink/55 sm:mt-1">{WORDS[shown]}</p>
        </div>
      </div>
    </fieldset>
  );
}
