import { DishArt } from "./art/DishArt";
import { imageFor } from "@/lib/photos";
import type { FoodPref } from "@/lib/types";

/** Square dish thumbnail: a real photo when one matches (respecting veg/non-veg), otherwise the pixel illustration. */
export function DishThumb({ category, name, pref = "unspecified", className = "", rounded = "rounded-lg" }: { category: string; name: string; pref?: FoodPref; className?: string; rounded?: string }) {
  const img = imageFor(category, name, "portrait", pref);
  if (img.kind !== "photo") return <DishArt category={category} name={name} className={className} rounded={rounded} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={img.src} alt={img.label} width={160} height={200} loading="lazy" decoding="async" className={`shrink-0 object-cover ${rounded} ${className}`} />
  );
}
