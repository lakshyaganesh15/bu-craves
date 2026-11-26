"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { HERO_SLIDES } from "@/lib/hero";

/** Slow crossfade (a gentle 1.6s fade every 4.5s). Static first slide when the user prefers reduced motion. */
export function HeroCarousel() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % HERO_SLIDES.length), 4500);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="absolute inset-0" aria-hidden="false">
      {HERO_SLIDES.map((s, idx) => (
        <Image
          key={s.src} src={s.src} alt={idx === i ? s.alt : ""} fill sizes="(max-width: 896px) 100vw, 896px"
          priority={idx === 0} loading={idx === 0 ? undefined : "lazy"} quality={70}
          className="object-cover transition-opacity duration-[1600ms] ease-in-out motion-reduce:transition-none"
          style={{ opacity: idx === i ? 1 : 0 }}
        />
      ))}
    </div>
  );
}
