import Link from "next/link";
import { notFound } from "next/navigation";
import { config } from "@/lib/config";
import { getCurrentUser } from "@/lib/session";
import { getDishesForPlace, getMenuState, getPlaceBySlug, getRecentReviews, getTagStats, getWeeklyMenu } from "@/lib/queries";
import { TodayMessMenu, type TodayDish } from "@/components/TodayMessMenu";
import { KitchenView } from "@/components/KitchenView";
import { ZomatoButton } from "@/components/ZomatoButton";
import { CallButton } from "@/components/CallButton";
import { createClient } from "@/lib/supabase/server";
import { feedFor } from "@/lib/kitchen";
import { minutesIST, servingNowIST, weekdayIST } from "@/lib/menu";
import { ShareButton } from "@/components/ShareButton";
import { CrowdMeter } from "@/components/CrowdMeter";
import { activeStatus, type OfficialStatus } from "@/lib/status";
import { MealPlanner, type Plan } from "@/components/MealPlanner";
import { YouSaidWeDid, type OutletUpdate } from "@/components/YouSaidWeDid";
import { isNegativeTag, tagLabel } from "@/lib/tags";
import { MenuByDay } from "@/components/MenuByDay";
import { PlaceDishes } from "@/components/PlaceDishes";
import { lovedByStudents, fmtPrice, ratingState } from "@/lib/rating";
import { PLACE_TYPE_LABEL } from "@/lib/types";
import { timeAgo, todayIST } from "@/lib/dates";
import { LovedBadge, NeverAgainBadge, FoodPrefMark } from "@/components/RatingLine";
import { Stars } from "@/components/Stars";
import { ScoreRing } from "@/components/ScoreRing";
import { DishArt } from "@/components/art/DishArt";
import { PlaceArt, placeGradient } from "@/components/art/PlaceArt";
import { IconArrow, IconSpark, IconUser } from "@/components/art/icons";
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
  const [dishes, reviews, me, menu, tagStats] = await Promise.all([
    getDishesForPlace(place.id), getRecentReviews(place.id, 10), getCurrentUser(),
    place.type === "restaurant" ? Promise.resolve([]) : getWeeklyMenu(place.id), getTagStats(place.id),
  ]);
  const isRestaurant = place.type === "restaurant";
  // The restaurant's Zomato page (a separate query so the page still works before the database update has run).
  let zomatoUrl: string | null = null, phone: string | null = null;
  if (isRestaurant) {
    const { data: ext } = await (await createClient()).from("places").select("external_url, contact_phone").eq("id", place.id).maybeSingle();
    zomatoUrl = (ext?.external_url as string | null) ?? null;
    phone = (ext?.contact_phone as string | null) ?? null;
  }
  const dishById = new Map(dishes.map((d) => [d.id, d]));
  // A mess with a menu per date (Gobble Mess): show only today's food, split by meal; everything else is hidden.
  const { datedPlaceIds, today: todayMenu } = await getMenuState();
  const dated = datedPlaceIds.has(place.id);
  const todayDishes: TodayDish[] = todayMenu.filter((t) => t.placeId === place.id).flatMap((t) => {
    const d = dishById.get(t.dishId);
    return d ? [{ id: d.id, name: d.name, category: d.category, foodPref: d.food_pref, meal: t.meal, avg: d.stats.avg_quality, count: d.stats.review_count }] : [];
  });
  const dateLabel = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
  const [ga, gb] = placeGradient(place.name, place.type);

  // Campus features. Each query fails soft (empty) so the page still works before supabase/campus_features.sql has been run.
  const sb = await createClient();
  const todayIso = todayIST(), tomorrowIso = todayIST(new Date(Date.now() + 86400000));
  const [crowdRes, updatesRes, statusRes, rsvpRes] = await Promise.all([
    isRestaurant ? Promise.resolve(null) : sb.rpc("crowd_now", { p_place: place.id }),
    sb.from("outlet_updates").select("id, issue, action, created_at").eq("place_id", place.id).order("created_at", { ascending: false }).limit(6),
    sb.from("outlet_status").select("level, wait_minutes, paused_until, note, updated_at").eq("place_id", place.id).maybeSingle(),
    me && place.type === "mess" ? sb.from("meal_rsvps").select("meal_date, meal, plan").eq("place_id", place.id).eq("user_id", me.id) : Promise.resolve(null),
  ]);
  const crowd = crowdRes && !crowdRes.error && crowdRes.data ? (crowdRes.data as { level: number | null; reports: number }) : null;
  const updates: OutletUpdate[] = updatesRes.error ? [] : ((updatesRes.data ?? []) as OutletUpdate[]);
  const repRes = reviews.length ? await sb.from("review_replies").select("review_id, body").in("review_id", reviews.map((r) => r.id)) : null;
  const replyOf = new Map<string, string>(repRes && !repRes.error ? (repRes.data ?? []).map((r) => [r.review_id as string, r.body as string]) : []);
  const sr = statusRes && !statusRes.error ? statusRes.data : null;
  const official = activeStatus(sr ? { level: sr.level as number | null, waitMinutes: sr.wait_minutes as number | null, pausedUntil: sr.paused_until as string | null, note: sr.note as string | null, updatedAt: sr.updated_at as string } : null);
  const initialPlans: Record<string, Plan> = {};
  for (const r of (rsvpRes && !rsvpRes.error ? rsvpRes.data ?? [] : []) as { meal_date: string; meal: string; plan: Plan }[]) initialPlans[`${r.meal_date}|${r.meal}`] = r.plan;

  // Tag summaries (anonymous, from the database): top issues / praise for the place, top tags per dish.
  const placeTags = new Map<string, number>();
  const dishTags = new Map<string, { tag: string; uses: number }[]>();
  for (const t of tagStats) {
    placeTags.set(t.tag, (placeTags.get(t.tag) ?? 0) + t.uses);
    dishTags.set(t.dishId, [...(dishTags.get(t.dishId) ?? []), { tag: t.tag, uses: t.uses }]);
  }
  const ranked2 = [...placeTags.entries()].sort((a, b) => b[1] - a[1]);
  const topIssues = ranked2.filter(([t]) => isNegativeTag(t)).slice(0, 6);
  const topPraise = ranked2.filter(([t]) => !isNegativeTag(t)).slice(0, 4);

  const ranked = dishes.filter((d) => ratingState(d.stats.review_count, min) === "ok" && d.stats.avg_quality != null);
  const byQ = [...ranked].sort((a, b) => b.stats.avg_quality! - a.stats.avg_quality! || b.stats.review_count - a.stats.review_count);
  const best = byQ[0];
  const lowest = byQ.length > 1 ? byQ[byQ.length - 1] : undefined;
  const neverAgain = isRestaurant ? [] : dishes.filter((d) => (d.stats.never_again_count ?? 0) > 0)
    .sort((a, b) => (b.stats.never_again_count ?? 0) - (a.stats.never_again_count ?? 0)).slice(0, 3);

  return (
    <div className="space-y-8">
      <Link href={`/places?type=${place.type}`} className="inline-flex items-center gap-1 text-sm font-bold text-ink/55 hover:text-brand">
        <IconArrow size={16} className="rotate-180" /> {PLACE_TYPE_LABEL[place.type]}
      </Link>

      {/* Header */}
      <header className="card reveal overflow-hidden">
        <div className="relative h-32 overflow-hidden sm:h-44" style={{ background: `linear-gradient(120deg, ${ga}, ${gb})` }}>
          <span className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/15" />
          <span className="absolute -bottom-20 left-1/4 h-52 w-52 rounded-full bg-black/10" />
          <span className="glass absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-bold">{PLACE_TYPE_LABEL[place.type]}</span>
          {lovedByStudents(place.stats, min) && <span className="absolute right-4 top-4"><LovedBadge /></span>}
        </div>
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4 sm:-mt-12">
            <PlaceArt name={place.name} type={place.type} className="h-20 w-20 rounded-xl border-4 border-white sm:h-24 sm:w-24" />
            <div className="flex items-start gap-5 rounded-xl bg-white p-3 ring-1 ring-line">
              <ScoreRing value={place.stats.avg_quality} count={place.stats.review_count} min={min} size={68} label="Food" />
              {isRestaurant && <ScoreRing value={place.stats.avg_delivery} count={place.stats.delivery_count ?? 0} min={min} size={68} label="Delivery" />}
            </div>
          </div>
          <h1 className="font-display mt-4 text-4xl font-bold leading-tight sm:text-5xl">{place.name}</h1>
          {place.description && <p className="mt-1 max-w-prose text-ink/60">{place.description}</p>}
          <p className="mt-2 text-sm font-semibold text-ink/50">{place.stats.review_count} student review{place.stats.review_count === 1 ? "" : "s"}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={`/rate?place=${place.slug}`} className="btn btn-primary">Rate {place.name}</Link>
            <ShareButton className="!min-h-12 !px-5 !text-base" text={`Check out ${place.name} on BU Craves${best ? `, best rated: ${best.name}` : ""}`} path={`/places/${place.slug}`} label="Share" />
            <a href="#ai-report" className="btn btn-ghost"><IconSpark size={16} className="text-brand" /> AI report</a>
            {zomatoUrl && <ZomatoButton url={zomatoUrl} name={place.name} />}
            {!zomatoUrl && phone && <CallButton phone={phone} name={place.name} />}
          </div>
        </div>
      </header>

      {!isRestaurant && (crowd || place.type === "mess") && (
        <div className={`grid gap-4 ${crowd && place.type === "mess" ? "md:grid-cols-2" : ""}`}>
          {crowd && <CrowdMeter placeId={place.id} slug={place.slug} level={crowd.level} reports={Number(crowd.reports)} loggedIn={!!me} official={official} />}
          {place.type === "mess" && <MealPlanner placeId={place.id} slug={place.slug} today={todayIso} tomorrow={tomorrowIso} nowMinutes={minutesIST()} initial={initialPlans} loggedIn={!!me} />}
        </div>
      )}

      {/* Highlights */}
      <section className="grid gap-4 sm:grid-cols-2" aria-label="Dish highlights">
        {[
          { t: "Best rated dish", c: "text-leaf", d: best, empty: `Needs at least ${min} reviews on a dish.` },
          { t: "Lowest rated dish", c: "text-red-700", d: lowest, empty: `Needs two dishes with ${min}+ reviews.` },
        ].map(({ t, c, d, empty }, i) => (
          <div key={t} className="reveal card flex items-center gap-4 p-4" style={{ ["--i" as string]: i }}>
            {d ? <DishArt category={d.category} name={d.name} className="h-16 w-16" /> : <span className="h-16 w-16 rounded-lg border-2 border-dashed border-line" />}
            <div className="min-w-0">
              <h2 className={`text-[11px] font-extrabold uppercase tracking-[0.16em] ${c}`}>{t}</h2>
              {d ? (
                <><p className="truncate text-lg font-bold">{d.name}</p><p className="text-sm text-ink/55">{d.stats.avg_quality!.toFixed(1)} ★ · {d.stats.review_count} reviews</p></>
              ) : <p className="text-sm text-ink/50">{empty}</p>}
            </div>
          </div>
        ))}
        {!isRestaurant && (
          <div className="reveal card p-4 sm:col-span-2" style={{ ["--i" as string]: 2 }}>
            <h2 className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-red-700">Most “Never Again” votes</h2>
            {neverAgain.length ? (
              <ul className="mt-3 flex flex-wrap gap-3">{neverAgain.map((d) => (
                <li key={d.id} className="flex items-center gap-2 rounded-lg bg-red-50/60 py-1.5 pl-1.5 pr-3 text-sm font-bold">
                  <DishArt category={d.category} name={d.name} className="h-9 w-9" rounded="rounded-xl" />{d.name}<NeverAgainBadge count={d.stats.never_again_count} />
                </li>
              ))}</ul>
            ) : <p className="mt-1 text-sm text-ink/55">No “never make this again” votes yet.</p>}
            <p className="mt-3 text-xs text-ink/40">These are student suggestions to the kitchen, not automatic removals.</p>
          </div>
        )}
      </section>

      {(topIssues.length > 0 || topPraise.length > 0) && (
        <section className="card reveal p-5" aria-labelledby="tags-h">
          <p className="kicker">From student tags</p>
          <h2 id="tags-h" className="h-section mt-1">What students keep mentioning</h2>
          {topIssues.length > 0 && (
            <div className="mt-3"><p className="text-xs font-bold uppercase tracking-wider text-red-700">Most reported issues</p>
              <ul className="mt-2 flex flex-wrap gap-2">{topIssues.map(([t, n]) => <li key={t} className="rounded-full bg-red-50 px-3 py-1 text-sm font-bold text-red-700 ring-1 ring-red-100">{tagLabel(t)} <span className="opacity-60">×{n}</span></li>)}</ul></div>
          )}
          {topPraise.length > 0 && (
            <div className="mt-3"><p className="text-xs font-bold uppercase tracking-wider text-leaf">Most praised</p>
              <ul className="mt-2 flex flex-wrap gap-2">{topPraise.map(([t, n]) => <li key={t} className="rounded-full bg-olive-50 px-3 py-1 text-sm font-bold text-leaf ring-1 ring-olive-100">{tagLabel(t)} <span className="opacity-60">×{n}</span></li>)}</ul></div>
          )}
        </section>
      )}

      {dated && (
        <section aria-labelledby="today-h">
          <div className="mb-4"><p className="kicker">Today</p><h2 id="today-h" className="h-section mt-1">Today&apos;s menu</h2></div>
          <TodayMessMenu placeSlug={place.slug} dateLabel={dateLabel} dishes={todayDishes} servingNow={servingNowIST()} />
        </section>
      )}

      {!dated && (place.type === "mess" || menu.length > 0) && (
        <section aria-labelledby="menu-h">
          <div className="mb-4"><p className="kicker">Menu</p><h2 id="menu-h" className="h-section mt-1">Menu by day</h2></div>
          {menu.length > 0 ? (
            <MenuByDay placeSlug={place.slug} today={weekdayIST()} servingNow={servingNowIST()}
              items={menu.map((m) => ({ id: m.dishId, name: m.dish.name, category: m.dish.category, foodPref: m.dish.food_pref, price: m.dish.price_inr, weekday: m.weekday, meal: m.meal }))} />
          ) : (
            <div className="card p-6 text-center text-ink/60">
              <p className="font-display text-lg font-bold text-ink">Menu not published yet</p>
              <p className="mt-1 text-sm">{me?.role === "admin" ? <>Add it in the <Link href="/admin" className="font-bold text-brand underline">admin page</Link>.</> : "Check back soon."}</p>
            </div>
          )}
        </section>
      )}

      {/* Dishes */}
      {!dated && <section aria-labelledby="dishes">
        <div className="mb-4"><p className="kicker">Full list</p><h2 id="dishes" className="h-section mt-1">Dishes &amp; prices</h2></div>
        <PlaceDishes placeSlug={place.slug} isRestaurant={isRestaurant} min={min}
          dishes={dishes.map((d) => ({
            id: d.id, name: d.name, category: d.category, foodPref: d.food_pref, verified: d.verified, price: d.price_inr, priceNote: d.price_note ?? null,
            reviewCount: d.stats.review_count, avgQuality: d.stats.avg_quality, avgDelivery: d.stats.avg_delivery,
            deliveryCount: d.stats.delivery_count ?? 0, neverAgainCount: d.stats.never_again_count ?? 0, tags: dishTags.get(d.id) ?? [],
          }))} />
      </section>}

      {feedFor(place.slug) && (
        <section aria-labelledby="kitchen-h">
          <div className="mb-4"><p className="kicker">Transparency</p><h2 id="kitchen-h" className="h-section mt-1">See how your food is prepared</h2></div>
          <KitchenView feed={feedFor(place.slug)!} loggedIn={!!me} />
        </section>
      )}

      <YouSaidWeDid updates={updates} placeName={place.name} />

      {/* Recent reviews */}
      <section aria-labelledby="reviews">
        <div className="mb-4"><p className="kicker">Students say</p><h2 id="reviews" className="h-section mt-1">Recent reviews</h2></div>
        {reviews.length === 0 ? (
          <div className="card p-8 text-center"><p className="font-display text-xl font-bold">No reviews yet</p><p className="mt-1 text-ink/60">Be the first to share how it was.</p>
            <Link href={`/rate?place=${place.slug}`} className="btn btn-primary mt-4">Rate now</Link></div>
        ) : (
          <ul className="space-y-3">
            {reviews.map((r, i) => {
              const d = dishById.get(r.dish_id);
              return (
                <li key={r.id} className="reveal card flex gap-3 p-4" style={{ ["--i" as string]: Math.min(i, 8) }}>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${r.is_mine ? "bg-brand text-white" : "bg-brand-100 text-brand"}`}><IconUser size={20} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <Stars value={r.quality_rating} size={15} />
                      <span className="text-sm font-bold">{d?.name ?? "Dish"}</span>
                      {r.delivery_rating != null && <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-bold text-ink/60">Delivery {r.delivery_rating}/5</span>}
                      {r.never_again && <NeverAgainBadge />}
                      <span className="ml-auto text-xs text-ink/40">{timeAgo(r.created_at)}</span>
                    </div>
                    {/* React escapes the text: comments are rendered as plain text, never as HTML. */}
                    {(r.tags?.length ?? 0) > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {r.tags.map((t) => <span key={t} className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${isNegativeTag(t) ? "bg-red-50 text-red-700" : "bg-olive-50 text-leaf"}`}>{tagLabel(t)}</span>)}
                      </div>
                    )}
                    {r.comment && <p className="mt-2 whitespace-pre-line break-words leading-relaxed text-ink/80">{r.comment}</p>}
                    {replyOf.get(r.id) && <p className="mt-2 rounded-lg bg-olive-50 px-3 py-2 text-sm text-ink/80"><span className="font-pixel mr-2 text-[10px] text-leaf">REPLY FROM {place.name.toUpperCase()}</span>{replyOf.get(r.id)}</p>}
                    <div className="mt-1 flex items-center justify-between">
                      <span className="text-xs text-ink/40">{r.is_mine ? "Your review" : "A Bennett student"}</span>
                      {r.is_mine ? <Link href="/profile" className="text-xs font-bold text-brand underline">Edit</Link>
                        : <ReportReviewButton reviewId={r.id} loggedIn={!!me} />}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div id="ai-report" className="scroll-mt-24"><AiReportPanel placeId={place.id} placeName={place.name} loggedIn={!!me} /></div>
    </div>
  );
}
