import Link from "next/link";
import { config } from "@/lib/config";
import { getLatestComments, getPlaces, getTodayMenuCards, getTopRatedThisWeek } from "@/lib/queries";
import { MEAL_LABEL, currentMealIST, weekdayIST } from "@/lib/menu";
import { PlaceArt } from "@/components/art/PlaceArt";
import { HeroCarousel } from "@/components/HeroCarousel";
import { ScoreRing } from "@/components/ScoreRing";
import { LovedBadge } from "@/components/RatingLine";
import { Stars } from "@/components/Stars";
import { DishArt } from "@/components/art/DishArt";
import { IconArrow, IconCompass, IconCup, IconMess, IconScooter, IconSearch, IconSpark, IconStar } from "@/components/art/icons";
import { lovedByStudents } from "@/lib/rating";
import { timeAgo } from "@/lib/dates";
import { PLACE_TYPE_LABEL, type PlaceType } from "@/lib/types";

const CATEGORIES: { type: PlaceType; title: string; blurb: string; Icon: typeof IconMess; grad: string }[] = [
  { type: "mess", title: "Campus Mess", blurb: "Daily meals", Icon: IconMess, grad: "from-[#F08A4B] to-[#E85D32]" },
  { type: "food_point", title: "Campus Food Points", blurb: "Quick bites", Icon: IconCup, grad: "from-[#2FA06A] to-[#1B7A4B]" },
  { type: "restaurant", title: "Outside Restaurants", blurb: "Delivered to the gate", Icon: IconScooter, grad: "from-[#4A3A2E] to-[#242424]" },
];
const QUICK = ["Biryani", "Thali", "Dosa", "Rolls", "Noodles", "Dal"];

