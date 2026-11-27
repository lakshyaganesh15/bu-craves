"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Pauses decorative CSS animations ([data-ambient]) while they are off screen, so they cost nothing on phones.
 *  Starts after hydration has finished so it never changes server-rendered attributes mid-hydration. */
export function Ambient() {
  const path = usePathname();
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    let io: IntersectionObserver | undefined;
    const t = window.setTimeout(() => {
      io = new IntersectionObserver((entries) => {
        entries.forEach((e) => ((e.target as HTMLElement).dataset.offscreen = e.isIntersecting ? "0" : "1"));
      }, { rootMargin: "80px" });
      document.querySelectorAll("[data-ambient]").forEach((el) => io!.observe(el));
    }, 1500);
    return () => { window.clearTimeout(t); io?.disconnect(); };
  }, [path]);
  return null;
}
