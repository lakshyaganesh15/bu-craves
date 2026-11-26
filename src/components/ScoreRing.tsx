import { ratingState } from "@/lib/rating";

const colorFor = (v: number) => (v >= 4 ? "#228B57" : v >= 3 ? "#E0A020" : "#D4442A");

/**
 * Circular score gauge. States: Not Yet Rated (dashed, never a 0), Limited Reviews (lighter), ranked.
 * Pure SVG + CSS animation, works in Server Components.
 */
export function ScoreRing({ value, count, min, size = 64, label, sub }: {
  value: number | null; count: number; min: number; size?: number; label?: string; sub?: string;
}) {
  const state = ratingState(count, min);
  const r = 16, circ = 2 * Math.PI * r;
  const none = state === "none" || value == null;
  const color = none ? "#CFC3B2" : colorFor(value);
  return (
    <div className="flex flex-col items-center text-center" style={{ width: Math.max(size, 72) }}>
      <div className="relative" style={{ width: size, height: size }} role="img"
        aria-label={none ? `${label ?? "Rating"}: not yet rated` : `${label ?? "Rating"}: ${value.toFixed(1)} out of 5${state === "limited" ? ", limited reviews" : ""}`}>
        <svg viewBox="0 0 40 40" className="-rotate-90" width={size} height={size}>
          <circle cx="20" cy="20" r={r} fill="none" stroke="#F1E7DA" strokeWidth="4.5" strokeDasharray={none ? "2.2 3.4" : undefined} />
          {!none && (
            <circle cx="20" cy="20" r={r} fill="none" stroke={color} strokeWidth="4.5" strokeLinecap="round"
              strokeDasharray={circ} strokeDashoffset={circ * (1 - value / 5)} opacity={state === "limited" ? 0.55 : 1}
              className="ring-anim" style={{ ["--circ" as string]: circ }} />
          )}
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-display font-bold leading-none" style={{ fontSize: size * 0.32, color: none ? "#B5A794" : "#242424" }}>
          {none ? "–" : value.toFixed(1)}
        </span>
      </div>
      {label && <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-ink/55">{label}</p>}
      <p className="text-[11px] leading-tight text-ink/50">
        {none ? "Not Yet Rated" : sub ?? `${count} review${count === 1 ? "" : "s"}`}
      </p>
      {state === "limited" && !none && (
        <span className="mt-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200">Limited Reviews</span>
      )}
    </div>
  );
}
