import Link from "next/link";
import { config } from "@/lib/config";
import { getPlaces, getTopRatedThisWeek } from "@/lib/queries";
import { HeroCarousel } from "@/components/HeroCarousel";
import { RatingLine, LovedBadge } from "@/components/RatingLine";
import { lovedByStudents } from "@/lib/rating";
import { PLACE_TYPE_LABEL, type PlaceType } from "@/lib/types";

const CATEGORIES: { type: PlaceType; title: string; blurb: string; icon: string }[] = [
  { type: "mess", title: "Campus Mess", blurb: "Daily meals", icon: "M4 3v8a3 3 0 0 0 2 2.8V21h2v-7.2A3 3 0 0 0 10 11V3H8v6H7V3H5v6H4V3H4zm11 0c-2 1.5-3 4-3 7 0 2 1 3 2 3v8h2V3z" },
  { type: "food_point", title: "Campus Food Points", blurb: "Quick bites", icon: "M5 4h14l-1 3H6L5 4zm1 5h12v2l-1 9H7l-1-9V9z" },
  { type: "restaurant", title: "Outside Restaurants", blurb: "Delivered to the gate", icon: "M3 7h11v8H3V7zm11 2h4l3 3v3h-7V9zM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" },
];

export default async function Home() {
  const min = config.minReviewsForRating;
  const [places, top] = await Promise.all([getPlaces(), getTopRatedThisWeek(min, 6)]);
  const totalReviews = places.reduce((n, p) => n + p.stats.review_count, 0);
  const countBy = (t: PlaceType) => places.filter((p) => p.type === t).length;

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#e9c795] shadow-soft">
        <div className="relative h-60 sm:h-72">
          <HeroCarousel />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/10" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/85">Bennett University</p>
            <h1 className="mt-1 font-display text-[1.65rem] font-bold leading-tight text-white sm:text-4xl">
              Eat Better. Order Smarter.<br />Make Your Voice Count.
            </h1>
          </div>
        </div>
      </section>

      {/* Search */}
      <form action="/explore" role="search" className="-mt-2">
        <label htmlFor="q" className="sr-only">What are you craving today?</label>
        <div className="card flex items-center gap-2 p-2 pl-5">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#E85D32" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" className="hidden sm:block"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input id="q" name="q" type="search" autoComplete="off" placeholder="What are you craving today?"
            className="h-12 min-w-0 flex-1 bg-transparent pl-2 text-base outline-none placeholder:text-ink/45 sm:pl-0" />
          <button className="btn btn-primary !min-h-12 !px-4 sm:!px-6" aria-label="Search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true" className="sm:hidden"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg><span className="hidden sm:inline">Search</span></button>
        </div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {["Biryani", "Thali", "Dosa", "Rolls", "Noodles"].map((s) => (
            <Link key={s} href={`/explore?q=${encodeURIComponent(s)}`} className="chip">{s}</Link>
          ))}
        </div>
      </form>

      {/* Categories */}
      <section aria-labelledby="cats">
        <h2 id="cats" className="sr-only">Browse by category</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {CATEGORIES.map((c) => (
            <Link key={c.type} href={`/places?type=${c.type}`} className="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lift sm:flex-col sm:items-start sm:gap-3">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={c.icon} /></svg>
              </span>
              <span>
                <span className="block font-display text-lg font-bold leading-tight">{c.title}</span>
                <span className="text-sm text-ink/55">{c.blurb} · {countBy(c.type)} places</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Students' Voice */}
      <section className="overflow-hidden rounded-3xl bg-ink p-5 text-white sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-star">Students&apos; Voice</p>
        <p className="mt-2 font-display text-xl leading-snug sm:text-2xl">
          Honest ratings by Bennett students, for Bennett students — and a weekly report for the people who run the food.
        </p>
        <p className="mt-3 text-sm text-white/70">
          {totalReviews > 0
            ? `${totalReviews} student review${totalReviews === 1 ? "" : "s"} shared so far across ${places.length} places.`
            : "No reviews yet — be the first to make your voice count."}
        </p>
      </section>

      {/* Top rated */}
      <section aria-labelledby="top">
        <div className="mb-3 flex items-end justify-between">
          <h2 id="top" className="font-display text-2xl font-bold">Top Rated This Week</h2>
          <Link href="/explore" className="text-sm font-semibold text-brand">See all</Link>
        </div>
        {top.length === 0 ? (
          <div className="card p-6 text-center">
            <p className="font-semibold">Nothing to rank yet</p>
            <p className="mt-1 text-sm text-ink/60">
              A dish appears here once it has at least {min} student reviews this week. Rate what you ate today!
            </p>
            <Link href="/rate" className="btn btn-primary mt-4">Rate a dish</Link>
          </div>
        ) : (
          <ol className="space-y-3">
            {top.map((t, idx) => (
              <li key={t.dish.id}>
                <Link href={`/places/${t.place.slug}`} className="card flex items-center gap-4 p-4 transition hover:shadow-lift">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft font-display text-lg font-bold text-brand">{idx + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{t.dish.name}</span>
                    <span className="block truncate text-xs text-ink/55">{t.place.name} · {PLACE_TYPE_LABEL[t.place.type]}</span>
                    <span className="mt-1 block"><RatingLine avg={t.stats.avg_quality} count={t.stats.review_count} min={min} size={14} /></span>
                  </span>
                  {lovedByStudents(t.stats, min) && <span className="hidden sm:block"><LovedBadge /></span>}
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
