import Link from "next/link";
import { redirect } from "next/navigation";
import { logOut } from "@/actions/auth";
import { getCurrentUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { MyReviews, type MyReview } from "@/components/MyReviews";
import { toNum } from "@/lib/rating";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login?next=/profile");
  const supabase = await createClient();
  const { data } = await supabase
    .from("reviews")
    .select("id, quality_rating, delivery_rating, comment, never_again, hidden, created_at, tags, meal, dishes(name, category), places(name, slug, type)")
    .eq("user_id", me.id)
    .order("created_at", { ascending: false })
    .limit(200);

  const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v);
  const reviews: MyReview[] = (data ?? []).map((r) => {
    const d = one(r.dishes as { name: string; category: string } | { name: string; category: string }[] | null);
    const p = one(r.places as { name: string; slug: string; type: string } | { name: string; slug: string; type: string }[] | null);
    return {
      id: r.id, dishName: d?.name ?? "Dish", category: d?.category ?? "Other", placeName: p?.name ?? "", placeSlug: p?.slug ?? "", isRestaurant: p?.type === "restaurant",
      quality: Number(r.quality_rating), delivery: toNum(r.delivery_rating), comment: r.comment, neverAgain: r.never_again,
      createdAt: r.created_at, hidden: r.hidden, tags: (r.tags as string[] | null) ?? [], meal: r.meal,
    };
  });

  return (
    <div className="space-y-6">
      <section className="card reveal overflow-hidden">
        <div className="relative h-24 bg-gradient-to-r from-brand via-[#F08A4B] to-star">
          <span className="absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/20" />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4 px-5 pb-5 sm:px-7">
          <div className="flex items-end gap-4">
            <span className="relative -mt-9 flex h-20 w-20 items-center justify-center rounded-xl border-4 border-white bg-ink font-display text-4xl font-bold text-white" aria-hidden="true">
              {me.fullName.trim().charAt(0).toUpperCase()}
            </span>
            <div className="pb-1">
              <h1 className="font-display text-3xl font-bold leading-tight">{me.fullName}</h1>
              <p className="text-sm text-ink/55">{me.role === "admin" ? "Admin" : me.role === "manager" ? "Outlet manager" : "Student"} · {reviews.length} review{reviews.length === 1 ? "" : "s"}</p>
            </div>
          </div>
          <div className="flex gap-2">
            {(me.role === "manager" || me.role === "admin") && <Link href="/manager" className="btn btn-dark !min-h-11">My outlet</Link>}
            {me.role === "admin" && <Link href="/admin" className="btn btn-dark !min-h-11">Admin</Link>}
            <form action={logOut}><button className="btn btn-ghost !min-h-11">Log out</button></form>
          </div>
        </div>
      </section>
      <section aria-labelledby="mine">
        <p className="kicker">Your voice</p>
        <h2 id="mine" className="h-section mb-4 mt-1">My reviews</h2>
        <MyReviews reviews={reviews} />
      </section>
    </div>
  );
}
