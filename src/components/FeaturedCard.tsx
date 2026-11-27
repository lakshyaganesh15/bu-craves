"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { DishArt } from "./art/DishArt";

/**
 * Featured dish card. Two effects, used only on the top results so normal browsing stays fast:
 *  - Tilted card: subtle perspective tilt that follows the pointer (desktop only).
 *  - Pixel transition: the tile dissolves, square by square, into the dish's pixel-art drawing on hover or focus.
 */
export function FeaturedCard({ href, image, imageLabel, category, name, children }: { href: string; image: string; imageLabel: string; category: string; name: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const fine = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches;
  const move = (e: React.PointerEvent) => {
    if (!fine() || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.transform = `perspective(900px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 8).toFixed(2)}deg)`;
  };
  const reset = () => { if (ref.current) ref.current.style.transform = ""; setOn(false); };
  const N = 6;
  return (
    <div ref={ref} onPointerMove={move} onPointerEnter={() => setOn(true)} onPointerLeave={reset} onFocus={() => setOn(true)} onBlur={() => setOn(false)}
      className="transition-transform duration-200 ease-out will-change-transform">
      <Link href={href} className="relative block aspect-[21/9] overflow-hidden rounded-lg" aria-label={`${name}: open place`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={imageLabel} width={480} height={270} loading="lazy" className="h-full w-full object-cover" />
        <span aria-hidden="true" className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${N}, 1fr)`, gridTemplateRows: `repeat(${N / 2}, 1fr)` }}>
          {Array.from({ length: N * (N / 2) }, (_, i) => (
            <i key={i} className="bg-cream transition-opacity duration-200" style={{ opacity: on ? 1 : 0, transitionDelay: `${((i * 37) % 11) * 28}ms` }} />
          ))}
        </span>
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center transition-opacity duration-200" style={{ opacity: on ? 1 : 0, transitionDelay: on ? "260ms" : "0ms" }}>
          <DishArt category={category} name={name} className="aspect-square h-[85%]" rounded="rounded-md" />
        </span>
      </Link>
      {children}
    </div>
  );
}
