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
    expect(cuisineKey("Pasta Alfredo")).toBeNull();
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
    expect(cuisinePool("Chinese").length).toBeGreaterThan(0); // other cuisines keep working
  });
});

describe("south indian photos", () => {
  it("dosa and uttapam dishes get matching photos; a meal photo is never used for a dosa", () => {
    expect(cuisineKey("Masala Dosa")).toBe("south-indian");
    expect(cuisineKey("Onion Uttapam")).toBe("south-indian");
    for (const n of ["Masala Dosa", "Paper Dosa", "Mysore Masala Dosa", "Cheese Dosa"]) expect(cuisinePhotos("south-indian", "md", "veg", n).every((p) => p.n !== 3)).toBe(true);
    expect(cuisinePhotos("south-indian", "md", "veg", "Onion Uttapam").map((p) => p.n)).toEqual([2]);
    expect(cuisinePhotos("south-indian", "md", "veg", "South Indian Meal").some((p) => p.n === 3)).toBe(true);
  });
  it("an idli or vada dish keeps its own photo (no dosa picture for it), but the cuisine label still rotates all four", () => {
    expect(cuisineKey("Idli Sambar")).toBeNull();
    expect(imageFor("Breakfast", "Idli Sambar").src).not.toContain("/cuisines/south-indian");
    expect(imageFor("Breakfast", "Masala Dosa").src).toMatch(/\/cuisines\/south-indian-[14]-md\.webp$/);
    expect(cuisineKey("Dosa & Idli", "label")).toBe("south-indian");
    expect(new Set([0, 1, 2, 3].map((i) => rotateCuisinePhoto("Dosa & Idli", i)?.src)).size).toBe(4);
  });
  it("biryani and south indian do not steal each other's labels", () => {
    expect(cuisineKey("Biryani", "label")).toBe("biryani");
    expect(cuisineKey("South Indian", "label")).toBe("south-indian");
    expect(cuisineKey("Chinese", "label")).toBeNull();
  });
});

describe("pizza photos", () => {
  it("veg pizzas only get the margherita photo; meat pizzas never get it", () => {
    expect(cuisineKey("Margherita Pizza")).toBe("pizza");
    expect(cuisinePhotos("pizza", "md", "veg").map((p) => p.n)).toEqual([3]);
    expect(cuisinePhotos("pizza", "md", "non_veg").map((p) => p.n).sort()).toEqual([1, 2, 4]);
    expect(cuisinePhotos("pizza", "md", "unspecified", "Margherita Pizza").map((p) => p.n)).toEqual([3]);
    expect(cuisinePhotos("pizza", "md", "unspecified", "Peppy Paneer Pizza").map((p) => p.n)).toEqual([3]);
    expect(cuisinePhotos("pizza", "md", "unspecified", "Pepperoni Pizza").map((p) => p.n)).toEqual([1]);
    expect(cuisinePhotos("pizza", "md", "unspecified", "Chicken Keema Pizza").every((p) => p.n !== 3)).toBe(true);
  });
  it("labels and dishes", () => {
    expect(cuisineKey("Pizza", "label")).toBe("pizza");
    expect(imageFor("Pizza", "Margherita Pizza", "landscape", "veg").src).toBe("/cuisines/pizza-3-lg.webp");
    expect(new Set([0, 1, 2, 3].map((i) => rotateCuisinePhoto("Pizza", i)?.src)).size).toBe(4);
  });
});

describe("burger photos (all meat photos)", () => {
  it("a veg or unknown-diet burger never gets a meat photo; known non-veg ones do", () => {
    expect(cuisineKey("Classic Veggie Burger")).toBe("burger");
    expect(cuisinePhotos("burger", "md", "veg")).toEqual([]);
    expect(cuisinePhotos("burger", "md", "unspecified", "Crunchy Paneer Burger")).toEqual([]);
    expect(cuisinePhotos("burger", "md", "unspecified", "Retro Aloo Tikki Burger")).toEqual([]);
    expect(cuisinePhotos("burger", "md", "unspecified", "Maharaja Burger")).toEqual([]); // diet unknown: play safe
    expect(cuisinePhotos("burger", "md", "non_veg").length).toBe(4);
    expect(cuisinePhotos("burger", "md", "unspecified", "Chicken Burger").length).toBeGreaterThan(0);
    expect(cuisinePhotos("burger", "md", "unspecified", "BBQ Bacon Burger").map((p) => p.n)).toEqual([4]);
  });
  it("imageFor keeps a stock photo for veg burgers, and the cuisine label still rotates all four", () => {
    expect(imageFor("Burger", "Classic Veggie Burger", "portrait", "veg").src).not.toContain("/cuisines/burger");
    expect(imageFor("Burger", "Chicken Burger", "portrait", "non_veg").src).toContain("/cuisines/burger-");
    expect(new Set([0, 1, 2, 3].map((i) => rotateCuisinePhoto("Burger", i)?.src)).size).toBe(4);
  });
});

describe("indian sweets photos", () => {
  it("laddu, barfi and modak dishes get the right photo; gulab jamun and kheer keep their own", () => {
    expect(cuisinePhotos("indian-sweets", "md", "veg", "Motichoor Laddu").map((p) => p.n)).toEqual([1, 5]);
    expect(cuisinePhotos("indian-sweets", "md", "veg", "Kaju Barfi").map((p) => p.n)).toEqual([2]);
    expect(cuisinePhotos("indian-sweets", "md", "veg", "Ganesh Modak").map((p) => p.n)).toEqual([3]);
    expect(cuisinePhotos("indian-sweets", "md", "veg", "Boondi Laddu").every((p) => p.n !== 3 && p.n !== 4)).toBe(true);
    expect(cuisineKey("Gulab Jamun")).toBeNull();
    expect(cuisineKey("Rice Kheer")).toBeNull();
    expect(cuisineKey("Indian Sweets", "label")).toBe("indian-sweets");
    expect(new Set([0, 1, 2, 3, 4].map((i) => rotateCuisinePhoto("Indian Sweets", i)?.src)).size).toBe(5);
  });
});

