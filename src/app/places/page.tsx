import Link from "next/link";
import { config } from "@/lib/config";
import { getPlaces } from "@/lib/queries";
import { PlaceCard } from "@/components/PlaceCard";
import { PLACE_TYPE_PLURAL, isPlaceType } from "@/lib/types";

export const metadata = { title: "Places" };

export default async function PlacesPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const min = config.minReviewsForRating;
  const all = await getPlaces();
  const filter = isPlaceType(type) ? type : null;
  const places = filter ? all.filter((p) => p.type === filter) : all;
  return (
    <div className="space-y-5">
      <h1 className="font-display text-3xl font-bold">{filter ? PLACE_TYPE_PLURAL[filter] : "All places"}</h1>
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        <Link href="/places" className="chip" aria-pressed={!filter}>All</Link>
        {(["mess", "food_point", "restaurant"] as const).map((t) => (
          <Link key={t} href={`/places?type=${t}`} className="chip" aria-pressed={filter === t}>{PLACE_TYPE_PLURAL[t]}</Link>
        ))}
      </div>
      {places.length === 0 ? (
        <p className="card p-6 text-center text-ink/60">No places here yet.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {places.map((p) => <PlaceCard key={p.id} place={p} min={min} />)}
        </div>
      )}
    </div>
  );
}
