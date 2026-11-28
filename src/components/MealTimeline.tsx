import { MEALS, minutesIST, type Meal } from "@/lib/menu";

/** Today's meal timeline: what is being served now, what is next and in how long, what has finished. Rendered on the server, so it is always right for India time. */
export function MealTimeline({ now = new Date() }: { now?: Date }) {
  const m = minutesIST(now);
  const state = (x: (typeof MEALS)[number]): "now" | "next" | "done" | "later" => (m >= x.start && m < x.end ? "now" : m >= x.end ? "done" : "later");
  const next = MEALS.find((x) => m < x.start);
  const mins = next ? next.start - m : 0;
  const when = mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60 ? `${mins % 60} min` : ""}`.trim() : `${mins} min`;
  const nowMeal = MEALS.find((x) => state(x) === "now");
  return (
    <div className="mb-6 rounded-2xl bg-ink p-4 text-cream sm:p-5">
      <p className="text-sm font-semibold" role="status">
        {nowMeal ? <><span className="mr-2 inline-flex h-2 w-2 animate-pulse rounded-full bg-leaf align-middle" aria-hidden="true" /><span className="text-star">{nowMeal.label}</span> is being served now ({nowMeal.time}).</>
          : next ? <>Next up: <span className="text-star">{next.label}</span> in {when} ({next.time}).</> : <>Today&apos;s meals are done. See you at breakfast.</>}
      </p>
      <ol className="mt-3 grid grid-cols-4 gap-2" aria-label="Today's meals">
        {MEALS.map((x) => {
          const st = x.key === (next?.key as Meal | undefined) && !nowMeal ? "next" : state(x);
          return (
            <li key={x.key} className={`rounded-xl px-2 py-2 text-center transition-colors ${st === "now" ? "bg-brand text-cream" : st === "next" ? "bg-cream/15 ring-1 ring-star/60" : st === "done" ? "bg-cream/5 text-cream/40" : "bg-cream/10"}`}>
              <p className="text-xs font-bold sm:text-sm">{x.label.replace("Evening ", "")}</p>
              <p className="mt-0.5 text-[10px] opacity-75 sm:text-xs">{x.time.split(" – ")[0]}</p>
              <p className="font-pixel mt-1 text-[9px] uppercase tracking-wider">{st === "now" ? "Now" : st === "next" ? "Next" : st === "done" ? "Done" : ""}&nbsp;</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
