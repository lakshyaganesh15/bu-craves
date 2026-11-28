import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "@/lib/fetch-all";
import { toNum } from "@/lib/rating";
import { todayIST } from "@/lib/dates";
import { AdminForms, type AdminDish, type AdminPlace } from "@/components/AdminForms";
import { ReportedReviews, type ReportItem } from "@/components/ReportedReviews";
import { MenuEditor, type AdminMenuItem } from "@/components/MenuEditor";
import type { Meal } from "@/lib/menu";

export const metadata = { title: "Admin" };

type One<T> = T | T[] | null;
const one = <T,>(v: One<T>): T | null => (Array.isArray(v) ? v[0] ?? null : v);

export default async function AdminPage() {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") notFound(); // students never see the admin page

  const supabase = await createClient();
  const [{ data: places }, dishes, { data: reports }, menuRows] = await Promise.all([
    supabase.from("places").select("id, name, type, description, active").order("name"),
    fetchAll((a, b) => supabase.from("dishes").select("id, place_id, name, category, price_inr, price_note, food_pref, verified, active").order("id").range(a, b)),
    supabase.from("review_reports")
      .select("id, reason, created_at, reviews(quality_rating, delivery_rating, comment, dishes(name), places(name))")
      .eq("status", "pending").order("created_at", { ascending: false }).limit(100),
    fetchAll((a, b) => supabase.from("menu_items").select("id, place_id, dish_id, weekday, meal, menu_date").order("id").range(a, b)),
  ]);

  const ap: AdminPlace[] = (places ?? []).map((p) => ({ id: p.id, name: p.name, type: p.type, description: p.description, active: p.active }));
  const ad: AdminDish[] = dishes.map((d) => ({
    id: d.id, placeId: d.place_id, name: d.name, category: d.category, price: toNum(d.price_inr), priceNote: d.price_note ?? null, foodPref: d.food_pref, verified: d.verified, active: d.active,
  }));
  const menuItems: AdminMenuItem[] = menuRows.map((m) => ({ id: m.id, placeId: m.place_id, dishId: m.dish_id, weekday: Number(m.weekday), meal: m.meal as Meal, date: (m.menu_date as string | null) ?? null }));
  const items: ReportItem[] = (reports ?? []).flatMap((r) => {
    const rev = one(r.reviews as One<{ quality_rating: number; delivery_rating: number | null; comment: string | null; dishes: One<{ name: string }>; places: One<{ name: string }> }>);
    if (!rev) return [];
    return [{
      id: r.id, reason: r.reason, createdAt: r.created_at, dishName: one(rev.dishes)?.name ?? "Dish", placeName: one(rev.places)?.name ?? "",
      quality: Number(rev.quality_rating), delivery: toNum(rev.delivery_rating), comment: rev.comment,
    }];
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Admin</h1>
        <p className="text-ink/60">Manage places and dishes, and moderate reported reviews.</p>
      </div>
      <AdminForms places={ap} dishes={ad} />
      <section aria-labelledby="menu-ed">
        <h2 id="menu-ed" className="mb-3 font-display text-2xl font-bold">Weekly menu</h2>
        <p className="-mt-2 mb-3 text-sm text-ink/60">Repeats every week. Dishes must exist for the place first (add them above).</p>
        <MenuEditor places={ap} dishes={ad} items={menuItems} datedPlaceIds={[...new Set(menuItems.filter((m) => m.date).map((m) => m.placeId))]} todayIso={todayIST()} />
      </section>
      <section aria-labelledby="rep">
        <h2 id="rep" className="mb-3 font-display text-2xl font-bold">Reported reviews ({items.length})</h2>
        <ReportedReviews items={items} />
      </section>
    </div>
  );
}
