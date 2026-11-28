import { HERO_PLATES, slotPhoto } from "@/lib/craving";

const POS = [
  { x: "2%", y: "4%", s: "clamp(60px,12vw,116px)", d: 0 },
  { x: "40%", y: "58%", s: "clamp(44px,8vw,80px)", d: 0.7 },
  { x: "60%", y: "0%", s: "clamp(52px,10vw,100px)", d: 1.4 },
  { x: "82%", y: "52%", s: "clamp(40px,7vw,72px)", d: 2.1 },
];

/** A few round plates of real food that bob gently. Decorative only; four plates keep the banner airy. */
export function PlateCluster({ className = "" }: { className?: string }) {
  return (
    <div className={`relative ${className}`} aria-hidden="true" data-ambient>
      {HERO_PLATES.map((slot, i) => {
        const p = slotPhoto(slot, "portrait"), pos = POS[i];
        if (!p) return null;
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={slot} src={p.src} alt="" loading="lazy" decoding="async" width={128} height={128}
            className="plate absolute rounded-full object-cover shadow-[0_14px_30px_-8px_rgba(0,0,0,.6)] ring-[3px] ring-cream/25"
            style={{ left: pos.x, top: pos.y, width: pos.s, height: pos.s, ["--d" as string]: `${pos.d}s` }} />
        );
      })}
    </div>
  );
}
