"use client";
import { useEffect, useRef } from "react";
import type { FoodTile } from "@/lib/photos";

/**
 * Drifting, tilted grid of food imagery (adapted from the React Bits "Grid Motion" idea).
 * Rows drift in alternating directions with pure CSS (cheap, always on), and on desktop the whole grid
 * also eases toward the cursor with GSAP (loaded lazily, skipped on phones and for reduced motion).
 */
export function HeroGrid({ tiles }: { tiles: FoodTile[] }) {
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lowPower = (navigator.hardwareConcurrency ?? 8) <= 4;
    if (!fine || calm || lowPower) return;
    let off: (() => void) | undefined;
    let cancelled = false;
    import("gsap").then(({ gsap }) => {
      if (cancelled) return;
      const qx = gsap.quickTo(el, "x", { duration: 1.2, ease: "power3.out" });
      const qy = gsap.quickTo(el, "y", { duration: 1.2, ease: "power3.out" });
      const move = (e: PointerEvent) => { qx((e.clientX / window.innerWidth - 0.5) * -60); qy((e.clientY / window.innerHeight - 0.5) * -36); };
      window.addEventListener("pointermove", move, { passive: true });
      off = () => window.removeEventListener("pointermove", move);
    });
    return () => { cancelled = true; off?.(); };
  }, []);

  const rows = [0, 1, 2, 3].map((r) => tiles.filter((_, i) => i % 4 === r).concat(tiles.filter((_, i) => (i + 2) % 4 === r)));
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true" data-ambient>
      <div ref={wrap} className="absolute -inset-x-[25%] -inset-y-[20%] will-change-transform">
        <div className="flex h-full -rotate-[14deg] flex-col justify-center gap-3 md:gap-4">
          {rows.map((row, r) => (
            <div key={r} className="overflow-hidden">
              <div className={`flex w-max gap-3 md:gap-4 ${r % 2 ? "drift-r" : "drift-l"}`} style={{ ["--dur" as string]: `${96 + r * 14}s` }}>
                {[...row, ...row, ...row, ...row].map((t, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={t.src} alt="" width={240} height={300} loading={r === 0 && i < 6 ? "eager" : "lazy"} decoding="async"
                    className="h-36 w-28 shrink-0 rounded-md object-cover md:h-60 md:w-48" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
