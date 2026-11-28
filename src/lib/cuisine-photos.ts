// Real photos supplied for each cuisine (public/cuisines/<key>-<n>-sm|md|lg.webp). Add more with scripts/add-cuisine-photos.py.
// They are used wherever a dish or cuisine of that kind needs a picture, rotating so neighbouring items do not look the same.
import data from "./cuisine-photos.json";
import type { FoodPref } from "./types";

type Diet = "veg" | "egg" | "meat" | "any";
interface Entry { key: string; match: string; label?: string; unknownDiet?: Diet; alt: string; photos: { n: number; diet: Diet; tags?: string; strict?: boolean }[] }
// `match` decides which DISH names get these photos (kept narrow so an idli never shows a dosa); `label` is wider and decides which Nearby cuisine labels do.
const CUISINES = (data.cuisines as Entry[]).map((c) => ({ ...c, re: new RegExp(c.match, "i"), labelRe: new RegExp(c.label ?? c.match, "i") }));

export type PhotoSize = "sm" | "md" | "lg";
export interface CuisinePhoto { src: string; alt: string; diet: Diet; n: number; key: string }

const url = (key: string, n: number, size: PhotoSize) => `/cuisines/${key}-${n}-${size}.webp`;
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; return (h >>> 0); };

/** Which cuisine a dish or label belongs to (e.g. "Hyderabadi Chicken Biryani" -> "biryani"), or null. */
export function cuisineKey(text: string, mode: "dish" | "label" = "dish"): string | null { return CUISINES.find((c) => (mode === "dish" ? c.re : c.labelRe).test(text))?.key ?? null; }

/** What the dish name itself says about diet, when the database has no preference recorded. */
function dietFromName(name: string): Diet {
  if (/\b(egg|anda|omelette)\b/i.test(name)) return "egg";
  if (/paneer|\bveg\b|veggie|vegetable|margherita|margarita|farmhouse|aloo|mushroom|soya|corn|cheese\b(?!.*(chicken|pepperoni|sausage))/i.test(name) && !/chicken|mutton|pepperoni|sausage|salami|keema|mince|\bnon.?veg/i.test(name)) return "veg";
  if (/chicken|mutton|lamb|fish|prawn|keema|mince|beef|pork|ham\b|bacon|salami|pepperoni|sausage|seekh|kebab|murgh|gosht|\bnon.?veg/i.test(name)) return "meat";
  return "any";
}

/**
 * Photos of a cuisine in size `size`, only those that suit the diet. With a dish `name`, photos tagged for that kind of dish win
 * (a uttapam gets the uttapam photo) and "strict" photos (e.g. a full meal) are used only when their tag matches.
 */
export function cuisinePhotos(key: string, size: PhotoSize = "md", pref: FoodPref | Diet = "unspecified", name = ""): CuisinePhoto[] {
  const c = CUISINES.find((x) => x.key === key);
  if (!c) return [];
  let want: Diet = pref === "veg" ? "veg" : pref === "egg" ? "egg" : pref === "non_veg" || pref === "meat" ? "meat" : dietFromName(name);
  // For dishes whose diet cannot be told (most campus burgers are veg), play safe: never show a meat photo unless the dish is known to be non-veg.
  if (want === "any" && name && c.unknownDiet) want = c.unknownDiet;
  let photos = c.photos;
  if (name) {
    const tagged = photos.filter((p) => p.tags && new RegExp(p.tags, "i").test(name));
    photos = tagged.length ? tagged : photos.filter((p) => !p.strict);
  }
  const all = photos.map((p) => ({ src: url(c.key, p.n, size), alt: `${c.alt} (illustrative photo)`, diet: p.diet, n: p.n, key: c.key }));
  if (want === "any") return all;
  return all.filter((p) => p.diet === want || p.diet === "any"); // no suitable photo: empty, so the caller falls back to a stock photo of the right diet
}

/** One photo for a dish: stable for the same name, different across different names. null when no photo of that cuisine exists. */
export function pickCuisinePhoto(name: string, pref: FoodPref = "unspecified", size: PhotoSize = "md"): CuisinePhoto | null {
  const key = cuisineKey(name);
  if (!key) return null;
  const list = cuisinePhotos(key, size, pref, name);
  return list.length ? list[hash(name) % list.length] : null;
}

/** Rotate through a cuisine's photos by position (restaurant rows): neighbours always differ. */
export function rotateCuisinePhoto(label: string, index: number, size: PhotoSize = "sm"): CuisinePhoto | null {
  const key = cuisineKey(label, "label");
  if (!key) return null;
  const list = cuisinePhotos(key, size);
  return list.length ? list[index % list.length] : null;
}
