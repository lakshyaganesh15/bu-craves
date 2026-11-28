import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { getDishesForPlace, getRecentReviews, getTagStats } from "@/lib/queries";
import { config } from "@/lib/config";
import { ratingState, toNum } from "@/lib/rating";
import { isNegativeTag, tagLabel } from "@/lib/tags";
import { timeAgo, todayIST } from "@/lib/dates";
import { PLACE_TYPE_LABEL, type PlaceType } from "@/lib/types";
import { Stars } from "@/components/Stars";
import { feedFor } from "@/lib/kitchen";
import { AiReportPanel } from "@/components/AiReportPanel";
import { UpdatesEditor } from "@/components/UpdatesEditor";
import { OutletStatusEditor } from "@/components/OutletStatusEditor";
import { ReplyBox } from "@/components/ReplyBox";
import { activeStatus } from "@/lib/status";
import { HeadcountPanel, type Headcount } from "@/components/HeadcountPanel";
import type { OutletUpdate } from "@/components/YouSaidWeDid";
import { DishForm, type AdminDish, type AdminPlace } from "@/components/AdminForms";
import { MenuEditor, type AdminMenuItem } from "@/components/MenuEditor";
import type { Meal } from "@/lib/menu";

export const metadata = { title: "My outlet" };

export default async function ManagerPage({ searchParams }: { searchParams: Promise<{ place?: string }> }) {
  const me = await getCurrentUser();
  if (!me || (me.role !== "manager" && me.role !== "admin")) notFound();

  const supabase = await createClient();
  // RLS: a manager only ever gets their own outlet(s) back from these queries.
  let q = supabase.from("places").select("id, slug, name, type, description, active").order("name");
  if (me.role === "manager") q = q.in("id", me.managedPlaceIds.length ? me.managedPlaceIds : ["00000000-0000-0000-0000-000000000000"]);
  const { data: places } = await q;
  if (!places?.length) {
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <h1 className="font-display text-2xl font-bold">No outlet assigned yet</h1>
        <p className="mt-2 text-ink/60">Ask the BU Craves admin to link your account to your outlet.</p>
      </div>
    );
  }

  const sp = await searchParams;
  const place = places.find((p) => p.slug === sp.place) ?? places[0];
  const isRestaurant = place.type === "restaurant";
  const min = config.minReviewsForRating;

  const [dishes, reviews, tagStats, { data: allDishes }, { data: menuRows }] = await Promise.all([
    getDishesForPlace(place.id),
    getRecentReviews(place.id, 15),
    getTagStats(place.id),
    supabase.from("dishes").select("id, place_id, name, category, price_inr, price_note, food_pref, verified, active").eq("place_id", place.id).order("name").limit(1000),
    supabase.from("menu_items").select("id, place_id, dish_id, weekday, meal, menu_date").eq("place_id", place.id).limit(1000),
  ]);

  // Campus features (fail soft until supabase/campus_features.sql has been run).
  const tomorrowIso = todayIST(new Date(Date.now() + 86400000));
  const [{ data: updRows, error: updErr }, hcToday, hcTomorrow, statusRes] = await Promise.all([
    supabase.from("outlet_updates").select("id, issue, action, created_at").eq("place_id", place.id).order("created_at", { ascending: false }).limit(10),
    place.type === "mess" ? supabase.rpc("meal_headcount", { p_place: place.id, p_date: todayIST() }) : Promise.resolve(null),
    place.type === "mess" ? supabase.rpc("meal_headcount", { p_place: place.id, p_date: tomorrowIso }) : Promise.resolve(null),
    supabase.from("outlet_status").select("level, wait_minutes, paused_until, note, updated_at").eq("place_id", place.id).maybeSingle(),
  ]);
  const sr = statusRes.error ? undefined : statusRes.data;
  const currentStatus = activeStatus(sr ? { level: sr.level as number | null, waitMinutes: sr.wait_minutes as number | null, pausedUntil: sr.paused_until as string | null, note: sr.note as string | null, updatedAt: sr.updated_at as string } : null);
  const updates: OutletUpdate[] = updErr ? [] : ((updRows ?? []) as OutletUpdate[]);
  const showHeadcount = place.type === "mess" && hcToday && hcTomorrow && !hcToday.error && !hcTomorrow.error;

  const replyRes = reviews.length ? await supabase.from("review_replies").select("review_id, body").in("review_id", reviews.map((r) => r.id)) : { data: [] as { review_id: string; body: string }[], error: null };
  const replyOf = new Map<string, string>(replyRes.error ? [] : (replyRes.data ?? []).map((r) => [r.review_id as string, r.body as string]));
  const canReply = !replyRes.error;

  const ap: AdminPlace[] = [{ id: place.id, name: place.name, type: place.type as PlaceType, description: place.description, active: place.active }];
  const ad: AdminDish[] = (allDishes ?? []).map((d) => ({
    id: d.id, placeId: d.place_id, name: d.name, category: d.category, price: toNum(d.price_inr), priceNote: d.price_note ?? null, foodPref: d.food_pref, verified: d.verified, active: d.active,
  }));
  const menuItems: AdminMenuItem[] = (menuRows ?? []).map((m) => ({ id: m.id, placeId: m.place_id, dishId: m.dish_id, weekday: Number(m.weekday), meal: m.meal as Meal, date: (m.menu_date as string | null) ?? null }));

  const total = dishes.reduce((n, d) => n + d.stats.review_count, 0);
  const rated = dishes.filter((d) => d.stats.avg_quality != null && d.stats.review_count > 0);
  const avg = total ? rated.reduce((n, d) => n + d.stats.avg_quality! * d.stats.review_count, 0) / rated.reduce((n, d) => n + d.stats.review_count, 0) : null;
  const neverAgain = dishes.reduce((n, d) => n + (d.stats.never_again_count ?? 0), 0);

  const tagTotals = new Map<string, number>();
  for (const t of tagStats) tagTotals.set(t.tag, (tagTotals.get(t.tag) ?? 0) + t.uses);
  const tags = [...tagTotals.entries()].sort((a, b) => b[1] - a[1]);
  const issues = tags.filter(([t]) => isNegativeTag(t)).slice(0, 8);
  const praise = tags.filter(([t]) => !isNegativeTag(t)).slice(0, 6);

  const worst = [...rated].filter((d) => ratingState(d.stats.review_count, min) === "ok").sort((a, b) => a.stats.avg_quality! - b.stats.avg_quality!);
  const dishById = new Map(dishes.map((d) => [d.id, d]));

  return (
    <div className="space-y-8">
      <div>
        <p className="kicker">{me.role === "admin" ? "Manager view (admin preview)" : "Outlet manager"}</p>
        <h1 className="font-display text-3xl font-bold">{place.name}</h1>
        <p className="text-ink/60">{PLACE_TYPE_LABEL[place.type as PlaceType]} · Student feedback is anonymous.
          {" "}<Link href={`/places/${place.slug}`} className="font-semibold text-brand underline">See the public page</Link></p>
        {places.length > 1 && (
          <nav className="mt-3 flex flex-wrap gap-2" aria-label="Your outlets">
            {places.map((p) => (
              <Link key={p.id} href={`/manager?place=${p.slug}`} className="chip" aria-current={p.id === place.id ? "page" : undefined} aria-pressed={p.id === place.id}>{p.name}</Link>
            ))}
          </nav>
        )}
      </div>

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Summary">
        <div className="card p-5"><p className="text-xs font-bold uppercase tracking-wider text-ink/50">Reviews</p><p className="font-display text-3xl font-bold">{total}</p><p className="text-sm text-ink/50">all time</p></div>
        <div className="card p-5"><p className="text-xs font-bold uppercase tracking-wider text-ink/50">Average food rating</p><p className="font-display text-3xl font-bold">{avg ? `${avg.toFixed(1)}/5` : "—"}</p></div>
        {!isRestaurant && <div className="card p-5"><p className="text-xs font-bold uppercase tracking-wider text-ink/50">&ldquo;Never again&rdquo; votes</p><p className="font-display text-3xl font-bold">{neverAgain}</p><p className="text-sm text-ink/50">suggestions, nothing is removed automatically</p></div>}
      </section>

      {(issues.length > 0 || praise.length > 0) && (
        <section className="card space-y-3 p-5" aria-label="Tags">
          {issues.length > 0 && <div><p className="text-xs font-bold uppercase tracking-wider text-red-700">What students complain about</p>
            <ul className="mt-2 flex flex-wrap gap-2">{issues.map(([t, n]) => <li key={t} className="rounded-full bg-red-50 px-3 py-1 text-sm font-bold text-red-700">{tagLabel(t)} <span className="opacity-60">×{n}</span></li>)}</ul></div>}
          {praise.length > 0 && <div><p className="text-xs font-bold uppercase tracking-wider text-leaf">What students praise</p>
            <ul className="mt-2 flex flex-wrap gap-2">{praise.map(([t, n]) => <li key={t} className="rounded-full bg-olive-50 px-3 py-1 text-sm font-bold text-leaf">{tagLabel(t)} <span className="opacity-60">×{n}</span></li>)}</ul></div>}
        </section>
      )}

      <section className="card flex flex-wrap items-center justify-between gap-3 p-5" aria-label="Counter billing">
        <div><h2 className="font-display text-xl font-bold">Counter billing</h2><p className="text-sm text-ink/60">Tap what the student ordered, print a 5 × 5 cm slip with a review QR, and see how many of each dish you sold today.</p></div>
        <Link href={`/manager/billing?place=${place.slug}`} className="btn btn-dark">Open billing</Link>
      </section>

      {feedFor(place.slug)?.live && (
        <section className="card flex flex-wrap items-center justify-between gap-3 p-5" aria-label="Kitchen view">
          <div><h2 className="font-display text-xl font-bold">Kitchen view (demo)</h2><p className="text-sm text-ink/60">Show students how food is prepared. Go live from your phone, only with the kitchen team&apos;s permission.</p></div>
          <Link href="/kitchen/live" className="btn btn-dark">Go live</Link>
        </section>
      )}

      {!isRestaurant && !statusRes.error && <OutletStatusEditor placeId={place.id} current={currentStatus} />}

      {showHeadcount && <HeadcountPanel today={(hcToday!.data ?? {}) as Headcount} tomorrow={(hcTomorrow!.data ?? {}) as Headcount} todayLabel="Today" tomorrowLabel="Tomorrow" />}

      {!updErr && <UpdatesEditor placeId={place.id} updates={updates} />}

      <div id="ai-report" className="scroll-mt-24"><AiReportPanel placeId={place.id} placeName={place.name} loggedIn /></div>

      {worst.length > 0 && (
        <section aria-labelledby="needs">
          <h2 id="needs" className="mb-3 font-display text-2xl font-bold">Dishes that need attention</h2>
          <ul className="card divide-y divide-line">
            {worst.slice(0, 5).map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 p-4">
                <span className="font-semibold">{d.name}</span>
                <span className="text-sm text-ink/60">{d.stats.avg_quality!.toFixed(1)}/5 · {d.stats.review_count} reviews{(d.stats.never_again_count ?? 0) > 0 ? ` · ${d.stats.never_again_count} never again` : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="recent">
        <h2 id="recent" className="mb-3 font-display text-2xl font-bold">Recent reviews</h2>
        {reviews.length === 0 ? <p className="card p-6 text-ink/60">No reviews yet.</p> : (
          <ul className="space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className="card p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars value={r.quality_rating} size={15} />
                  <span className="text-sm font-bold">{dishById.get(r.dish_id)?.name ?? "Dish"}</span>
                  {r.meal && <span className="text-xs text-ink/50">{r.meal.replace("_", " ")}</span>}
                  <span className="ml-auto text-xs text-ink/40">{timeAgo(r.created_at)}</span>
                </div>
                {(r.tags?.length ?? 0) > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{r.tags.map((t) => <span key={t} className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${isNegativeTag(t) ? "bg-red-50 text-red-700" : "bg-olive-50 text-leaf"}`}>{tagLabel(t)}</span>)}</div>}
                {r.comment && <p className="mt-2 whitespace-pre-line break-words text-ink/80">{r.comment}</p>}
                {canReply && <ReplyBox reviewId={r.id} placeId={place.id} existing={replyOf.get(r.id) ?? null} />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="edit" className="space-y-4">
        <h2 id="edit" className="font-display text-2xl font-bold">Update your menu</h2>
        <p className="-mt-2 text-sm text-ink/60">Add or edit dishes and prices, then arrange them by day. You can only change your own outlet.</p>
        <div className="grid gap-5 lg:grid-cols-2">
          <DishForm places={ap} dishes={ad} />
          {!isRestaurant && <div className="lg:col-span-2"><MenuEditor places={ap} dishes={ad} items={menuItems} datedPlaceIds={[...new Set(menuItems.filter((m) => m.date).map((m) => m.placeId))]} todayIso={todayIST()} /></div>}
        </div>
      </section>
    </div>
  );
}
