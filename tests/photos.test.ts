import { describe, expect, it } from "vitest";
import { imageFor } from "@/lib/photos";

const slot = (c: string, n: string, pref: any = "unspecified") => {
  const i = imageFor(c, n, "portrait", pref);
  return i.kind === "photo" ? /\/(\d+)-/.exec(i.src)![1] : "illustration";
};

describe("photo matching is strict and diet-aware", () => {
  it("never shows a meat photo for veg or egg dishes", () => {
    const meat = new Set(["02", "14", "23", "25", "31", "38", "44"]);
    for (const pref of ["veg", "egg"] as const)
      for (const [c, n] of [["Biryani", "Veg Biryani"], ["Sandwich", "Veg Sandwich"], ["Snacks", "Nachos"], ["Pasta", "White Pasta"], ["Burger", "Veg Burger"], ["Tandoori", "Paneer Tikka"], ["Chinese", "Veg Fried Rice"]])
        expect(meat.has(slot(c, n, pref)), `${n} (${pref})`).toBe(false);
  });
  it("never shows a veg-only photo for non-veg or egg dishes", () => {
    const veg = new Set(["08", "09", "12", "21", "22", "26", "27", "43"]);
    for (const [c, n, p] of [["Rolls", "Chicken Tikka Roll", "non_veg"], ["Rolls", "Egg Roll", "egg"], ["Main Course", "Butter Chicken", "non_veg"], ["Chinese", "Chicken Hakka Noodles", "non_veg"], ["Rolls", "Chicken Shawarma Wrap", "non_veg"]] as const)
      expect(veg.has(slot(c, n, p)), n).toBe(false);
  });
  it("fixes the wrong matches found in the audit", () => {
    expect(slot("Drinks", "Black Currant Mojito", "veg")).toBe("illustration");
    expect(slot("Drinks", "Classic Mint Mojito", "veg")).toBe("42");
    expect(slot("Cakes", "Black Forest Cake")).toBe("illustration");
    expect(slot("Desserts", "Gulab Jamun", "veg")).toBe("32");
    expect(slot("Drinks", "Strawberry Ice Tea", "veg")).toBe("illustration");
    expect(slot("Drinks", "Masala Chai", "veg")).toBe("10");
    expect(slot("Chinese", "Chinese Platter - Veg / Non Veg")).not.toBe("05");
    expect(slot("Cakes", "Pineapple Cake")).toBe("illustration");
    expect(slot("Street Food", "Vada Pao", "veg")).not.toBe("07");
    expect(slot("Main Course", "Dal Makhani", "veg")).toBe("27");
    expect(slot("Roti", "Aloo Pyaz Parantha with Curd & Pickle", "veg")).toBe("15");
    expect(slot("Drinks", "Hot Chocolate", "veg")).toBe("illustration");
    expect(slot("Drinks", "Bottled Water", "veg")).toBe("illustration");
    expect(slot("Burger", "Egg & Mayo Burger", "egg")).toBe("45");
  });
  it("routes new categories to their own slots (used once those photos exist)", () => {
    const rule = (c: string, n: string, pref: any = "unspecified") => imageFor(c, n, "portrait", pref).kind; // illustration until the photo is fetched
    expect(rule("Cakes", "Red Velvet Cake")).toBe("illustration");
  });
  it("matches the clear cases", () => {
    expect(slot("Burger", "Chicken Burger", "non_veg")).toBe("02");
    expect(slot("Burger", "Veg Burger", "veg")).toBe("45");
    expect(slot("Sandwich", "Chicken Tikka Sandwich", "non_veg")).toBe("44");
    expect(slot("Biryani", "Chicken Biryani", "non_veg")).toBe("23");
    expect(slot("Sabzi", "Pav Bhaji", "veg")).toBe("40");
    expect(slot("Main Course", "Paneer Lababdar", "veg")).toBe("26");
    expect(slot("Tandoori", "Chicken Tikka", "non_veg")).toBe("31");
    expect(slot("Tandoori", "Paneer Tikka", "veg")).toBe("43");
    expect(slot("Drinks", "Cold Coffee", "veg")).toBe("35");
    expect(slot("Drinks", "Mango Shake", "veg")).toBe("13");
    expect(slot("Other", "Sample item - edit me")).toBe("illustration");
  });
});
