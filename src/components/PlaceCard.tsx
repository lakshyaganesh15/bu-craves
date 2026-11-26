import Link from "next/link";
import { PLACE_TYPE_LABEL, type Place, type Stats } from "@/lib/types";
import { LovedBadge } from "./RatingLine";
import { PlaceArt } from "./art/PlaceArt";
import { ScoreRing } from "./ScoreRing";
import { IconArrow } from "./art/icons";
import { lovedByStudents } from "@/lib/rating";

export function PlaceCard({ place, min, index = 0 }: { place: Place & { stats: Stats }; min: number; index?: number }) {
  const s = place.stats;
  return (
    <Link href={`/places/${place.slug}`} style={{ ["--i" as string]: Math.min(index, 8) }} className="reveal card card-hover group flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:flex-nowrap">
      <PlaceArt name={place.name} type={place.type} className="h-20 w-20 rounded-2xl" />
      <div className="min-w-0 flex-1 basis-[55%] sm:basis-auto">
        <h3 className="truncate font-display text-xl font-bold leading-tight">{place.name}</h3>
        <p className="text-xs text-ink/50">{PLACE_TYPE_LABEL[place.type]}</p>
        {lovedByStudents(s, min) && <div className="mt-1.5"><LovedBadge /></div>}
      </div>
      <div className="flex w-full items-center justify-around gap-1 rounded-2xl bg-cream/80 p-2 ring-1 ring-line/70 sm:w-auto sm:justify-start sm:bg-transparent sm:p-0 sm:ring-0">
        <ScoreRing value={s.avg_quality} count={s.review_count} min={min} size={52} label="Food" />
        {place.type === "restaurant" && <ScoreRing value={s.avg_delivery} count={s.delivery_count ?? 0} min={min} size={52} label="Delivery" />}
      </div>
      <IconArrow size={18} className="hidden text-ink/30 transition group-hover:translate-x-1 group-hover:text-brand sm:block" />
    </Link>
  );
}
