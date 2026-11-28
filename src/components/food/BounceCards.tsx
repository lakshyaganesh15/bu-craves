"use client";
import { motion, useReducedMotion } from "motion/react";

const TILT = [-11, -4, 3, 9, 15];
const LIFT = [14, 0, 10, 2, 16];

/**
 * A fan of tilted food photo cards that spring in one by one and straighten when you hover over one
 * (inspired by the React Bits "Bounce Cards" idea). Decorative only.
 */
export function BounceCards({ photos, className = "" }: { photos: { src: string }[]; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div className={`relative h-44 w-[19rem] sm:h-52 sm:w-[22rem] ${className}`} aria-hidden="true">
      {photos.map((p, i) => (
        <motion.img key={p.src} src={p.src} alt="" width={120} height={160} decoding="async"
          className="absolute top-3 h-32 w-24 rounded-2xl border-[3px] border-cream/90 object-cover shadow-[0_18px_30px_-12px_rgba(0,0,0,.7)] sm:h-40 sm:w-[7.5rem]"
          style={{ left: `${i * 17}%`, rotate: TILT[i], y: LIFT[i], zIndex: i }}
          initial={reduce ? false : { scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.15 + i * 0.1 }}
          whileHover={reduce ? undefined : { rotate: 0, scale: 1.15, y: -8, zIndex: 20, transition: { type: "spring", stiffness: 300, damping: 18 } }} />
      ))}
    </div>
  );
}
