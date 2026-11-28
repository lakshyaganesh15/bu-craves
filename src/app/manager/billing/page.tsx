import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/fetch-all";
import { toNum } from "@/lib/rating";
import { todayIST } from "@/lib/dates";
import { BillingCounter, type BillDish, type DaySummary } from "@/components/BillingCounter";

export const metadata = { title: "Counter billing" };

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ place?: string }> }) {
  const me = await getCurrentUser();
  if (!me || (me.role !== "manager" && me.role !== "admin")) notFound();
  const supabase = await createClient();
  let q = supabase.from("places").select("id, slug, name").order("name");
  if (me.role === "manager") q = q.in("id", me.managedPlaceIds.length ? me.managedPlaceIds : ["00000000-0000-0000-0000-000000000000"]);
  const { data: places } = await q;
  if (!places?.length) notFound();
  const sp = await searchParams;
  const place = places.find((p) => p.slug === sp.place) ?? places[0];

  const today = todayIST();
  const [dishRows, { data: summary }] = await Promise.all([
    fetchAll((a, b) => supabase.from("dishes").select("id, name, category, price_inr, food_pref").eq("place_id", place.id).eq("active", true).order("category").order("name").range(a, b)),
    supabase.rpc("bill_day_summary", { p_place: place.id, p_date: today }),
  ]);
  const dishes: BillDish[] = dishRows.map((d) => ({ id: d.id, name: d.name, category: d.category, price: toNum(d.price_inr) ?? 0, pref: d.food_pref }));
  const s = (summary ?? { bills: 0, revenue: 0, items: [] }) as { bills: number; revenue: number | string; items: { name: string; qty: number; bills: number }[] };
  const day: DaySummary = { bills: Number(s.bills), revenue: Number(s.revenue), items: s.items };

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (host ? `${proto}://${host}` : "https://bu-craves-one.vercel.app");

  return (
    <div className="space-y-6">
      <div>
        <p className="kicker">Outlet manager</p>
        <h1 className="font-display text-3xl font-bold tracking-[-0.03em]">Counter billing</h1>
        <p className="text-ink/60">{place.name} · tap dishes, print a 5 × 5 cm slip with a review QR. <Link href={`/manager${places.length > 1 ? `?place=${place.slug}` : ""}`} className="font-semibold text-brand underline">Back to my outlet</Link></p>
        {places.length > 1 && (
          <nav className="mt-3 flex flex-wrap gap-2" aria-label="Your outlets">
            {places.map((p) => <Link key={p.id} href={`/manager/billing?place=${p.slug}`} className="chip" aria-pressed={p.id === place.id}>{p.name}</Link>)}
          </nav>
        )}
      </div>
      <BillingCounter key={place.id} place={{ id: place.id, slug: place.slug, name: place.name }} dishes={dishes} day={day} siteUrl={siteUrl} />
    </div>
  );
}
