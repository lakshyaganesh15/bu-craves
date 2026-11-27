"use client";
import { animate, useInView } from "motion/react";
import { useEffect, useRef } from "react";

/** Number that counts up when it scrolls into view. Final value is always the real one (also announced to screen readers). */
export function CountUp({ to, className = "" }: { to: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || to === 0) { el.textContent = to.toLocaleString("en-IN"); return; }
    const c = animate(0, to, { duration: 1.6, ease: [0.22, 0.7, 0.2, 1], onUpdate: (v) => { el.textContent = Math.round(v).toLocaleString("en-IN"); } });
    return () => c.stop();
  }, [inView, to]);
  return <span ref={ref} className={`tabular ${className}`} aria-label={to.toLocaleString("en-IN")}>0</span>;
}
