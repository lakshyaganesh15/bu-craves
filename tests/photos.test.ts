import { describe, expect, it } from "vitest";
import { imageFor } from "@/lib/photos";

describe("photo matching respects diet", () => {
  it("never shows a meat photo for veg or egg dishes", () => {
    for (const pref of ["veg", "egg"] as const)
      for (const [c, n] of [["Biryani", "Veg Biryani"], ["Sandwich", "Veg Sandwich"], ["Snacks", "Nachos"], ["Pasta", "White Pasta"], ["Burger", "Veg Burger"], ["Tandoori", "Paneer Tikka"]]) {
        const src = imageFor(c, n, "portrait", pref).src;
        expect(src, `${n} (${pref})`).not.toMatch(/\/(02-burger|14-pasta|23-biryani-pan|25-bento-box|31-kebab|38-nachos|44-deli-sandwich-ham)-/);
      }
  });
  it("prefers meat photos for non-veg dishes", () => {
    expect(imageFor("Burger", "Chicken Burger", "portrait", "non_veg").src).toContain("02-burger");
    expect(imageFor("Burger", "Veg Burger", "portrait", "veg").src).toContain("45-burger");
    expect(imageFor("Sandwich", "Chicken Tikka Sandwich", "portrait", "non_veg").src).toContain("44-deli");
    expect(imageFor("Biryani", "Chicken Biryani", "portrait", "non_veg").src).toContain("23-biryani");
  });
  it("uses named photos and falls back to an illustration", () => {
    expect(imageFor("Sabzi", "Pav Bhaji", "portrait", "veg").src).toContain("40-pav-bhaji");
    expect(imageFor("Other", "Sample item", "portrait", "unspecified").kind).toBe("illustration");
  });
});
