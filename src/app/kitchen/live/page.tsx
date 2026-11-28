import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { KITCHEN_FEEDS, feedFor } from "@/lib/kitchen";
import { KitchenClipCard } from "@/components/KitchenView";
import { KitchenBroadcast } from "@/components/KitchenBroadcast";

export const metadata = { title: "Go live (kitchen demo)" };

export default async function KitchenLivePage() {
  const me = await getCurrentUser();
  if (!me || (me.role !== "manager" && me.role !== "admin")) notFound();
  let slugs: string[] | null = null; // admin: every feed
  if (me.role === "manager") {
    const supabase = await createClient();
    const { data } = await supabase.from("places").select("slug").in("id", me.managedPlaceIds.length ? me.managedPlaceIds : ["00000000-0000-0000-0000-000000000000"]);
    slugs = (data ?? []).map((p) => p.slug as string);
  }
  const feeds = KITCHEN_FEEDS.filter((f) => f.live && (!slugs || slugs.includes(f.slug))).map((f) => ({ slug: f.slug, title: f.title }));
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div>
        <p className="kicker">Kitchen view · demo</p>
        <h1 className="font-display text-3xl font-bold">Go live</h1>
        <p className="mt-1 text-ink/60">Open this page on your phone, allow the camera, and press <strong>Go live</strong>. Students see it on your outlet&apos;s page while you are live.</p>
      </div>
      {feeds.length === 0 ? <p className="card p-5 text-ink/60">No live demo is set up for your outlet. <Link href="/manager" className="font-semibold text-brand underline">Back to your dashboard</Link></p> : <KitchenBroadcast feeds={feeds} />}
      {feeds[0] && feedFor(feeds[0].slug)?.clip && <KitchenClipCard feed={feedFor(feeds[0].slug)!} />}
    </div>
  );
}
