import Link from "next/link";
import { config } from "@/lib/config";
import { getCampusPulse, getLatestComments, getPlaces, getTodayMenuCards, getTopRatedThisWeek } from "@/lib/queries";
import { MEAL_LABEL, nextMealIST, weekdayIST } from "@/lib/menu";
import { CATEGORY_TILES, FOOD_TILES } from "@/lib/photos";
import type { PlaceType } from "@/lib/types";
import { artKey } from "@/components/art/DishArt";
import { HeroGrid } from "@/components/home/HeroGrid";
import { SplitReveal } from "@/components/home/SplitReveal";
import { MagneticLink } from "@/components/home/MagneticLink";
import { Marquee } from "@/components/home/Marquee";
import { FlowingMenu, type MenuRow } from "@/components/home/FlowingMenu";
import { TrendingGallery, type TrendingItem } from "@/components/home/TrendingGallery";
import { CountUp } from "@/components/home/CountUp";
import { StudentVoices } from "@/components/home/StudentVoices";
import { ChefFlipping, CoffeeScene, PixelSprite } from "@/components/pixel/PixelSprite";
import { IconArrow } from "@/components/art/icons";

// Pixel tile used for a trending dish, chosen from its category (illustration, not a photo of the actual dish).
const TILE_FOR: Record<string, string> = {
  burger: "burger-gold", momos: "momos-olive", noodles: "noodles-cream", drink: "coffee-brand", snack: "samosa-ink",
  dessert: "egg-gold", sandwich: "burger-ink", roll: "samosa-gold", biryani: "noodles-gold", dosa: "samosa-gold", roti: "chai-sand",
  thali: "noodles-gold", dal: "noodles-cream", rice: "noodles-gold", sabzi: "noodles-cream", soup: "chai-olive", tandoori: "samosa-ink", pasta: "noodles-gold", plate: "noodles-cream",
};

