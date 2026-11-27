"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";

export interface TrendingItem { id: string; href: string; dish: string; place: string; rating: number; reviews: number; image: string; imageLabel: string }

/**
 * Curved, draggable gallery of trending dishes (adapted from the React Bits "Circular Gallery" idea, without WebGL so it stays
 * light on phones). Desktop: the row bends around the centre, drifts slowly and pauses while you interact. Touch: plain swipe.
 */
export function TrendingGallery({ items }: { items: TrendingItem[] }) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const desktop = window.matchMedia("(min-width: 768px) and (hover: hover)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
    let raf = 0, paused = false, dir = 1, down = false, startX = 0, startScroll = 0;

    const bend = () => {
      if (!desktop) return;
      const mid = el.scrollLeft + el.clientWidth / 2;
      cards.forEach((c) => {
        const d = (c.offsetLeft + c.offsetWidth / 2 - mid) / (el.clientWidth / 2);
        const a = Math.min(1.4, Math.abs(d));
        c.style.transform = `translateY(${a * a * 34}px) rotate(${d * 5}deg) scale(${1 - a * 0.05})`;
      });
    };
    const tick = () => {
      if (!paused && !calm && desktop && el.scrollWidth > el.clientWidth + 8) {
        el.scrollLeft += dir * 0.45;
        if (el.scrollLeft <= 0) dir = 1;
        if (el.scrollLeft >= el.scrollWidth - el.clientWidth - 1) dir = -1;
      }
      bend();
      raf = requestAnimationFrame(tick);
    };
    const onDown = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; down = true; paused = true; startX = e.clientX; startScroll = el.scrollLeft; el.style.cursor = "grabbing"; };
    const onMove = (e: PointerEvent) => { if (down) el.scrollLeft = startScroll - (e.clientX - startX); };
    const onUp = () => { down = false; el.style.cursor = ""; };
    const hold = () => { paused = true; };
    const release = () => { if (!down) paused = false; };
    // pause when off screen
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!raf) raf = requestAnimationFrame(tick); } else { cancelAnimationFrame(raf); raf = 0; } });
    io.observe(el);
    el.addEventListener("pointerdown", onDown); window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp);
    el.addEventListener("pointerenter", hold); el.addEventListener("pointerleave", release); el.addEventListener("focusin", hold); el.addEventListener("focusout", release);
    return () => {
      cancelAnimationFrame(raf); io.disconnect();
      el.removeEventListener("pointerdown", onDown); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointerenter", hold); el.removeEventListener("pointerleave", release); el.removeEventListener("focusin", hold); el.removeEventListener("focusout", release);
    };
  }, [items.length]);

  return (
    <div ref={scroller} className="no-scrollbar snap-row -mx-4 flex select-none gap-5 overflow-x-auto px-4 pb-14 pt-4 md:gap-8 md:px-[8vw]" role="list" aria-label="Trending dishes">
      {items.map((it) => (
        <Link key={it.id} href={it.href} data-card role="listitem" draggable={false} onDragStart={(e) => e.preventDefault()}
          className="group w-60 shrink-0 will-change-transform md:w-72">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={it.image} alt={it.imageLabel} width={288} height={360} loading="lazy" draggable={false} className="aspect-[4/5] w-full rounded-lg object-cover" />
          <div className="mt-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display truncate text-xl font-semibold leading-tight tracking-[-0.02em] group-hover:underline">{it.dish}</p>
              <p className="truncate text-sm text-ink/60">{it.place}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="tabular font-display text-xl font-semibold">{it.rating.toFixed(1)}</p>
              <p className="tabular text-xs text-ink/55">{it.reviews} review{it.reviews === 1 ? "" : "s"}</p>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
