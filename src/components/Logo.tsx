import { useId } from "react";

/**
 * BU Craves brand mark: "the bite and the spark". A coral plate with a pixel-stepped bite (the same blocky language as the pixel chef),
 * a gold spark of craving sitting in the bite, and stepped pixel highlights that echo the bite.
 * The intro (spark -> energy trail draws the outline -> fill -> rim and pixels -> wordmark rises -> one pulse) is pure CSS on SVG paths:
 * GPU-friendly, no JavaScript, no layout shift, and instantly finished for people who prefer reduced motion (see globals.css, ".bc-").
 */
const BODY = "M36 6.3V12h5v5h5v5h5v4H58.1A27 27 0 0 1 32 60A27 27 0 0 1 5 33A27 27 0 0 1 32 6A27 27 0 0 1 36 6.3z";

export function LogoMark({ size = 36, animated = false, className = "", title }: { size?: number; animated?: boolean; className?: string; title?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`bc-mark shrink-0 overflow-visible ${animated ? "bc-anim" : ""} ${className}`} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} focusable="false">
      <defs>
        <linearGradient id={`${id}f`} x1="10" y1="8" x2="56" y2="60" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#F9794F" /><stop offset="1" stopColor="#E2432A" /></linearGradient>
        <linearGradient id={`${id}t`} x1="50" y1="8" x2="10" y2="56" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#F5D27A" /><stop offset=".45" stopColor="#F7714B" /><stop offset="1" stopColor="#E2432A" /></linearGradient>
        <clipPath id={`${id}c`}><path d={BODY} /></clipPath>
      </defs>
      <circle className="bc-flash" cx="48.5" cy="13" r="7" fill="#F5D27A" />
      <path className="bc-body" d={BODY} fill={`url(#${id}f)`} />
      <circle className="bc-plate" cx="32" cy="33" r="18" fill="#B6331B" fillOpacity=".22" />
      <g fill="#F7F1E7" fillOpacity=".92">
        <rect className="bc-px" style={{ ["--i" as string]: 0 }} x="13" y="27" width="3.5" height="3.5" />
        <rect className="bc-px" style={{ ["--i" as string]: 1 }} x="16.5" y="22" width="3.5" height="3.5" />
        <rect className="bc-px" style={{ ["--i" as string]: 2 }} x="21.5" y="17.5" width="3.5" height="3.5" />
      </g>
      <g clipPath={`url(#${id}c)`}><rect className="bc-shimmer" x="-6" y="0" width="14" height="64" fill="#fff" fillOpacity=".32" transform="skewX(-18)" /></g>
      <path className="bc-trail" d={BODY} pathLength={1} fill="none" stroke={`url(#${id}t)`} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" />
      <path className="bc-pulse-glow" d={BODY} pathLength={1} fill="none" stroke="#F5D27A" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
      <path className="bc-pulse" d={BODY} pathLength={1} fill="none" stroke="#FFF6DA" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <path className="bc-ring" d={BODY} fill="none" stroke="#F7714B" strokeWidth="1.5" strokeLinejoin="round" />
      <g className="bc-spark-g"><path className="bc-spark" d="M48.5 5l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#F0BE4D" /></g>
    </svg>
  );
}

function Letters({ text, start, className = "" }: { text: string; start: number; className?: string }) {
  return (
    <span className={`bc-mask ${className}`} aria-hidden="true">
      {[...text].map((ch, i) => <span key={i} className="bc-letter" style={{ ["--i" as string]: start + i }}>{ch}</span>)}
    </span>
  );
}

/**
 * The full logo: emblem + wordmark ("BU" in the display face, "Craves" in the italic serif from the hero).
 * - `light`: for dark backgrounds (cream wordmark). - `animated`: play the intro once (navbar). Below 380px the wordmark hides and only the emblem shows.
 */
export function Logo({ className = "", light = false, animated = false, size = 36 }: { className?: string; light?: boolean; animated?: boolean; size?: number }) {
  return (
    <span className={`bc-logo ${animated ? "bc-anim" : ""} ${light ? "bc-light" : ""} inline-flex items-center gap-2.5 ${className}`} data-ambient={animated ? "" : undefined}>
      <LogoMark size={size} animated={animated} />
      <span className="bc-word">
        <Letters text="BU" start={0} className="bc-bu" />
        <Letters text="Craves" start={2} className="bc-craves" />
        <span className="sr-only">BU Craves</span>
      </span>
    </span>
  );
}
