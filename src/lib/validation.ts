import { isFoodPref, isPlaceType, type FoodPref, type PlaceType } from "./types";
import { cleanTags } from "./tags";
import { isMeal, type Meal } from "./menu";

export const COMMENT_MAX = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

/** Returns the normalised email if it belongs to the allowed domain, otherwise null. */
export function normaliseCampusEmail(raw: unknown, domain: string): string | null {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (email.length > 254) return null;
  const parts = email.split("@");
  if (parts.length !== 2) return null;
  const [local, host] = parts;
  if (!local || !/^[a-z0-9._%+\-]+$/.test(local)) return null;
  return host === domain.toLowerCase() ? email : null;
}

export function validateFullName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const n = raw.trim().replace(/\s+/g, " ");
  return n.length >= 2 && n.length <= 80 ? n : null;
}

export function validatePassword(raw: unknown): string | null {
  return typeof raw === "string" && raw.length >= 8 && raw.length <= 72 ? raw : null;
}

export interface ReviewInput {
  placeId: string;
  dishId: string;
  quality: number;
  delivery: number | null;
  comment: string | null;
  neverAgain: boolean;
  tags: string[];
  meal: Meal | null;
}

const rating = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
};

/** Validates a review payload against the place type. Returns an error string or the clean input. */
export function validateReview(
  raw: Record<string, unknown>,
  placeType: PlaceType,
): { error: string } | { value: ReviewInput } {
  if (!isUuid(raw.placeId) || !isUuid(raw.dishId)) return { error: "Please choose a place and a dish." };
  const quality = rating(raw.quality);
  if (quality == null) return { error: "Please rate the food quality (1–5 stars)." };
  let delivery: number | null = null;
  if (placeType === "restaurant") {
    delivery = rating(raw.delivery);
    if (delivery == null) return { error: "Please rate the delivery (1–5 stars)." };
  }
  let comment: string | null = null;
  if (raw.comment != null && raw.comment !== "") {
    if (typeof raw.comment !== "string") return { error: "Invalid comment." };
    const c = raw.comment.trim();
    if (c.length > COMMENT_MAX) return { error: `Comment must be ${COMMENT_MAX} characters or fewer.` };
    comment = c || null;
  }
  const neverAgain = placeType !== "restaurant" && raw.neverAgain === true;
  const tags = cleanTags(raw.tags, placeType);
  if (!tags) return { error: "Please choose up to 5 valid tags." };
  let meal: Meal | null = null;
  if (placeType !== "restaurant" && raw.meal != null && raw.meal !== "") {
    if (!isMeal(raw.meal)) return { error: "Please choose a valid meal." };
    meal = raw.meal;
  }
  return { value: { placeId: raw.placeId, dishId: raw.dishId, quality, delivery, comment, neverAgain, tags, meal } };
}

export function validatePlaceInput(raw: Record<string, unknown>) {
  const name = typeof raw.name === "string" ? raw.name.trim().replace(/\s+/g, " ") : "";
  if (name.length < 2 || name.length > 80) return { error: "Place name must be 2–80 characters." } as const;
  if (!isPlaceType(raw.type)) return { error: "Choose a place type." } as const;
  const description = typeof raw.description === "string" ? raw.description.trim() : "";
  if (description.length > 300) return { error: "Description must be 300 characters or fewer." } as const;
  return { value: { name, type: raw.type as PlaceType, description, active: raw.active === true || raw.active === "on" } } as const;
}

export function validateDishInput(raw: Record<string, unknown>) {
  if (!isUuid(raw.placeId)) return { error: "Choose a place." } as const;
  const name = typeof raw.name === "string" ? raw.name.trim().replace(/\s+/g, " ") : "";
  if (name.length < 2 || name.length > 80) return { error: "Dish name must be 2–80 characters." } as const;
  const category = typeof raw.category === "string" ? raw.category.trim().replace(/\s+/g, " ") : "";
  if (category.length < 2 || category.length > 40) return { error: "Category must be 2–40 characters." } as const;
  if (!isFoodPref(raw.foodPref)) return { error: "Choose veg / non-veg / egg / not specified." } as const;
  let price: number | null = null;
  if (raw.price != null && String(raw.price).trim() !== "") {
    const p = Number(raw.price);
    if (!Number.isFinite(p) || p < 0 || p > 100000) return { error: "Price must be a number between 0 and 100000." } as const;
    price = Math.round(p * 100) / 100;
  }
  const priceNote = typeof raw.priceNote === "string" ? raw.priceNote.trim() : "";
  if (priceNote.length > 80) return { error: "Price note must be 80 characters or fewer." } as const;
  return {
    value: {
      placeId: raw.placeId, name, category, price, priceNote: priceNote || null, foodPref: raw.foodPref as FoodPref,
      verified: raw.verified === true || raw.verified === "on",
      active: raw.active === true || raw.active === "on",
    },
  } as const;
}

export const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "place";
