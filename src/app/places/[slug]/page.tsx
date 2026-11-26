import Link from "next/link";
import { notFound } from "next/navigation";
import { config } from "@/lib/config";
import { getCurrentUser } from "@/lib/session";
import { getDishesForPlace, getPlaceBySlug, getRecentReviews } from "@/lib/queries";
import { lovedByStudents, fmtPrice, ratingState } from "@/lib/rating";
import { PLACE_TYPE_LABEL } from "@/lib/types";
import { timeAgo } from "@/lib/dates";
import { LovedBadge, NeverAgainBadge, RatingLine, FoodPrefMark } from "@/components/RatingLine";
import { Stars } from "@/components/Stars";
import { ReportReviewButton } from "@/components/ReportReviewButton";
import { AiReportPanel } from "@/components/AiReportPanel";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPlaceBySlug(slug);
  return { title: p?.name ?? "Place" };
}

export default async function PlacePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const place = await getPlaceBySlug(slug);
  if (!place || !place.active) notFound();

  const min = config.minReviewsForRating;
  const [dishes, reviews, me] = await Promise.all([getDishesForPlace(place.id), getRecentReviews(place.id, 10), getCurrentUser()]);
  const isRestaurant = place.type === "restaurant";
  const dishName = new Map(dishes.map((d) => [d.id, d.name]));

  const ranked = dishes.filter((d) => ratingState(d.stats.review_count, min) === "ok" && d.stats.avg_quality != null);
  const byQ = [...ranked].sort((a, b) => b.stats.avg_quality! - a.stats.avg_quality! || b.stats.review_count - a.stats.review_count);
  const best = byQ[0];
  const lowest = byQ.length > 1 ? byQ[byQ.length - 1] : undefined;
  const neverAgain = isRestaurant ? [] : dishes.filter((d) => (d.stats.never_again_count ?? 0) > 0)
    .sort((a, b) => (b.stats.never_again_count ?? 0) - (a.stats.never_again_count ?? 0)).slice(0, 3);

  return (
    <div className="space-y-6">
      <Link href={`/places?type=${place.type}`} className="text-sm font-medium text-ink/55">← {PLACE_TYPE_LABEL[place.type]}</Link>

      <header className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold leading-tight">{place.name}</h1>
            <p className="text-sm text-ink/55">{PLACE_TYPE_LABEL[place.type]}</p>
            {place.description && <p className="mt-2 max-w-prose text-ink/70">{place.description}</p>}
          </div>
          {lovedByStudents(place.stats, min) && <LovedBadge />}
        </div>
        <div className="mt-4 space-y-2">
          <RatingLine label="Quality" avg={place.stats.avg_quality} count={place.stats.review_count} min={min} size={20} />
          {isRestaurant && <RatingLine label="Delivery" avg={place.stats.avg_delivery} count={place.stats.delivery_count ?? 0} min={min} size={20} />}
          <p className="text-sm text-ink/55">{place.stats.review_count} student review{place.stats.review_count === 1 ? "" : "s"}</p>
        </div>
        <Link href={`/rate?place=${place.slug}`} className="btn btn-primary mt-5 w-full sm:w-auto">Rate {place.name}</Link>
      </header>

      {/* Best / lowest / never again */}
      <section className="grid gap-3 sm:grid-cols-2" aria-label="Dish highlights">
        <div className="card p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-leaf">Best rated dish</h2>
          {best ? <p className="mt-1 font-semibold">{best.name} <span className="font-normal text-ink/55">· {best.stats.avg_quality!.toFixed(1)} ★ ({best.stats.review_count})</span></p>
            : <p className="mt-1 text-sm text-ink/55">Needs at least {min} reviews on a dish.</p>}
        </div>
        <div className="card p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-red-700">Lowest rated dish</h2>
          {lowest ? <p className="mt-1 font-semibold">{lowest.name} <span className="font-normal text-ink/55">· {lowest.stats.avg_quality!.toFixed(1)} ★ ({lowest.stats.review_count})</span></p>
            : <p className="mt-1 text-sm text-ink/55">Needs at least two dishes with {min}+ reviews.</p>}
        </div>
        {!isRestaurant && (
          <div className="card p-4 sm:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-red-700">Most “Never Again” votes</h2>
            {neverAgain.length ? (
              <ul className="mt-2 flex flex-wrap gap-2">{neverAgain.map((d) => (
                <li key={d.id} className="flex items-center gap-2 text-sm font-medium">{d.name}<NeverAgainBadge count={d.stats.never_again_count} /></li>
              ))}</ul>
            ) : <p className="mt-1 text-sm text-ink/55">No “never make this again” votes yet.</p>}
            <p className="mt-2 text-xs text-ink/45">These are student suggestions, not automatic removals.</p>
          </div>
        )}
      </section>

      {/* Dishes */}
      <section aria-labelledby="dishes">
        <h2 id="dishes" className="mb-3 font-display text-2xl font-bold">Dishes</h2>
        {dishes.length === 0 ? <p className="card p-5 text-ink/60">No dishes listed yet.</p> : (
          <ul className="space-y-3">
            {dishes.map((d) => (
              <li key={d.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2"><FoodPrefMark pref={d.food_pref} /><h3 className="font-semibold">{d.name}</h3></div>
                    <p className="text-xs text-ink/50">{d.category}{!d.verified && " · unverified, editable"}</p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold">{fmtPrice(d.price_inr)}</p>
                </div>
                <div className="mt-2 space-y-1.5">
                  <RatingLine label="Quality" avg={d.stats.avg_quality} count={d.stats.review_count} min={min} />
                  {isRestaurant && <RatingLine label="Delivery" avg={d.stats.avg_delivery} count={d.stats.delivery_count ?? 0} min={min} />}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {lovedByStudents(d.stats, min) && <LovedBadge />}
                  {(d.stats.never_again_count ?? 0) > 0 && !isRestaurant && <NeverAgainBadge count={d.stats.never_again_count} />}
                  <Link href={`/rate?place=${place.slug}&dish=${d.id}`} className="ml-auto text-sm font-semibold text-brand">Rate →</Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Recent reviews */}
      <section aria-labelledby="reviews">
        <h2 id="reviews" className="mb-3 font-display text-2xl font-bold">Recent reviews</h2>
        {reviews.length === 0 ? (
          <div className="card p-6 text-center"><p className="text-ink/60">No reviews yet. Be the first!</p>
            <Link href={`/rate?place=${place.slug}`} className="btn btn-primary mt-3">Rate now</Link></div>
        ) : (
          <ul className="space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars value={r.quality_rating} size={15} />
                  <span className="text-sm font-semibold">{dishName.get(r.dish_id) ?? "Dish"}</span>
                  {r.delivery_rating != null && <span className="text-xs text-ink/55">Delivery {r.delivery_rating}/5</span>}
                  {r.never_again && <NeverAgainBadge />}
                  <span className="ml-auto text-xs text-ink/45">{timeAgo(r.created_at)}</span>
                </div>
                {/* React escapes the text: comments are rendered as plain text, never as HTML. */}
                {r.comment && <p className="mt-2 whitespace-pre-line break-words text-ink/80">{r.comment}</p>}
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-xs text-ink/40">{r.is_mine ? "Your review" : "A Bennett student"}</span>
                  {r.is_mine ? <Link href="/profile" className="text-xs font-medium text-brand underline">Edit</Link>
                    : <ReportReviewButton reviewId={r.id} loggedIn={!!me} />}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AiReportPanel placeId={place.id} placeName={place.name} loggedIn={!!me} />
    </div>
  );
}
