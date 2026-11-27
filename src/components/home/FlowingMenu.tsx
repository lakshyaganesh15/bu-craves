"use client";
import Link from "next/link";
import { useState } from "react";
import type { FoodTile } from "@/lib/photos";

export interface MenuRow { href: string; index: string; title: string; blurb: string; count: number; tiles: readonly FoodTile[] }

/**
 * Category rows (adapted from the React Bits "Flowing Menu" idea). On hover or keyboard focus a coloured strip of food
 * imagery flows in from the edge the pointer entered. On touch screens there is no hover, so each row shows its imagery inline.
 */
export function FlowingMenu({ rows }: { rows: MenuRow[] }) {
  const [state, setState] = useState<Record<number, { open: boolean; from: "top" | "bottom" }>>({});
  const enter = (i: number, e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setState((s) => ({ ...s, [i]: { open: true, from: e.clientY - r.top < r.height / 2 ? "top" : "bottom" } }));
  };
  const leave = (i: number, e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setState((s) => ({ ...s, [i]: { open: false, from: e.clientY - r.top < r.height / 2 ? "top" : "bottom" } }));
  };
  return (
    <ul className="border-b border-ink/20">
      {rows.map((row, i) => {
        const st = state[i] ?? { open: false, from: "top" as const };
        const items = Array.from({ length: 4 }, () => row.tiles).flat();
        return (
          <li key={row.href} className="relative border-t border-ink/20" onPointerEnter={(e) => enter(i, e)} onPointerLeave={(e) => leave(i, e)}>
            <Link href={row.href} className={`relative z-0 flex min-h-28 items-center gap-4 py-5 md:min-h-40 md:gap-8 transition-opacity duration-300 ${st.open ? "[@media(hover:hover)]:opacity-0" : ""}`}
              onFocus={() => setState((s) => ({ ...s, [i]: { open: true, from: "top" } }))} onBlur={() => setState((s) => ({ ...s, [i]: { open: false, from: "top" } }))}>
              <span className="font-pixel w-10 shrink-0 text-xs text-ink/50 md:w-16 md:text-sm">{row.index}</span>
              <span className="min-w-0 flex-1">
                <span className="font-display block text-[clamp(2rem,6.5vw,5rem)] font-semibold leading-[0.95] tracking-[-0.04em]">{row.title}</span>
                <span className="mt-1 block text-sm text-ink/60">{row.blurb}</span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-2 md:flex-row md:items-center md:gap-4">
                <span className="flex gap-1.5 [@media(hover:hover)]:hidden">
                  {row.tiles.map((t, k) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={k} src={t.src} alt="" width={48} height={60} loading="lazy" className="h-12 w-10 rounded-md object-cover" />
                  ))}
                </span>
                <span className="tabular text-sm text-ink/60">{row.count} place{row.count === 1 ? "" : "s"}</span>
                <span className="hidden h-11 w-11 items-center justify-center rounded-full border border-ink/25 text-lg md:flex" aria-hidden="true">→</span>
              </span>
            </Link>
            {/* the strip that flows in (hover devices only) */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 hidden overflow-hidden transition-transform duration-500 ease-[cubic-bezier(.22,.7,.2,1)] [@media(hover:hover)]:block"
              style={{ transform: st.open ? "translateY(0)" : st.from === "top" ? "translateY(-101%)" : "translateY(101%)" }}>
              <div className="flex h-full items-center bg-brand text-cream transition-transform duration-500 ease-[cubic-bezier(.22,.7,.2,1)]"
                style={{ transform: st.open ? "translateY(0)" : st.from === "top" ? "translateY(101%)" : "translateY(-101%)" }}>
                <div className="marquee-track items-center" style={{ ["--dur" as string]: "26s" }}>
                  {[0, 1].map((g) => (
                    <div key={g} className="flex shrink-0 items-center gap-10 pr-10">
                      {items.map((t, k) => (
                        <span key={k} className="flex items-center gap-10">
                          <span className="font-display whitespace-nowrap text-[clamp(2rem,5vw,4rem)] font-semibold uppercase tracking-[-0.03em]">{row.title}</span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={t.src} alt="" width={120} height={150} loading="lazy" className="h-24 w-20 rounded-md object-cover md:h-28 md:w-24" />
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