describe("cake photos", () => {
  it("cake dishes get cake photos by flavour; the Cakes & Waffles label rotates all five; waffles and brownies keep their own", () => {
    expect(cuisineKey("Chocolate Truffle Cake")).toBe("cakes");
    expect(cuisinePhotos("cakes", "md", "unspecified", "Chocolate Truffle Cake").map((p) => p.n)).toEqual([3]);
    expect(cuisinePhotos("cakes", "md", "unspecified", "Red Velvet Cake").map((p) => p.n)).toEqual([4]);
    expect(cuisinePhotos("cakes", "md", "unspecified", "Black Forest Cake").length).toBe(5);
    expect(cuisineKey("Cakes & Waffles", "label")).toBe("cakes");
    expect(new Set([0, 1, 2, 3, 4].map((i) => rotateCuisinePhoto("Cakes & Waffles", i)?.src)).size).toBe(5);
    expect(cuisineKey("Belgian Waffle")).toBeNull();
    expect(cuisineKey("Brownie")).toBeNull();
  });
  it("Indian Sweets still resolves to sweets, not cakes", () => expect(cuisineKey("Indian Sweets", "label")).toBe("indian-sweets"));
});

describe("momos photos", () => {
  it("momo dishes and the Momos label use the five photos; gravy momos get the afghani photo", () => {
    expect(cuisineKey("Chicken Steamed Momos")).toBe("momos");
    expect(cuisineKey("Momos", "label")).toBe("momos");
    expect(cuisinePhotos("momos", "md", "unspecified", "Afghani Momos").map((p) => p.n)).toEqual([1]);
    expect(cuisinePhotos("momos", "md", "veg", "Veg Momos").length).toBeGreaterThan(1);
    expect(new Set([0, 1, 2, 3, 4].map((i) => rotateCuisinePhoto("Momos", i)?.src)).size).toBe(5);
    expect(imageFor("Snacks", "Chicken Momos", "portrait", "non_veg").src).toContain("/cuisines/momos-");
  });
});

describe("north indian photos", () => {
  it("veg thalis never get the chicken biryani set; meat photos only for non-veg", () => {
    expect(cuisineKey("North Indian Meal", "label")).toBe("north-indian");
    expect(cuisineKey("Dal Makhani")).toBe("north-indian");
    expect(cuisinePhotos("north-indian", "md", "veg", "Veg Thali").every((p) => p.diet !== "meat")).toBe(true);
    expect(cuisinePhotos("north-indian", "md", "unspecified", "Mess Thali").every((p) => p.diet === "veg")).toBe(true);
    expect(cuisinePhotos("north-indian", "md", "veg", "Dal Makhani").map((p) => p.n)).toEqual([3]);
    expect(cuisinePhotos("north-indian", "md", "non_veg", "Chicken Combo Meal").every((p) => p.diet === "meat")).toBe(true);
    expect(new Set([0, 1, 2, 3, 4].map((i) => rotateCuisinePhoto("North Indian Meal", i)?.src)).size).toBe(5);
  });
});

describe("tandoori photos (4 meat, 1 veg)", () => {
  it("paneer tikka gets only the veg photo; chicken dishes never get the paneer one; unknown diet plays safe", () => {
    expect(cuisineKey("Paneer Tikka")).toBe("tandoori");
    expect(cuisineKey("Tandoori Starters", "label")).toBe("tandoori");
    expect(cuisinePhotos("tandoori", "md", "veg", "Paneer Tikka").map((p) => p.n)).toEqual([4]);
    expect(cuisinePhotos("tandoori", "md", "unspecified", "Paneer Tikka").map((p) => p.n)).toEqual([4]);
    expect(cuisinePhotos("tandoori", "md", "non_veg", "Chicken Tikka").every((p) => p.n !== 4)).toBe(true);
    expect(cuisinePhotos("tandoori", "md", "unspecified", "Mushroom Tikka").map((p) => p.n)).toEqual([4]);
    expect(cuisinePhotos("tandoori", "md", "unspecified", "Tandoori Platter").map((p) => p.n)).toEqual([4]); // diet unknown: veg only
    expect(cuisinePhotos("tandoori", "md", "unspecified", "Chicken Seekh Kebab").map((p) => p.n).sort()).toEqual([1, 2, 5]);
    expect(new Set([0, 1, 2, 3, 4].map((i) => rotateCuisinePhoto("Tandoori Starters", i)?.src)).size).toBe(5);
  });
});

describe("kathi roll photos", () => {
  it("kathi roll dishes use them; spring rolls and cream rolls do not; veg rolls never get the chicken one", () => {
    expect(cuisineKey("Chicken Kathi Roll")).toBe("kathi-rolls");
    expect(cuisineKey("Paneer Roll")).toBe("kathi-rolls");
    expect(cuisineKey("Veg Spring Roll")).toBeNull();
    expect(cuisineKey("Cream Roll")).toBeNull();
    expect(cuisineKey("Kathi Rolls", "label")).toBe("kathi-rolls");
    expect(cuisinePhotos("kathi-rolls", "md", "veg", "Paneer Kathi Roll").map((p) => p.n)).not.toContain(2);
    expect(cuisinePhotos("kathi-rolls", "md", "non_veg", "Chicken Kathi Roll").map((p) => p.n)).not.toContain(1);
    expect(new Set([0, 1, 2, 3].map((i) => rotateCuisinePhoto("Kathi Rolls", i)?.src)).size).toBe(4);
  });
});
