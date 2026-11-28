"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/**
 * "Plate wheel": a big round plate that spins from one dish to the next, ringed by small plates that slowly orbit it.
 * Decorative only (real food photos). Reduced motion: one still plate, no orbit.
 */
export function PlateWheel({ photos, className = "" }: { photos: string[]; className?: string }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce || photos.length < 2) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") setI((n) => (n + 1) % photos.length); }, 2800);
    return () => clearInterval(t);
  }, [reduce, photos.length]);
  if (!photos.length) return null;
  const ring = photos.slice(0, 6);
  return (
    <div className={`relative aspect-square ${className}`} aria-hidden="true" data-ambient>
      {!reduce && (
        <div className="wheel-ring absolute inset-0">
          {ring.map((src, k) => {
            const a = (k / ring.length) * 360;
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt="" width={64} height={64} loading="lazy" decoding="async"
                className="wheel-dot absolute left-1/2 top-1/2 h-[19%] w-[19%] rounded-full object-cover shadow-[0_8px_16px_-6px_rgba(0,0,0,.6)] ring-2 ring-cream/30"
                style={{ transform: `rotate(${a}deg) translateY(-258%) rotate(${-a}deg)`, ["--a" as string]: `${a}deg` }} />
            );
          })}
        </div>
      )}
      <div className="absolute inset-[17%] overflow-hidden rounded-full shadow-[0_22px_44px_-14px_rgba(0,0,0,.75)] ring-4 ring-cream/80">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.img key={photos[i]} src={photos[i]} alt="" width={240} height={240} decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
            initial={reduce ? false : { opacity: 0, scale: 1.25, rotate: -40 }} animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={reduce ? undefined : { opacity: 0, scale: 0.8, rotate: 40 }} transition={{ duration: 0.8, ease: [0.22, 0.8, 0.3, 1] }} />
        </AnimatePresence>
      </div>
    </div>
  );
}