export default async function Home() {
  const min = config.minReviewsForRating;
  const [places, top, latest, menuCards, pulse] = await Promise.all([
    getPlaces(), getTopRatedThisWeek(min, 10), getLatestComments(5), getTodayMenuCards(weekdayIST(), nextMealIST(), 4), getCampusPulse(),
  ]);
  const countBy = (t: PlaceType) => places.filter((p) => p.type === t).length;
  const rows: MenuRow[] = [
    { href: "/places?type=mess", index: "01", title: "Campus Mess", blurb: "Daily menu by meal, rated by the people who eat it", count: countBy("mess"), tiles: CATEGORY_TILES.mess },
    { href: "/places?type=food_point", index: "02", title: "Campus Food Outlets", blurb: "Burgers, momos, dosas, rolls and shakes on campus", count: countBy("food_point"), tiles: CATEGORY_TILES.food_point },
    { href: "/places?type=restaurant", index: "03", title: "Outside Restaurants", blurb: "Delivered to the gate, with food and delivery rated apart", count: countBy("restaurant"), tiles: CATEGORY_TILES.restaurant },
  ];
  const trending: TrendingItem[] = top.map((t) => ({
    id: t.dish.id, href: `/places/${t.place.slug}`, dish: t.dish.name, place: t.place.name, rating: t.stats.avg_quality ?? 0, reviews: t.stats.review_count,
    image: `/photos/tiles/${TILE_FOR[artKey(t.dish.category, t.dish.name)] ?? "noodles-cream"}.webp`, imageLabel: `${t.dish.name} (illustration)`,
  }));
  const stats = [
    { n: pulse.reviews, label: "Student reviews" }, { n: pulse.places, label: "Places listed" },
    { n: pulse.dishes, label: "Dishes on the menu" }, { n: pulse.dishesReviewed, label: "Dishes reviewed" },
  ];

  return (
    <div className="-mt-5 md:-mt-8">
      {/* ───────── Hero ───────── */}
      <section className="full-bleed relative isolate overflow-hidden bg-ink text-cream">
        <HeroGrid tiles={FOOD_TILES} />
        <div className="absolute inset-0 bg-ink/65" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-ink via-ink/70 to-transparent" aria-hidden="true" />
        <div className="relative z-10 mx-auto flex min-h-[calc(100svh-4rem)] max-w-6xl flex-col justify-end px-4 pb-24 pt-28 md:pb-20">
          <p className="font-pixel text-[0.7rem] text-star md:text-xs">Bennett University</p>
          <h1 className="font-display mt-4 text-[clamp(3.25rem,13vw,10.5rem)] font-semibold leading-[0.86] tracking-[-0.05em]">
            <SplitReveal text="Campus food." delay={150} />
            <br />
            <SplitReveal text="Real opinions." className="font-serif font-normal text-flame" startIndex={13} delay={150} />
          </h1>
          <p className="reveal mt-6 max-w-md text-lg text-cream/80 md:text-xl" style={{ ["--i" as string]: 9 }}>Discover what Bennett is craving.</p>
          <div className="reveal mt-8 flex flex-wrap gap-3" style={{ ["--i" as string]: 10 }}>
            <MagneticLink href="/explore" className="btn btn-primary !min-h-14 !px-7 text-base">Explore Food <IconArrow size={18} /></MagneticLink>
            <MagneticLink href="/rate" className="btn btn-light-ghost !min-h-14 !px-7 text-base">Rate Your Meal</MagneticLink>
          </div>
          <div className="absolute bottom-16 right-6 hidden lg:block" aria-hidden="true"><ChefFlipping size={5} /></div>
        </div>
      </section>

      <Marquee />

      {/* ───────── Categories (flowing menu) ───────── */}
      <section className="mx-auto max-w-6xl py-16 md:py-24" aria-labelledby="cats">
        <p className="kicker">Browse by place</p>
        <h2 id="cats" className="h-section mb-8 mt-2 max-w-2xl">Where are you eating today?</h2>
        <FlowingMenu rows={rows} />
      </section>

      {/* ───────── On the menu today ───────── */}
      {menuCards.length > 0 && (
        <section className="mx-auto max-w-6xl pb-16 md:pb-24" aria-labelledby="today">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div><p className="kicker">Right now</p><h2 id="today" className="h-section mt-2">On the menu today</h2></div>
            <Link href="/places?type=mess" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">Full week menus <IconArrow size={15} /></Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {menuCards.map((c) => (
              <div key={c.place.id} className="card p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display truncate text-xl font-semibold tracking-[-0.02em]">{c.place.name}</p>
                    <p className="text-sm text-ink/60">{MEAL_LABEL[c.meal]}</p>
                  </div>
                  <Link href={`/rate?place=${c.place.slug}&meal=${c.meal}`} className="btn btn-primary !min-h-10 !px-4 text-sm">Rate this meal</Link>
                </div>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {c.dishes.map((d) => <li key={d.id} className="rounded-md border border-line px-2.5 py-1 text-sm">{d.name}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ───────── Trending ───────── */}
      <section className="full-bleed overflow-hidden bg-sand py-16 md:py-24" aria-labelledby="trend">
        <div className="mx-auto max-w-6xl px-4">
          <p className="kicker">This week at Bennett</p>
          <h2 id="trend" className="h-section mt-2 max-w-xl">Trending on campus</h2>
        </div>
        {trending.length > 0 ? (
          <TrendingGallery items={trending} />
        ) : (
          <div className="mx-auto mt-8 flex max-w-6xl flex-col items-start gap-6 px-4 sm:flex-row sm:items-center">
            <ChefFlipping size={4} />
            <div>
              <p className="font-display text-2xl font-semibold tracking-[-0.02em]">Nothing is trending yet</p>
              <p className="mt-1 max-w-md text-ink/65">A dish appears here after at least {min} student reviews in a week. Rate what you ate and start the ranking.</p>
              <Link href="/rate" className="btn btn-dark mt-4">Rate a dish</Link>
            </div>
          </div>
        )}
      </section>

      {/* ───────── Campus food pulse ───────── */}
      <section className="full-bleed bg-ink py-16 text-cream md:py-24" aria-labelledby="pulse" data-ambient>
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex items-end justify-between gap-6">
            <div><p className="text-sm font-semibold text-star">Campus food pulse</p><h2 id="pulse" className="h-section mt-2 max-w-xl">Live from the canteen, counted from real reviews</h2></div>
            <div className="hidden md:block"><CoffeeScene size={5} /></div>
          </div>
          <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="border-t border-cream/20 pt-4">
                <dd className="font-display text-[clamp(3rem,9vw,6.5rem)] font-semibold leading-none tracking-[-0.05em]"><CountUp to={s.n} /></dd>
                <dt className="mt-3 text-sm text-cream/65">{s.label}</dt>
              </div>
            ))}
          </dl>
          {pulse.reviews === 0 && <p className="mt-10 max-w-md text-sm text-cream/60">No reviews yet, so the review counts start at zero. The first student rating moves them.</p>}
        </div>
      </section>

      {/* ───────── Student voices ───────── */}
      <section className="mx-auto max-w-6xl py-16 md:py-24" aria-labelledby="voices">
        <p className="kicker">Student voices</p>
        <h2 id="voices" className="h-section mb-8 mt-2 max-w-xl">In their words</h2>
        {latest.length > 0 ? (
          <StudentVoices items={latest} />
        ) : (
          <div className="card flex flex-col items-start gap-5 p-8 sm:flex-row sm:items-center">
            <PixelSprite name="chai" size={6} />
            <div>
              <p className="font-display text-2xl font-semibold tracking-[-0.02em]">No reviews yet</p>
              <p className="mt-1 text-ink/65">Real comments from Bennett students appear here as soon as they are posted.</p>
              <Link href="/rate" className="btn btn-primary mt-4">Write the first one</Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
