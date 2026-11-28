// Real food photos picked by hand for the "craving" decorations (Ask AI and Nearby pages). Slot numbers match src/lib/photo-manifest.json.
import manifest from "./photo-manifest.json";
import { imageFor } from "./photos";
import { cuisineKey, cuisinePhotos, rotateCuisinePhoto } from "./cuisine-photos";

type Entry = { name: string; portrait: string; landscape: string };
const M = manifest as Record<string, Entry>;

/** Photo URL for a manifest slot, or null if that slot has no photo. */
export function slotPhoto(slot: string, shape: "portrait" | "landscape" = "portrait"): { src: string; name: string } | null {
  const e = M[slot];
  return e ? { src: shape === "portrait" ? e.portrait : e.landscape, name: e.name.replace(/-/g, " ") } : null;
}

/** The floating plates on the Ask AI banner: biryani, pizza, butter chicken, chocolate cake. */
export const HERO_PLATES = ["04", "01", "52", "47"] as const;
/** Photos spinning in the "looking through the menus" loader. */
export const REEL_SLOTS = [["04", "02", "33", "52"], ["01", "11", "47", "39"], ["03", "07", "32", "40"]] as const;
/** Small thumbnails on the Ask AI example chips, in the same order as the chips. */
export const CHIP_SLOTS = ["116", "11", "04", "32"] as const;

/** Photo for a Nearby cuisine label: the normal dish matcher first, then a hand-picked fallback for labels it does not know. */
export function cuisinePhoto(label: string, shape: "portrait" | "landscape" = "portrait"): { src: string } | null {
  const ck = cuisineKey(label, "label");
  const own = ck ? cuisinePhotos(ck, shape === "portrait" ? "md" : "lg") : [];
  if (own.length) return { src: own[0].src };
  const img = imageFor("", label, shape);
  if (img.kind === "photo") return { src: img.src };
  const slot = /sweet|mithai|dessert/i.test(label) ? "32" : /tandoori|kebab|tikka|starter|grill/i.test(label) ? "118" : null;
  return slot ? slotPhoto(slot, shape) : null;
}

const POOLS: [RegExp, string[]][] = [
  [/biryani/i, ["04", "23", "128", "52", "143"]],
  [/north indian|thali|meal/i, ["06", "26", "112", "27", "29"]],
  [/burger/i, ["02", "45", "16", "123", "13"]],
  [/cake|waffle/i, ["33", "47", "48", "132", "32"]],
  [/dosa|idli|south/i, ["07", "22", "11", "133", "143"]],
  [/sweet|mithai/i, ["32", "147", "148", "47", "55"]],
  [/momo/i, ["03", "41", "131", "09", "30"]],
  [/pizza/i, ["01", "14", "126", "127", "16"]],
  [/tandoori|kebab|tikka|starter|grill/i, ["118", "119", "43", "31", "120"]],
  [/chinese|noodle|rice/i, ["09", "125", "49", "50", "107"]],
  [/roll|wrap/i, ["08", "46", "21", "43", "16"]],
  [/drink|shake|coffee|beverage|dessert/i, ["13", "35", "102", "42", "34"]],
];
const GENERIC = ["04", "01", "02", "03", "07"];

/** Up to five different real photos around a Nearby cuisine label, for the card fan. */
export function cuisinePool(label: string): { src: string; name: string }[] {
  const key = cuisineKey(label, "label");
  const custom = key ? cuisinePhotos(key, "md").map((p) => ({ src: p.src, name: p.alt })) : []; // supplied real photos first
  const slots = POOLS.find(([re]) => re.test(label))?.[1] ?? GENERIC;
  const stock = slots.map((s) => slotPhoto(s, "portrait")).filter((p): p is { src: string; name: string } => !!p);
  return [...custom, ...stock].slice(0, 5);
}

/** Small round photo for restaurant row number `index` of a cuisine: rotates through the cuisine's photos so neighbours differ. */
export function rowPhoto(label: string, index: number): { src: string } | null {
  const own = rotateCuisinePhoto(label, index, "sm");
  if (own) return { src: own.src };
  const pool = cuisinePool(label);
  return pool.length ? { src: pool[index % pool.length].src } : null;
}

/** One real photo from each supplied cuisine, mixed, for decorative wheels and strips. */
export function mixedCuisinePhotos(count = 9): string[] {
  const keys = ["biryani", "pizza", "burger", "momos", "south-indian", "indian-sweets", "cakes", "north-indian", "tandoori", "kathi-rolls"];
  const out: string[] = [];
  for (const k of keys) { const p = cuisinePhotos(k, "md")[0]; if (p) out.push(p.src); }
  return out.slice(0, count);
}

/** Different photos for the Rate page's fading background (so it does not repeat the Ask AI or Nearby ones). */
export const RATE_BACKDROP_SLOTS = ["02", "14", "26", "32", "35", "22", "40", "145", "118", "106"] as const;
export const rateBackdropPhotos = (): string[] => RATE_BACKDROP_SLOTS.map((s) => slotPhoto(s, "portrait")?.src).filter((x): x is string => !!x);
