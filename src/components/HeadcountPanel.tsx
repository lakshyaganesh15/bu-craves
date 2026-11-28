import { MEALS } from "@/lib/menu";

export type Headcount = Record<string, { eat: number; skip: number }>;
/** Manager: how many students plan to eat or skip each meal, today and tomorrow. Counts only, never names. */
export function HeadcountPanel({ today, tomorrow, todayLabel, tomorrowLabel }: { today: Headcount; tomorrow: Headcount; todayLabel: string; tomorrowLabel: string }) {
  const col = (title: string, h: Headcount) => (
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-ink/50">{title}</p>
      <ul className="mt-2 space-y-2">
        {MEALS.map((m) => {
          const c = h[m.key] ?? { eat: 0, skip: 0 };
          const total = c.eat + c.skip;
          return (
            <li key={m.key}>
              <div className="flex items-baseline justify-between text-sm"><span className="font-semibold">{m.label}</span><span className="tabular-nums text-ink/60"><b className="text-leaf">{c.eat}</b> eating · <b>{c.skip}</b> skipping</span></div>
              <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-ink/8" aria-hidden="true"><span className="bg-leaf" style={{ width: total ? `${(c.eat / total) * 100}%` : 0 }} /><span className="bg-ink/50" style={{ width: total ? `${(c.skip / total) * 100}%` : 0 }} /></div>
            </li>
          );
        })}
      </ul>
    </div>
  );
  return (
    <section className="card p-5" aria-labelledby="hc-h">
      <h2 id="hc-h" className="font-display text-xl font-bold">Meal headcount</h2>
      <p className="text-sm text-ink/60">Students who told BU Craves they will eat or skip. Use it to cook the right amount. Only students who answered are counted.</p>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">{col(todayLabel, today)}{col(tomorrowLabel, tomorrow)}</div>
    </section>
  );
}
