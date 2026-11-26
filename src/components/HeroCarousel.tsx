"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { HERO_SLIDES } from "@/lib/hero";

/** Slow crossfade: a gentle 1.8s fade every 4.5s. Static first slide for reduced-motion users. */
export function HeroCarousel() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % HERO_SLIDES.length), 4500);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="absolute inset-0">
      {HERO_SLIDES.map((s, idx) => (
        <Image
          key={s.src} src={s.src} alt={idx === i ? s.alt : ""} fill sizes="(max-width: 768px) 90vw, 440px"
          priority={idx === 0} loading={idx === 0 ? undefined : "lazy"} quality={75}
          className="scale-[1.06] object-cover transition-opacity duration-[1800ms] ease-in-out motion-reduce:transition-none"
          style={{ opacity: idx === i ? 1 : 0 }}
        />
      ))}
      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
        {HERO_SLIDES.map((s, idx) => (
          <span key={s.src} className={`h-1.5 rounded-full bg-white transition-all duration-700 ${idx === i ? "w-6 opacity-100" : "w-1.5 opacity-60"}`} />
        ))}
      </div>
    </div>
  );
}
