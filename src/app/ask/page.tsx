import { config } from "@/lib/config";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { AskFood } from "@/components/AskFood";
import { PlateCluster } from "@/components/food/PlateCluster";
import { FoodBackdrop } from "@/components/food/FoodBackdrop";

export const metadata = { title: "Ask Food AI" };

export default async function AskPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login?next=/ask");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <FoodBackdrop />
      <section className="relative overflow-hidden rounded-3xl bg-ink px-6 pb-4 pt-8 text-cream sm:px-9 sm:pt-10 md:pb-8" aria-labelledby="ask-h">
        <span className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-brand/30 blur-3xl" aria-hidden="true" />
        <div className="relative grid items-center gap-2 md:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="font-pixel text-[0.7rem] uppercase tracking-widest text-star">Ask Food AI</p>
            <h1 id="ask-h" className="font-display mt-3 text-[clamp(2.3rem,6.5vw,3.2rem)] font-semibold leading-[0.95] tracking-[-0.045em]">What should<br /><span className="font-serif font-normal italic text-flame">I eat?</span></h1>
            <p className="mt-3 max-w-sm text-cream/70">Tell us what you feel like. We pick from real campus dishes and what students actually rate well.</p>
          </div>
          <PlateCluster className="h-28 md:h-52" />
        </div>
      </section>
      <AskFood minReviews={config.minReviewsForRating} />
    </div>
  );
}
