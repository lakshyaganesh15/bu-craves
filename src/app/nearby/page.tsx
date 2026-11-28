import Link from "next/link";
import { config } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/fetch-all";
import { getExploreItems } from "@/lib/queries";
import { buildRows, itemKey, nearbyItems, type ExternalRating, type PortionTags } from "@/lib/nearby";
import { fmtPrice, toNum } from "@/lib/rating";
import { IconArrow } from "@/components/art/icons";
import { ZomatoButton } from "@/components/ZomatoButton";
import { CallButton } from "@/components/CallButton";
import { cuisinePhoto, cuisinePool, rowPhoto } from "@/lib/craving";
import { cuisineKey, cuisinePhotos } from "@/lib/cuisine-photos";
import { BounceCards } from "@/components/food/BounceCards";
import { FoodBackdrop } from "@/components/food/FoodBackdrop";
import { monogram } from "@/lib/monogram";

export const metadata = { title: "Nearby restaurants", description: "Compare the same dish across restaurants that deliver to Bennett University." };

const PORTION = { good: ["Good portions", "bg-olive-50 text-leaf"], mixed: ["Mixed on portions", "bg-amber-50 text-amber-700"], small: ["Small portions", "bg-red-50 text-red-700"] } as const;

export default async function NearbyPage({ searchParams }: { searchParams: Promise<{ item?: string }> }) {
  const sp = await searchParams;
  const items = await getExploreItems();
  const chips = nearbyItems(items);
  const key = chips.find((c) => c.key === itemKey(sp.item ?? ""))?.key ?? chips[0]?.key ?? "";
  const label = chips.find((c) => c.key === key)?.label ?? "";
  const pool = label ? cuisinePool(label) : [];
  // Background fade shows only the selected cuisine: its supplied photos, else its matching stock photos.
  const ck = label ? cuisineKey(label, "label") : null;
  const own = ck ? cuisinePhotos(ck, "md").map((p) => p.src) : [];
  const backdropPhotos = own.length ? own : pool.map((p) => p.src);

  const supabase = await createClient();
  const restaurantIds = [...new Set(items.filter((i) => i.place.type === "restaurant").map((i) => i.place.id))];
  // New columns are read on their own, so this page degrades gracefully (no external ratings) if the database update hasn't run yet.
  const [{ data: ext }, { data: tagRows }] = await Promise.all([
    supabase.from("places").select("id, external_source, external_rating, external_rating_count, external_rating_date, external_url, delivery_note, contact_phone").in("id", restaurantIds.length ? restaurantIds : ["00000000-0000-0000-0000-000000000000"]),
    fetchAll((a, b) => supabase.from("dish_tag_stats").select("dish_id, tag, uses").in("tag", ["good_portion", "small_portion"]).order("dish_id").order("tag").range(a, b)).then((data) => ({ data })),
  ]);
  const external = new Map<string, ExternalRating>();
  const deliveryNotes = new Map<string, string>();
  for (const e of ext ?? []) {
    const r = toNum(e.external_rating);
    if (r != null || e.external_url || e.contact_phone) external.set(e.id, { source: e.external_source ?? "Zomato", rating: r, count: e.external_rating_count ?? null, date: e.external_rating_date ?? null, url: e.external_url ?? null, phone: e.contact_phone ?? null });
    if (e.delivery_note) deliveryNotes.set(e.id, e.delivery_note);
  }
  const portions = new Map<string, PortionTags>();
  for (const t of tagRows ?? []) {
    const p = portions.get(t.dish_id) ?? { good: 0, small: 0 };
    if (t.tag === "good_portion") p.good += Number(t.uses); else p.small += Number(t.uses);
    portions.set(t.dish_id, p);
  }
  const rows = key ? buildRows(items, key, external, deliveryNotes, portions, config.minReviewsForRating) : [];

  return (
    <div className="space-y-7">
      <FoodBackdrop key={key} photos={backdropPhotos} />
      <section className="relative isolate overflow-hidden rounded-3xl bg-ink px-6 py-8 text-cream sm:px-9 sm:py-10" aria-labelledby="nearby-h">
        <span className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-brand/30 blur-3xl" aria-hidden="true" />
        <div className="relative grid items-center gap-6 md:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="font-pixel text-[0.7rem] uppercase tracking-widest text-star">Outside food</p>
            <h1 id="nearby-h" className="font-display mt-3 text-[clamp(2.2rem,6vw,3.3rem)] font-semibold leading-[0.98] tracking-[-0.04em]">Nearby <span className="font-serif font-normal italic text-flame">restaurants</span></h1>
            <p className="mt-3 max-w-md text-cream/75">The same dish from restaurants that deliver to the campus gate: price, the restaurant&apos;s rating elsewhere, and what Bennett students say about the food, the portion and the delivery.</p>
          </div>
          {pool.length > 0 && <BounceCards key={key} photos={pool} className="mx-auto md:ml-auto md:mr-0" />}
        </div>
      </section>

      {chips.length === 0 ? (
        <p className="card p-6 text-ink/60">No restaurant dishes are listed yet.</p>
      ) : (
        <>
          <nav className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 pt-1" aria-label="Choose a dish">
            {chips.map((c) => {
              const ph = cuisinePhoto(c.label, "portrait");
              const on = c.key === key;
              return (
                <Link key={c.key} href={`/nearby?item=${encodeURIComponent(c.label)}`} scroll={false} aria-current={on ? "page" : undefined}
                  className="group flex w-[4.75rem] shrink-0 flex-col items-center gap-1.5 text-center">
                  <span className={`block h-[4.25rem] w-[4.25rem] overflow-hidden rounded-full bg-sand transition-all duration-300 ${on ? "scale-110 ring-[3px] ring-brand ring-offset-2 ring-offset-cream" : "ring-1 ring-line group-hover:scale-105"}`}>
                    {ph
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={ph.src} alt="" width={68} height={68} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
                      : <span className="flex h-full w-full items-center justify-center font-display text-xl font-bold text-ink/40">{c.label.charAt(0)}</span>}
                  </span>
                  <span className={`text-[11px] font-semibold leading-tight ${on ? "text-ink" : "text-ink/60"}`}>{c.label}</span>
                </Link>
              );
            })}
          </nav>

          <h2 className="font-display mt-2 text-2xl font-bold">{label} <span className="text-base font-medium text-ink/45">at {rows.length} restaurant{rows.length === 1 ? "" : "s"}</span></h2>
          <ul className="grid gap-3">
            {rows.map((r, i) => (
              <li key={r.dishId} className="reveal card grid gap-4 !bg-paper/90 p-5 backdrop-blur-sm md:grid-cols-[1.3fr_1fr_1fr_1fr] md:items-center" style={{ ["--i" as string]: Math.min(i, 8) }}>
                <div className="flex items-center gap-4">
                  {(() => {
                    const ph = rowPhoto(label, i);
                    if (ph) return (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={ph.src} alt="" width={56} height={56} loading="lazy" decoding="async" className="hidden h-14 w-14 shrink-0 rounded-full object-cover shadow-sm ring-1 ring-black/5 sm:block" />
                    );
                    const m = monogram(r.placeName);
                    return <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-full font-display text-xl font-bold text-white shadow-sm ring-1 ring-black/5 sm:flex" style={{ background: `linear-gradient(135deg, ${m.from}, ${m.to})` }} aria-hidden="true">{m.letters}</span>;
                  })()}
                  <div>
                  <div className="flex items-center gap-2">
                    {i === 0 && r.overall != null && <span className="font-pixel rounded bg-brand px-2 py-0.5 text-[10px] text-cream">Students&apos; pick</span>}
                    <Link href={`/places/${r.placeSlug}`} className="font-display text-xl font-bold hover:text-brand">{r.placeName}</Link>
                  </div>
                  <p className="mt-0.5 text-sm font-semibold">{fmtPrice(r.price)}{r.priceNote ? <span className="font-normal text-ink/45"> · {r.priceNote}</span> : null}</p>
                  {r.deliveryNote && <p className="text-xs text-ink/50">Delivery: {r.deliveryNote}</p>}
                  </div>
                </div>

                <div className="space-y-2">
                  {r.external?.rating != null && (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">{r.external.source} rating</p>
                      <p className="font-display text-2xl font-bold">{r.external.rating.toFixed(1)}<span className="text-sm text-ink/40">/5</span></p>
                      <p className="text-xs text-ink/50">{r.external.count != null ? `${r.external.count.toLocaleString("en-IN")} ratings · ` : ""}{r.external.date ? `as of ${new Date(r.external.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "date not recorded"}</p>
                    </div>
                  )}
                  {r.external?.url ? <ZomatoButton url={r.external.url} name={r.placeName} size="sm" />
                    : r.external?.phone ? <CallButton phone={r.external.phone} name={r.placeName} size="sm" />
                    : <p className="text-sm text-ink/45">No link added yet</p>}
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink/45">BU students</p>
                  {r.ratingOk ? (
                    <>
                      <p className="font-display text-2xl font-bold">{r.overall?.toFixed(1)}<span className="text-sm text-ink/40">/5</span></p>
                      <p className="text-xs text-ink/50">Food {r.food?.toFixed(1)} · Delivery {r.delivery?.toFixed(1)} · {r.reviews} review{r.reviews === 1 ? "" : "s"}</p>
                    </>
                  ) : <><p className="text-sm font-semibold text-ink/60">Limited reviews</p><p className="text-xs text-ink/45">{r.reviews} of {config.minReviewsForRating} needed</p></>}
                </div>

                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                  {r.portion && <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${PORTION[r.portion][1]}`}>{PORTION[r.portion][0]}</span>}
                  <Link href={`/rate?place=${r.placeSlug}&dish=${r.dishId}`} className="btn btn-ghost !min-h-9 !px-3 text-sm">Rate <IconArrow size={14} /></Link>
                </div>
              </li>
            ))}
          </ul>

          <p className="text-xs text-ink/45">
            The BU score is the average of the food and delivery ratings from Bennett students, shown once a dish has {config.minReviewsForRating} reviews. The Zomato button opens the restaurant's own Zomato page in a new tab (BU Craves is not affiliated with Zomato). Any Zomato rating shown was copied by hand on the date shown; it changes over time and is never mixed into the BU score.
          </p>
        </>
      )}
    </div>
  );
}
