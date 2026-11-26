import Link from "next/link";
import { PLACE_TYPE_LABEL, type Place, type Stats } from "@/lib/types";
import { RatingLine, LovedBadge } from "./RatingLine";
import { lovedByStudents } from "@/lib/rating";

export function PlaceCard({ place, min }: { place: Place & { stats: Stats }; min: number }) {
  const s = place.stats;
  return (
    <Link href={`/places/${place.slug}`} className="card block p-4 transition hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold leading-tight">{place.name}</h3>
          <p className="text-xs text-ink/55">{PLACE_TYPE_LABEL[place.type]}</p>
        </div>
        {lovedByStudents(s, min) && <LovedBadge />}
      </div>
      <div className="mt-3 space-y-1.5">
        <RatingLine label="Quality" avg={s.avg_quality} count={s.review_count} min={min} />
        {place.type === "restaurant" && (
          <RatingLine label="Delivery" avg={s.avg_delivery} count={s.delivery_count ?? 0} min={min} />
        )}
      </div>
    </Link>
  );
}