export default async function Home() {
  const min = config.minReviewsForRating;
  const [places, top, latest, menuCards] = await Promise.all([getPlaces(), getTopRatedThisWeek(min, 8), getLatestComments(4), getTodayMenuCards(weekdayIST(), currentMealIST(), 4)]);
  const totalReviews = places.reduce((n, p) => n + p.stats.review_count, 0);
  const countBy = (t: PlaceType) => places.filter((p) => p.type === t).length;

  return (
    <div className="space-y-14">
      {/* ───────── Hero ───────── */}
      <section className="relative isolate overflow-hidden rounded-[2.25rem] border border-white/70 bg-gradient-to-br from-[#FFE6D2] via-[#FFF3E5] to-[#FFDDB8] shadow-float md:rounded-[3rem]">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-10 h-80 w-80 rounded-full bg-star/30 blur-3xl" />
        <div className="grid grid-cols-1 items-center gap-8 p-5 pt-8 sm:p-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] md:gap-4 md:p-12">
          <div className="relative z-10 min-w-0">
            <p className="kicker reveal">Bennett University · food, rated by students</p>
            <h1 className="font-display reveal mt-3 text-[2.55rem] font-extrabold leading-[1] sm:text-6xl md:text-[3.9rem] md:leading-[0.98]" style={{ ["--i" as string]: 1 }}>
              Eat better.<br />Order smarter.<br />
              <span className="italic text-brand underline decoration-star decoration-[5px] underline-offset-[8px] md:decoration-[6px]">Make your voice count.</span>
            </h1>

            <form action="/explore" role="search" className="reveal mt-8" style={{ ["--i" as string]: 3 }}>
              <label htmlFor="q" className="sr-only">What are you craving today?</label>
              <div className="glass flex items-center gap-2 rounded-full p-2 pl-5 shadow-float ring-1 ring-brand/10 focus-within:ring-2 focus-within:ring-brand/40">
                <IconSearch size={22} className="hidden shrink-0 text-brand sm:block" strokeWidth={2.6} />
                <input id="q" name="q" type="search" autoComplete="off" placeholder="What are you craving today?"
                  className="h-12 min-w-0 flex-1 bg-transparent pl-1 text-base font-medium outline-none placeholder:text-ink/45 sm:pl-0 sm:text-lg" />
                <button className="btn btn-primary !min-h-12 !px-4 sm:!px-7" aria-label="Search">
                  <IconSearch size={20} className="sm:hidden" strokeWidth={2.8} /><span className="hidden sm:inline">Search</span>
                </button>
              </div>
              <div className="no-scrollbar -mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
                {QUICK.map((s) => (
                  <Link key={s} href={`/explore?q=${encodeURIComponent(s)}`} className="chip">{s}</Link>
                ))}
              </div>
            </form>
          </div>

          {/* Arch window with the slow crossfade */}
          <div className="relative mx-auto w-full max-w-[22rem] md:max-w-none">
            <div className="reveal relative aspect-[4/4.6] overflow-hidden rounded-t-[999px] rounded-b-[2rem] border-[6px] border-white shadow-float md:aspect-[4/5]" style={{ ["--i" as string]: 2 }}>
              <HeroCarousel />
            </div>
            <div className="glass float-slow absolute -left-2 top-[18%] flex items-center gap-2 rounded-2xl px-3 py-2 shadow-float sm:-left-6">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-star/25 text-[#C98A0A]"><IconStar size={16} /></span>
              <span className="text-xs font-bold leading-tight">Rate in<br />10 seconds</span>
            </div>
            <div className="glass float-slower absolute -right-1 bottom-[16%] flex items-center gap-2 rounded-2xl px-3 py-2 shadow-float sm:-right-5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand/15 text-brand"><IconCompass size={16} /></span>
              <span className="text-xs font-bold leading-tight">Compare dishes<br />across places</span>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Categories ───────── */}
      <section aria-labelledby="cats">
        <div className="mb-5 flex items-end justify-between">
          <div><p className="kicker">Browse</p><h2 id="cats" className="h-section mt-1">Where are you eating?</h2></div>
          <Link href="/places" className="hidden items-center gap-1 text-sm font-bold text-brand sm:inline-flex">All places <IconArrow size={16} /></Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {CATEGORIES.map((c, i) => (
            <Link key={c.type} href={`/places?type=${c.type}`} style={{ ["--i" as string]: i }}
              className={`reveal card-hover group relative isolate flex min-h-[9.5rem] flex-col justify-end overflow-hidden rounded-[1.75rem] bg-gradient-to-br ${c.grad} p-5 text-white shadow-float sm:min-h-[13rem]`}>
              <c.Icon size={120} strokeWidth={1.2} className="absolute -right-4 -top-3 h-32 w-32 rotate-12 text-white/20 transition duration-500 group-hover:rotate-[20deg] group-hover:scale-110 sm:h-40 sm:w-40" />
              <span className="absolute left-5 top-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur"><c.Icon size={26} /></span>
              <span className="font-display text-2xl font-bold leading-tight">{c.title}</span>
              <span className="mt-1 flex items-center justify-between text-sm text-white/80">
                {c.blurb} · {countBy(c.type)} places
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink transition group-hover:translate-x-1"><IconArrow size={18} /></span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ───────── Today's menu ───────── */}
      {menuCards.length > 0 && (
        <section aria-labelledby="today">
          <div className="mb-5"><p className="kicker">Right now</p><h2 id="today" className="h-section mt-1">On the menu today</h2></div>
          <div className="grid gap-4 md:grid-cols-2">
            {menuCards.map((c, i) => (
              <div key={c.place.id} style={{ ["--i" as string]: i }} className="reveal card p-4">
                <div className="flex items-center gap-3">
                  <PlaceArt name={c.place.name} type={c.place.type} className="h-12 w-12 rounded-2xl" />
                  <div className="min-w-0 flex-1"><p className="truncate font-display text-lg font-bold leading-tight">{c.place.name}</p>
                    <p className="text-xs font-bold uppercase tracking-wider text-brand">{MEAL_LABEL[c.meal]}</p></div>
                  <Link href={`/rate?place=${c.place.slug}&meal=${c.meal}`} className="btn btn-primary !min-h-10 !px-4 text-sm">Rate</Link>
                </div>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {c.dishes.map((d) => <li key={d.id} className="flex items-center gap-1.5 rounded-full bg-cream py-1 pl-1 pr-3 text-sm font-semibold ring-1 ring-line"><DishArt category={d.category} name={d.name} className="h-7 w-7" rounded="rounded-full" />{d.name}</li>)}
                </ul>
                <Link href={`/places/${c.place.slug}#menu-h`} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-brand">Full week menu <IconArrow size={15} /></Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ───────── Top rated ───────── */}
      <section aria-labelledby="top">
        <div className="mb-5 flex items-end justify-between">
          <div><p className="kicker">This week</p><h2 id="top" className="h-section mt-1">Top rated by students</h2></div>
          <Link href="/explore" className="inline-flex items-center gap-1 text-sm font-bold text-brand">See all <IconArrow size={16} /></Link>
        </div>
        {top.length === 0 ? (
          <div className="card relative overflow-hidden p-6 sm:p-8">
            <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
              <div className="flex -space-x-4">
                {[["Biryani", "Biryani"], ["Thali", "Thali"], ["South Indian", "Masala Dosa"]].map(([c, n], i) => (
                  <DishArt key={c} category={c} name={n} className={`h-20 w-20 border-4 border-white shadow-lg ${i === 1 ? "z-10 -translate-y-2" : ""}`} rounded="rounded-3xl" />
                ))}
              </div>
              <div className="flex-1">
                <p className="font-display text-xl font-bold">Nothing to rank yet</p>
                <p className="mt-1 text-ink/60">A dish appears here once it has at least {min} student reviews this week. Rate what you ate today and get the ranking started!</p>
              </div>
              <Link href="/rate" className="btn btn-primary">Rate a dish</Link>
            </div>
          </div>
        ) : (
          <div className="snap-row no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-6 pt-1">
            {top.map((t, idx) => (
              <Link key={t.dish.id} href={`/places/${t.place.slug}`} style={{ ["--i" as string]: idx }}
                className="reveal card card-hover relative w-[15.5rem] shrink-0 p-4">
                <span className="absolute left-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-ink font-display text-sm font-bold text-white shadow">{idx + 1}</span>
                <DishArt category={t.dish.category} name={t.dish.name} className="h-32 w-full" rounded="rounded-2xl" />
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{t.dish.name}</p>
                    <p className="truncate text-xs text-ink/55">{t.place.name} · {PLACE_TYPE_LABEL[t.place.type]}</p>
                  </div>
                  <ScoreRing value={t.stats.avg_quality} count={t.stats.review_count} min={min} size={50} />
                </div>
                {lovedByStudents(t.stats, min) && <div className="mt-2"><LovedBadge /></div>}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ───────── Students' Voice ───────── */}
      <section aria-labelledby="voice" className="relative isolate overflow-hidden rounded-[2.25rem] bg-ink p-6 text-white shadow-float sm:p-10">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-star/20 blur-3xl" />
        <svg className="absolute right-6 top-4 h-24 w-24 text-white/[0.06]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 7h4v4c0 3-1.5 5-4 6l-.8-1.5C7.6 14.7 8 13.6 8 12H7V7zm8 0h4v4c0 3-1.5 5-4 6l-.8-1.5c1.4-.8 1.8-1.9 1.8-3.5h-1V7z" /></svg>
        <p className="kicker !text-star">Students&apos; Voice</p>
        <h2 id="voice" className="font-display mt-2 max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">
          Honest ratings by Bennett students — and a weekly report for the people who run the food.
        </h2>
        <p className="mt-3 text-sm text-white/65">
          {totalReviews > 0 ? `${totalReviews} student review${totalReviews === 1 ? "" : "s"} shared across ${places.length} places so far.` : "No reviews yet — be the first to make your voice count."}
        </p>

        {latest.length > 0 ? (
          <div className="snap-row no-scrollbar -mx-2 mt-7 flex gap-4 overflow-x-auto px-2 pb-2">
            {latest.map((r) => (
              <Link key={r.id} href={`/places/${r.place.slug}`} className="glass-dark w-72 shrink-0 rounded-3xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur transition hover:bg-white/[0.12]">
                <Stars value={r.quality} size={15} />
                <p className="mt-3 line-clamp-4 text-[0.95rem] leading-relaxed text-white/90">“{r.comment}”</p>
                <p className="mt-4 text-xs font-semibold text-star">{r.dishName} · {r.place.name}</p>
                <p className="text-[11px] text-white/45">A Bennett student · {timeAgo(r.createdAt)}</p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/rate" className="btn btn-primary">Share your first rating</Link>
            <Link href="/explore" className="btn border border-white/20 text-white hover:bg-white/10">Explore dishes</Link>
          </div>
        )}
      </section>

      {/* ───────── How it works ───────── */}
      <section aria-labelledby="how">
        <div className="mb-5"><p className="kicker">How it works</p><h2 id="how" className="h-section mt-1">Three taps to a better campus menu</h2></div>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[
            { Icon: IconStar, t: "Rate in seconds", d: "Stars, an optional 200-character note, and a “never make this again” vote for mess and food points." },
            { Icon: IconCompass, t: "Compare dishes", d: "See the same dish across every place — food quality and delivery scored separately, with price." },
            { Icon: IconSpark, t: "AI report for managers", d: "One button turns the last 7 days of reviews into problems, fixes and a summary — numbers straight from the database." },
          ].map(({ Icon, t, d }, i) => (
            <li key={t} style={{ ["--i" as string]: i }} className="reveal card relative overflow-hidden p-5">
              <span className="absolute -right-2 -top-4 font-display text-8xl font-extrabold text-brand/[0.07]">{i + 1}</span>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand"><Icon size={24} /></span>
              <h3 className="font-display mt-4 text-xl font-bold">{t}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink/60">{d}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
