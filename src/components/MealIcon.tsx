import { PixelSprite, CoffeeScene, type SpriteName } from "./pixel/PixelSprite";
import type { Meal } from "@/lib/menu";

const MAP: Record<Meal, SpriteName> = { breakfast: "egg", lunch: "noodles", snacks: "samosa", dinner: "pizza" };

/** Pixel-art icon per meal. `live` makes it move (breakfast steams a coffee, the others bob). */
export function MealIcon({ meal, size = 3, live = false }: { meal: Meal; size?: number; live?: boolean }) {
  if (meal === "breakfast" && live) return <CoffeeScene size={size} />;
  return <span className={live ? "px-bob inline-block" : "inline-block"} data-ambient={live ? "" : undefined}><PixelSprite name={meal === "breakfast" ? "coffee" : MAP[meal]} size={size} /></span>;
}
