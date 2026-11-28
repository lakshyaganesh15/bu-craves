// Real photos supplied for each cuisine (public/cuisines/<key>-<n>-sm|md|lg.webp). Add more with scripts/add-cuisine-photos.py.
// They are used wherever a dish or cuisine of that kind needs a picture, rotating so neighbouring items do not look the same.
import data from "./cuisine-photos.json";
import type { FoodPref } from "./types";

type Diet = "veg" | "egg" | "meat" | "any";
interface Entry { key: string; match: string; alt: string; photos: { n: number; diet: Diet }[] }
const CUISINES = (data.cuisines as Entry[]).map((c) => ({ ...c, re: new RegExp(c.match, "i") }));

export type PhotoSize = "sm" | "md" | "lg";
export interface CuisinePhoto { src: string; alt: string; diet: Diet; n: number; key: string }

const url = (key: string, n: number, size: PhotoSize) => `/cuisines/${key}-${n}-${size}.webp`;
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; return (h >>> 0); };

/** Which cuisine a dish or label belongs to (e.g. "Hyderabadi Chicken Biryani" -> "biryani"), or null. */
export function cuisineKey(text: string): string | null { return CUISINES.find((c) => c.re.test(text))?.key ?? null; }

/** What the dish name itself says about diet, when the database has no preference recorded. */
function dietFromName(name: string): Diet {
  if (/\b(egg|anda|omelette)\b/i.test(name)) return "egg";
  if (/chicken|mutton|lamb|fish|prawn|keema|beef|seekh|tikka(?!.*paneer)|kebab|murgh|gosht/i.test(name) && !/paneer|veg\b/i.test(name)) return "meat";
  if (/\b(veg|paneer|aloo|mushroom|soya|vegetable)\b/i.test(name)) return "veg";
  return "any";
}

/** All photos of a cuisine in size `size`, optionally only those that suit a diet. */
export function cuisinePhotos(key: string, size: PhotoSize = "md", pref: FoodPref | Diet = "unspecified", name = ""): CuisinePhoto[] {
  const c = CUISINES.find((x) => x.key === key);
  if (!c) return [];
  const want: Diet = pref === "veg" ? "veg" : pref === "egg" ? "egg" : pref === "non_veg" || pref === "meat" ? "meat" : dietFromName(name);
  const all = c.photos.map((p) => ({ src: url(c.key, p.n, size), alt: `${c.alt} (illustrative photo)`, diet: p.diet, n: p.n, key: c.key }));
  if (want === "any") return all;
  const fit = all.filter((p) => p.diet === want || p.diet === "any");
  return fit.length ? fit : all;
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
  const key = cuisineKey(label);
  if (!key) return null;
  const list = cuisinePhotos(key, size);
  return list.length ? list[index % list.length] : null;
}
