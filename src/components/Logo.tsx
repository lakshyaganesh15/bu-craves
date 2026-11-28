"use client";
import React, { useEffect, useState } from "react";
import { PixelSprite } from "./pixel/PixelSprite";

/**
 * BU Craves logo: the pixel chef walks in with a cartoon bomb, the fuse sparks, BOOM (pixel confetti), and the bold chunky
 * letters "BU Craves" pop out of the burst, big and small. The chef then stands beside the wordmark. The navbar logo replays every 30 s
 * while the tab is visible. All motion is CSS (transform / opacity / scale only); reduced motion shows the finished logo at once (globals.css, ".bc2-").
 */

// [letter, size multiplier, rotation deg, baseline shift px, colour]  — "bold little big characters"
const LETTERS: [string, number, number, number, "ink" | "brand"][] = [
  ["b", 1, 0, 0, "ink"], ["u", 1, 0, 0, "ink"],
  ["c", 1, 0, 0, "brand"], ["r", 1, 0, 0, "brand"], ["a", 1, 0, 0, "brand"], ["v", 1, 0, 0, "brand"], ["e", 1, 0, 0, "brand"], ["s", 1, 0, 0, "brand"],
];
// confetti: [dx, dy, size, colour]  (fixed numbers: identical on server and client)
const BURST: [number, number, number, string][] = [
  [-46, -20, 5, "#E8502F"], [-30, -34, 4, "#F0BE4D"], [-12, -40, 6, "#F7F1E7"], [10, -38, 4, "#52613B"], [30, -32, 6, "#E8502F"], [48, -18, 4, "#F0BE4D"],
  [54, 2, 5, "#F7F1E7"], [44, 22, 4, "#E8502F"], [24, 34, 6, "#F0BE4D"], [2, 38, 4, "#52613B"], [-20, 34, 5, "#E8502F"], [-40, 20, 4, "#F7F1E7"],
  [-56, 0, 6, "#F0BE4D"], [-22, -8, 3, "#F7F1E7"], [26, -4, 3, "#F0BE4D"], [4, 14, 3, "#E8502F"],
];
const BOMB = [
  ".......yY.", "......Bb..", ".....Bb...", "...kkkkk..", "..kKkkkkk.", ".kKwkkkkkk", ".kwkkkkkkk", ".kkkkkkkkk", ".kkkkkkkkk", "..kkkkkkk.", "...kkkkk..",
];
const PAL: Record<string, string> = { k: "#24211E", K: "#3F3A35", w: "#F7F1E7", b: "#8A5A33", B: "#6B4527", y: "#F0BE4D", Y: "#FFE39A" };

function Bomb() {
  const rects: React.ReactElement[] = [];
  BOMB.forEach((row, y) => [...row].forEach((c, x) => { if (c !== ".") rects.push(<rect key={`${x}-${y}`} x={x} y={y} width="1.04" height="1.04" fill={PAL[c]} className={c === "y" || c === "Y" ? "bc2-fuse" : undefined} />); }));
  return <svg viewBox="0 0 10 11" width="20" height="22" shapeRendering="crispEdges" aria-hidden="true">{rects}</svg>;
}

/** The wordmark with its bomb and burst. The bomb and particles only show during the intro. */
function Wordmark({ fx }: { fx: boolean }) {
  return (
    <span className="bc2-word" aria-hidden="true">
      <span className="bc2-tile">
      {LETTERS.map(([ch, s, r, y, col], i) => (
        <span key={i} className={`bc2-l ${col === "brand" ? "bc2-brand" : "bc2-ink"} `}
          style={{ ["--i" as string]: i, ["--s" as string]: s, transform: `translateY(${y}px) rotate(${r}deg)`, fontSize: `calc(22px * ${s})` }}>{ch}</span>
      ))}
      </span>
      {fx && <span className="bc2-fx">
        <span className="bc2-flash" /><span className="bc2-shock" />
        <span className="bc2-bomb"><Bomb /></span>
        {BURST.map(([dx, dy, sz, c], i) => <i key={i} className="bc2-p" style={{ ["--dx" as string]: `${dx}px`, ["--dy" as string]: `${dy}px`, width: sz, height: sz, background: c, ["--k" as string]: i }} />)}
      </span>}
    </span>
  );
}

/** The chef on its own: used as the compact logo (small screens) and in the favicon. */
export function LogoMark({ size = 2, className = "" }: { size?: number; className?: string }) {
  return <span className={`bc2-chef-in inline-block ${className}`}><PixelSprite name="chef" size={size} /></span>;
}

/**
 * - `animated`: play the intro (navbar) and replay it every 30 s while the tab is visible. - `light`: for dark backgrounds.
 * Below 380px only the chef shows.
 */
export function Logo({ className = "", light = false, animated = false }: { className?: string; light?: boolean; animated?: boolean }) {
  const [run, setRun] = useState(0);
  const [fx, setFx] = useState(animated); // bomb + confetti exist only while the intro plays, then they are removed
  useEffect(() => {
    if (!animated) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setFx(false); return; }
    const hide = setTimeout(() => setFx(false), 2800);
    return () => clearTimeout(hide);
  }, [animated, run]);
  useEffect(() => {
    if (!animated || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") { setFx(true); setRun((r) => r + 1); } }, 30000);
    return () => clearInterval(t);
  }, [animated]);
  return (
    <span className={`bc2 ${animated ? "bc2-anim" : ""} ${light ? "bc2-light" : ""} inline-flex items-center ${className}`} data-ambient={animated ? "" : undefined}>
      <span key={run} className="bc2-run inline-flex items-center">
        <span className="bc2-chef"><LogoMark /></span>
        <Wordmark fx={fx} />
      </span>
      <span className="sr-only">BU Craves</span>
    </span>
  );
}
