"use client";
import Link from "next/link";
import { useRef } from "react";
import { useMotionValue, useSpring, motion } from "motion/react";

/** Button that leans toward the cursor on desktop. On touch devices and for reduced motion it is a plain link. */
export function MagneticLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.4 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 18, mass: 0.4 });
  const enabled = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches;
  return (
    <motion.span style={{ x, y, display: "inline-block" }}
      onPointerMove={(e) => {
        if (!enabled() || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * 0.22); y.set((e.clientY - (r.top + r.height / 2)) * 0.3);
      }}
      onPointerLeave={() => { x.set(0); y.set(0); }}>
      <Link ref={ref} href={href} className={className}>{children}</Link>
    </motion.span>
  );
}
