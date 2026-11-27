import { config } from "@/lib/config";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { AskFood } from "@/components/AskFood";

export const metadata = { title: "Ask Food AI" };

export default async function AskPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login?next=/ask");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="kicker">Ask Food AI</p>
        <h1 className="font-display text-3xl font-bold md:text-4xl">What should I eat?</h1>
        <p className="mt-1 text-ink/60">Tell us what you feel like. We pick from real campus dishes and what students actually rate well.</p>
      </div>
      <AskFood minReviews={config.minReviewsForRating} />
    </div>
  );
}
