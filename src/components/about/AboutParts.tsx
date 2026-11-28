"use client";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, type ReactNode } from "react";

/** Fades and lifts its children in when they scroll into view (instant for reduced motion). */
export function Reveal({ children, delay = 0, y = 28, className = "" }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  const calm = useReducedMotion();
  return (
    <motion.div className={className} initial={calm ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8% 0px" }} transition={{ duration: 0.7, delay, ease: [0.22, 0.7, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}

/** A grid of staggered children. */
export function Stagger({ children, className = "" }: { children: ReactNode; className?: string }) {
  const calm = useReducedMotion();
  return (
    <motion.div className={className} initial={calm ? false : "hidden"} whileInView="show" viewport={{ once: true, margin: "-6% 0px" }}
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}>
      {children}
    </motion.div>
  );
}
export function StaggerItem({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <motion.div className={className} variants={{ hidden: { opacity: 0, y: 26, scale: 0.97 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: [0.22, 0.7, 0.2, 1] } } }}>{children}</motion.div>;
}

/** Card with a soft light that follows the cursor and a gentle lift on hover. */
export function SpotCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`spot-card group relative overflow-hidden rounded-2xl border border-line bg-paper p-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_40px_-18px_rgba(36,33,30,0.35)] ${className}`}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}>
      <span aria-hidden className="spot-glow pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <div className="relative">{children}</div>
    </div>
  );
}

function Word({ word, range, progress }: { word: string; range: [number, number]; progress: MotionValue<number> }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return <motion.span style={{ opacity }} className="mr-[0.28em] inline-block">{word}</motion.span>;
}

/** A big statement whose words light up one by one as you scroll past it. */
export function ScrollWords({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const calm = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = text.split(" ");
  if (calm) return <p className={className}>{text}</p>;
  return (
    <p ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => <Word key={i} word={w} progress={scrollYProgress} range={[i / words.length, Math.min(1, (i + 1.6) / words.length)]} />)}
    </p>
  );
}

/** The "how it works" timeline: the line draws itself as the section scrolls into view. */
export function StepLine({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.6"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <div ref={ref} className="relative">
      <div aria-hidden className="absolute left-[1.15rem] top-2 hidden h-[calc(100%-1rem)] w-0.5 bg-line sm:block md:left-1/2" />
      <motion.div aria-hidden style={{ scaleY: calm ? 1 : scale }} className="absolute left-[1.15rem] top-2 hidden h-[calc(100%-1rem)] w-0.5 origin-top bg-brand sm:block md:left-1/2" />
      {children}
    </div>
  );
}
