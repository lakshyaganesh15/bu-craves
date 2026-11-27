import { config } from "@/lib/config";
import { getExploreItems } from "@/lib/queries";
import { ExploreClient } from "@/components/ExploreClient";
import type { ExploreRow } from "@/lib/explore";
import { isPlaceType } from "@/lib/types";

export const metadata = { title: "Explore & compare" };

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const { q, type } = await searchParams;
  const items = await getExploreItems();
  const rows: ExploreRow[] = items.map((d) => ({
    dishId: d.id, dishName: d.name, category: d.category, price: d.price_inr, priceNote: d.price_note ?? null, foodPref: d.food_pref, verified: d.verified,
    placeSlug: d.place.slug, placeName: d.place.name, placeType: d.place.type,
    reviewCount: d.stats.review_count, avgQuality: d.stats.avg_quality, avgDelivery: d.stats.avg_delivery,
    deliveryCount: d.stats.delivery_count ?? 0, neverAgainCount: d.stats.never_again_count ?? 0,
  }));
  return (
    <div className="space-y-6">
      <div>
        <p className="kicker">Compare</p>
        <h1 className="font-display mt-1 text-4xl font-bold leading-tight sm:text-5xl">Same dish, every place.</h1>
        <p className="mt-2 max-w-xl text-ink/60">Food quality and delivery are rated separately, so you know what&apos;s worth the wait.</p>
      </div>
      <ExploreClient rows={rows} initialQuery={(q ?? "").slice(0, 80)} initialType={isPlaceType(type) ? type : null} min={config.minReviewsForRating} />
    </div>
  );
}
