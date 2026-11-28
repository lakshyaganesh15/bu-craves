import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import data from "@/lib/cuisine-photos.json";
import { cuisineKey, cuisinePhotos, pickCuisinePhoto, rotateCuisinePhoto } from "@/lib/cuisine-photos";
import { imageFor } from "@/lib/photos";
import { cuisinePool, rowPhoto } from "@/lib/craving";

describe("supplied cuisine photos", () => {
  it("every listed photo exists in all three sizes", () => {
    for (const c of data.cuisines) for (const p of c.photos) for (const s of ["sm", "md", "lg"]) expect(existsSync(`public/cuisines/${c.key}-${p.n}-${s}.webp`), `${c.key}-${p.n}-${s}`).toBe(true);
  });
  it("recognises biryani spellings and nothing else", () => {
    expect(cuisineKey("Hyderabadi Chicken Biryani")).toBe("biryani");
    expect(cuisineKey("Veg Biriyani")).toBe("biryani");
    expect(cuisineKey("Paneer Roll")).toBeNull();
  });
  it("keeps diets honest: veg and egg dishes never get meat photos, non-veg never gets the veg one", () => {
    expect(cuisinePhotos("biryani", "md", "veg").every((p) => p.diet === "veg" || p.diet === "any")).toBe(true);
    expect(cuisinePhotos("biryani", "md", "egg").every((p) => p.diet === "egg" || p.diet === "any")).toBe(true);
    expect(cuisinePhotos("biryani", "md", "non_veg").every((p) => p.diet === "meat" || p.diet === "any")).toBe(true);
    expect(cuisinePhotos("biryani", "md", "unspecified", "Mutton Biryani").every((p) => p.diet === "meat")).toBe(true);
    expect(cuisinePhotos("biryani", "md", "unspecified", "Egg Biryani").every((p) => p.diet === "egg")).toBe(true);
    expect(cuisinePhotos("biryani", "md", "unspecified", "Veg Biryani").every((p) => p.diet === "veg")).toBe(true);
  });
  it("is stable per dish name but varies across names", () => {
    expect(pickCuisinePhoto("Chicken Biryani", "non_veg")?.src).toBe(pickCuisinePhoto("Chicken Biryani", "non_veg")?.src);
    const names = ["Chicken Biryani", "Mutton Biryani", "Hyderabadi Biryani", "Lucknowi Biryani", "Dum Biryani", "Special Biryani", "Biryani Bowl"];
    expect(new Set(names.map((n) => pickCuisinePhoto(n, "unspecified")?.src)).size).toBeGreaterThan(1);
  });
  it("imageFor uses them for biryani dishes (portrait md, landscape lg)", () => {
    expect(imageFor("Main Course", "Chicken Biryani", "portrait", "non_veg").src).toMatch(/^\/cuisines\/biryani-[24]-md\.webp$/);
    expect(imageFor("Main Course", "Veg Biryani", "landscape", "veg").src).toBe("/cuisines/biryani-1-lg.webp");
  });
  it("restaurant rows rotate so neighbours differ, and the fan starts with the supplied photos", () => {
    expect(rotateCuisinePhoto("Biryani", 0)?.src).not.toBe(rotateCuisinePhoto("Biryani", 1)?.src);
    expect(rowPhoto("Biryani", 5)?.src).toBe(rowPhoto("Biryani", 1)?.src); // 4 photos: 5 wraps to 1
    expect(cuisinePool("Biryani").slice(0, 4).every((p) => p.src.startsWith("/cuisines/"))).toBe(true);
    expect(cuisinePool("Pizza").length).toBeGreaterThan(0); // other cuisines keep working
  });
});
