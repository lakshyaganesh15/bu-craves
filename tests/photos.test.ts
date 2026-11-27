import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { slotsFor } from "@/lib/photos";
import slotData from "@/lib/photo-slots.json";

const SLOTS = slotData.slots as Record<string, { name: string; diet: "meat" | "veg" | "any" }>;
const first = (n: string, pref: any = "unspecified") => slotsFor(n, pref)[0] ?? "none";

describe("photo rules (checked by slot, independent of which photos are fetched yet)", () => {
  it("every rule points at a real slot, and every slot with a search query is used by a rule", () => {
    const used = new Set<string>();
    for (const [, slots] of slotData.rules as [string, string[]][]) for (const s of slots) { expect(SLOTS[s], `slot ${s}`).toBeDefined(); used.add(s); }
    for (const [k, v] of Object.entries(SLOTS)) if ((v as any).query) expect(used.has(k), `slot ${k} ${v.name} unused`).toBe(true);
  });

  it("the specific complaints: every flavour / dessert / curry gets its own photo type", () => {
    const own = (n: string, expected: string, pref: any = "veg") => expect(first(n, pref), n).toBe(expected);
    own("Black Currant Mojito", "88"); own("Blueberry Mojito", "53"); own("Strawberry Mojito", "89"); own("Watermelon Mojito", "90");
    own("Kiwi Mojito", "91"); own("Peach Mojito", "92"); own("Passion Fruit Mojito", "93"); own("Blue Lagoon", "94");
    own("Classic Mint Mojito", "42"); own("Fresh Lime Soda", "104"); own("Lemonade", "104");
    own("Gulab Jamun", "32"); own("Choco Waffle", "33"); own("Waffle with ice cream", "33");
    own("Black Forest Cake", "73"); own("Red Velvet Cake", "74"); own("Pineapple Cake", "75"); own("Chocolate Truffles Cake", "47");
    own("Blue Berry Pastry", "76"); own("Butter Scotch Cake", "77"); own("Chocolate Muffin", "79"); own("Dip Donut", "80");
    own("Kulfi Falooda", "85"); own("Kulfi Pista", "84"); own("Vanilla Ice Cream", "83"); own("Hot Brownie", "82"); own("Brownie Sundae", "48");
    own("Butter Chicken", "52", "non_veg"); own("Chicken Tikka Masala", "112", "non_veg"); own("Chicken Korma", "113", "non_veg");
    own("Kadhai Chicken", "114", "non_veg"); own("Home Style Chicken Curry", "115", "non_veg"); own("Chicken 65", "116", "non_veg");
    own("Egg Roll", "70", "egg"); own("Chicken Shawarma Roll", "71", "non_veg"); own("Chicken Seekh Roll", "72", "non_veg"); own("Chicken Achari Roll", "46", "non_veg");
    own("Paneer Kathi Roll", "08"); own("Chilli Paneer Dry / Gravy", "122"); own("Veg Manchurian", "50"); own("Chicken Manchurian", "107", "non_veg");
    own("Paneer Thai Green Curry", "108"); own("Non Veg Thai Red Curry", "111", "non_veg");
    own("Red Sauce Pasta", "127"); own("Pink Sauce Pasta", "126"); own("White Sauce Pasta", "51");
    own("Boondi Raita", "128"); own("Vada Pao", "106"); own("Garlic Toast with Cheese", "64"); own("Chilli Cheese Garlic Bread", "64");
    own("Garlic Naan", "29"); own("Chicken Curry (2 Pcs.) with Rice / Parantha / Naan", "115", "non_veg");
    own("Paneer Fried Rice", "49"); own("Paneer Paratha", "15"); own("Paneer Butter Masala", "26"); own("Kala Khatta", "96"); own("Roohafza", "97");
    own("Tadka Butter Milk", "103"); own("Lassi", "60"); own("Bottled Water", "98"); own("Strawberry Ice Tea", "105"); own("Ice Tea (Lemon / Peach)", "54");
    expect(first("Gobhi Gajar Matar", "veg")).toBe("none"); expect(first("Mushroom Matar", "veg")).toBe("none"); expect(first("Aloo Lasooni", "veg")).toBe("156"); // a potato curry: aloo-sabzi photo, never the paneer one
    own("Paneer Do Pyaza", "26"); own("Matar Paneer", "26");
    // Gobble Mess food: every kind of dish has its own photo type
    own("Gujrati Poha", "133"); own("Watermelon", "134"); own("Banana", "135"); own("Mixed Fruit", "136"); own("Corn Flakes", "137"); own("Chocos", "137");
    own("Veg Daliya", "138"); own("Sweet Milk Daliya", "138"); own("Milk", "139"); own("Coffee", "05"); own("Tea", "10"); own("Bread & Jam", "140");
    own("Boiled Egg", "141", "egg"); own("Egg Bhurji", "142", "egg"); own("Roti", "143"); own("Masala Roti", "143"); own("Garlic Naan", "29");
    own("Jhalmuri", "144"); own("Paani Poori", "145"); own("Sprouts Chaat", "146"); own("Besan Laddoo", "147"); own("Rice Kheer", "148");
    own("Suji Halwa", "149"); own("Pineapple Halwa", "149"); own("Shahi Tukda", "150"); own("Sarso Saag", "151"); own("Aam Panna", "152");
    own("Pindi Chole", "153"); own("Amritsari Chole", "153"); own("Rajma Raseela", "154"); own("Kadhi Pakoda", "155"); own("Jeera Aloo", "156");
    own("Achari Aloo", "156"); own("Kolhapuri Veg", "157"); own("Navratan Korma", "157"); own("Fryums & Papad", "158");
    own("Steamed Rice", "159"); own("Jeera Rice", "159"); own("Veg Pulao", "160"); own("Dal Maharaja", "27"); own("Lobiya Dal", "27");
    own("Orange Tang", "99"); own("Mango Tang", "95"); own("Aloo Sandwich", "12"); own("Aloo Paratha", "15"); own("Chole Bhature", "39");
    own("Sweet Corn", "130"); own("Crispy Corn", "131"); own("Aloo Patties", "123"); own("Veg Seekh Kebab", "121"); own("Hot Chocolate", "55");
  });

  it("matches the clear cases", () => {
    expect(first("Chicken Burger", "non_veg")).toBe("02"); expect(first("Veg Burger", "veg")).toBe("45");
    expect(first("Chicken Tikka Sandwich", "non_veg")).toBe("44"); expect(first("Chicken Biryani", "non_veg")).toBe("23");
    expect(first("Pav Bhaji", "veg")).toBe("40"); expect(first("Paneer Lababdar", "veg")).toBe("26");
    expect(first("Paneer Tikka", "veg")).toBe("43"); expect(first("Cold Coffee", "veg")).toBe("35"); expect(first("Mango Shake", "veg")).toBe("13");
    expect(first("Sample item - edit me")).toBe("none");
  });

  it("across ALL menu dishes: never a meat photo for veg/egg dishes, never a veg-only photo for non-veg/egg dishes", () => {
    let place = "", pref = "";
    const dishes: [string, string][] = [];
    for (const l0 of readFileSync("supabase/data/outlet_menus.txt", "utf8").split("\n")) {
      const l = l0.trim();
      if (!l || l.startsWith("#")) continue;
      if (l.startsWith("@")) { const p = l.slice(1).split("|").map((x) => x.trim()); place = p[0]; pref = p[3]; continue; }
      const name = l.split("|")[0].trim();
      const fp = pref === "auto" ? (/chicken|mutton|fish|prawn|keema|lamb|ham\b|sausage|salami|pepperoni/i.test(name) ? "non_veg" : /egg|omelette/i.test(name) ? "egg" : "unspecified") : pref;
      dishes.push([name, fp]);
    }
    expect(dishes.length).toBeGreaterThan(700);
    for (const [name, pref2] of dishes) {
      for (const s of slotsFor(name, pref2 as any)) {
        if (pref2 === "veg" || pref2 === "egg") expect(SLOTS[s].diet, `${name} (${pref2}) -> ${s} ${SLOTS[s].name}`).not.toBe("meat");
        if (pref2 === "non_veg" || pref2 === "egg") expect(SLOTS[s].diet, `${name} (${pref2}) -> ${s} ${SLOTS[s].name}`).not.toBe("veg");
      }
    }
  });
});
