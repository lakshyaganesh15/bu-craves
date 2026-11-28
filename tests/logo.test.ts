import { describe, expect, it } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { Logo, LogoMark } from "@/components/Logo";

describe("BU Craves logo", () => {
  it("is accessible: one readable name, decorative SVG, no duplicate text", () => {
    const html = renderToStaticMarkup(h(Logo, { animated: true }));
    expect(html).toContain("BU Craves"); // sr-only text
    expect(html).toContain('aria-hidden="true"'); // emblem + visual letters are decorative
    expect(html).toContain("bc-anim");
  });
  it("static variants carry no intro animation class (footer, auth card, favicon contexts)", () => {
    expect(renderToStaticMarkup(h(Logo, { light: true }))).not.toContain("bc-anim");
    expect(renderToStaticMarkup(h(LogoMark, { size: 24 }))).not.toContain("bc-anim");
    expect(renderToStaticMarkup(h(Logo, { light: true }))).toContain("bc-light");
  });
  it("two logos on one page never share SVG gradient ids", () => {
    const ids = (html: string) => [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    const a = ids(renderToStaticMarkup(h("div", null, h(LogoMark, {}), h(LogoMark, {}))));
    expect(new Set(a).size).toBe(a.length);
  });
  it("brand files exist and the reduced-motion rule finishes the intro instantly", () => {
    for (const f of ["public/logo/bu-craves-mark.svg", "public/logo/bu-craves-lockup.svg", "public/logo/bu-craves-lockup-on-dark.svg", "src/app/icon.svg", "src/app/apple-icon.png"]) expect(() => readFileSync(f), f).not.toThrow();
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{[\s\S]*\.bc-anim \*, \.bc-logo \* \{ animation-delay: 0s !important; \}/);
    // base (no animation) state is the finished logo: only the effect layers are hidden
    expect(css).toMatch(/\.bc-trail, \.bc-pulse, \.bc-pulse-glow, \.bc-ring, \.bc-flash \{ opacity: 0; \}/);
  });
});
