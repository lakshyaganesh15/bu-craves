// Real food photos picked by hand for the "craving" decorations (Ask AI and Nearby pages). Slot numbers match src/lib/photo-manifest.json.
import manifest from "./photo-manifest.json";
import { imageFor } from "./photos";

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
  const img = imageFor("", label, shape);
  if (img.kind === "photo") return { src: img.src };
  const slot = /sweet|mithai|dessert/i.test(label) ? "32" : /tandoori|kebab|tikka|starter|grill/i.test(label) ? "118" : null;
  return slot ? slotPhoto(slot, shape) : null;
}
