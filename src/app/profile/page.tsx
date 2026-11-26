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
    .select("id, quality_rating, delivery_rating, comment, never_again, hidden, created_at, dishes(name), places(name, slug, type)")
    .eq("user_id", me.id)
    .order("created_at", { ascending: false })
    .limit(200);

  const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v);
  const reviews: MyReview[] = (data ?? []).map((r) => {
    const d = one(r.dishes as { name: string } | { name: string }[] | null);
    const p = one(r.places as { name: string; slug: string; type: string } | { name: string; slug: string; type: string }[] | null);
    return {
      id: r.id, dishName: d?.name ?? "Dish", placeName: p?.name ?? "", placeSlug: p?.slug ?? "", isRestaurant: p?.type === "restaurant",
      quality: Number(r.quality_rating), delivery: toNum(r.delivery_rating), comment: r.comment, neverAgain: r.never_again,
      createdAt: r.created_at, hidden: r.hidden,
    };
  });

  return (
    <div className="space-y-6">
      <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-2xl font-bold text-white" aria-hidden="true">
            {me.fullName.trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight">{me.fullName}</h1>
            <p className="text-sm text-ink/55">{me.role === "admin" ? "Admin" : "Student"} · {reviews.length} review{reviews.length === 1 ? "" : "s"}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {me.role === "admin" && <Link href="/admin" className="btn btn-ghost !min-h-11">Admin</Link>}
          <form action={logOut}><button className="btn btn-ghost !min-h-11">Log out</button></form>
        </div>
      </section>
      <section aria-labelledby="mine">
        <h2 id="mine" className="mb-3 font-display text-2xl font-bold">My reviews</h2>
        <MyReviews reviews={reviews} />
      </section>
    </div>
  );
}
