import { describe, expect, it } from "vitest";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { Logo, LogoMark } from "@/components/Logo";

describe("BU Craves logo", () => {
  it("is accessible: one readable name, decorative visuals", () => {
    const html = renderToStaticMarkup(h(Logo, { animated: true }));
    expect(html).toContain("BU Craves"); // sr-only text
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("bc2-anim");
  });
  it("static variants carry no intro animation class (footer, auth card)", () => {
    expect(renderToStaticMarkup(h(Logo, { light: true }))).not.toContain("bc2-anim");
    expect(renderToStaticMarkup(h(LogoMark, { size: 2 }))).not.toContain("bc2-anim");
    expect(renderToStaticMarkup(h(Logo, { light: true }))).toContain("bc2-light");
  });
  it("brand files exist and reduced motion shows the finished logo", () => {
    for (const f of ["public/logo/bu-craves-mark.svg", "public/logo/bu-craves-lockup.svg", "public/logo/bu-craves-lockup-on-dark.svg", "src/app/icon.svg", "src/app/apple-icon.png"]) expect(() => readFileSync(f), f).not.toThrow();
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{[\s\S]*\.bc2-anim \*, \.bc2 \* \{ animation-delay: 0s !important; \}/);
    expect(css).toMatch(/\.bc2-bomb, \.bc2-flash, \.bc2-shock, \.bc2-p \{ position: absolute; opacity: 0; visibility: hidden; \}/);
  });
});
