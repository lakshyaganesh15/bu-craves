export type PlaceType = "mess" | "food_point" | "restaurant";
export type FoodPref = "veg" | "non_veg" | "egg" | "unspecified";
export type Role = "student" | "manager" | "admin";

export interface Place {
  id: string;
  slug: string;
  name: string;
  type: PlaceType;
  description: string;
  active: boolean;
}

export interface Dish {
  id: string;
  place_id: string;
  name: string;
  category: string;
  price_inr: number | null;
  price_note: string | null;
  food_pref: FoodPref;
  verified: boolean;
  active: boolean;
}

export interface Stats {
  review_count: number;
  avg_quality: number | null;
  avg_delivery: number | null;
  delivery_count?: number;
  never_again_count?: number;
}

export interface DishStats extends Stats {
  dish_id: string;
  place_id: string;
}

export interface PublicReview {
  id: string;
  place_id: string;
  dish_id: string;
  quality_rating: number;
  delivery_rating: number | null;
  comment: string | null;
  never_again: boolean;
  review_date: string;
  created_at: string;
  updated_at: string;
  is_mine: boolean;
  meal: string | null;
  tags: string[];
}

export const PLACE_TYPE_LABEL: Record<PlaceType, string> = {
  mess: "Campus Mess",
  food_point: "Campus Food Point",
  restaurant: "Outside Restaurant",
};
export const PLACE_TYPE_PLURAL: Record<PlaceType, string> = {
  mess: "Campus Mess",
  food_point: "Campus Food Points",
  restaurant: "Outside Restaurants",
};
export const FOOD_PREF_LABEL: Record<FoodPref, string> = {
  veg: "Veg",
  non_veg: "Non-veg",
  egg: "Egg",
  unspecified: "Not specified",
};
export const isPlaceType = (v: unknown): v is PlaceType => v === "mess" || v === "food_point" || v === "restaurant";
export const isFoodPref = (v: unknown): v is FoodPref =>
  v === "veg" || v === "non_veg" || v === "egg" || v === "unspecified";
