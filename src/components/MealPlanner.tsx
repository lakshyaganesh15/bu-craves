"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { setMealPlan } from "@/actions/campus";
import { MEALS, type Meal } from "@/lib/menu";

export type Plan = "eat" | "skip";
/** "Planning my meals": students say which mess meals they'll eat or skip, so the kitchen cooks the right amount. */
export function MealPlanner({ placeId, slug, today, tomorrow, nowMinutes, initial, loggedIn }: {
  placeId: string; slug: string; today: string; tomorrow: string; nowMinutes: number; initial: Record<string, Plan>; loggedIn: boolean;
}) {
  const reduce = useReducedMotion();
  const [day, setDay] = useState<"today" | "tomorrow">("tomorrow");
  const [plans, setPlans] = useState<Record<string, Plan>>(initial);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const date = day === "today" ? today : tomorrow;
  const key = (m: Meal) => `${date}|${m}`;
  function choose(m: Meal, plan: Plan) {
    const prev = plans[key(m)];
    const next = prev === plan ? null : plan;
    setMsg("");
    setPlans((p) => { const c = { ...p }; if (next) c[key(m)] = next; else delete c[key(m)]; return c; });
    start(async () => {
      const r = await setMealPlan(placeId, date, m, next);
      if (!r.ok) { setMsg(r.error ?? "Could not save."); setPlans((p) => { const c = { ...p }; if (prev) c[key(m)] = prev; else delete c[key(m)]; return c; }); }
    });
  }
  const saved = MEALS.filter((m) => plans[`${date}|${m.key}`]).length;
  return (
    <section className="card p-5" aria-labelledby="plan-h">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="kicker">Plan your meals</p><h2 id="plan-h" className="font-display text-xl font-bold tracking-[-0.02em]">Eating or skipping?</h2></div>
        <div className="flex gap-1.5" role="group" aria-label="Day">
          {(["today", "tomorrow"] as const).map((d) => <button key={d} type="button" className="chip !min-h-9 !px-3 text-sm capitalize" aria-pressed={day === d} onClick={() => setDay(d)}>{d}</button>)}
        </div>
      </div>
      <p className="mt-1 text-xs text-ink/55">Tell the mess before you skip a meal, so less food is cooked and wasted. Anonymous: the kitchen only sees counts.</p>
      {!loggedIn ? <p className="mt-4 text-sm text-ink/60"><Link href={`/login?next=/places/${slug}`} className="font-semibold text-brand underline">Log in</Link> to plan your meals.</p> : (
        <ul className="mt-4 divide-y divide-line">
          {MEALS.map((m) => {
            const closed = day === "today" && nowMinutes >= m.start;
            const p = plans[key(m.key)];
            return (
              <li key={m.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div><p className="text-sm font-bold">{m.label}</p><p className="text-xs text-ink/50">{closed ? "Already started" : m.time}</p></div>
                <div className="flex gap-1.5">
                  {(["eat", "skip"] as const).map((o) => (
                    <motion.button key={o} type="button" disabled={closed || pending} whileTap={reduce ? undefined : { scale: 0.93 }} onClick={() => choose(m.key, o)}
                      className={`rounded-full border px-3.5 py-1.5 text-sm font-bold transition-colors disabled:opacity-40 ${p === o ? (o === "eat" ? "border-leaf bg-leaf text-white" : "border-ink bg-ink text-cream") : "border-line bg-paper text-ink/70 hover:border-ink/40"}`}
                      aria-pressed={p === o}>{o === "eat" ? "Eating" : "Skipping"}</motion.button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {loggedIn && <p className="mt-2 text-xs font-semibold text-ink/55" role="status">{msg || (saved ? `${saved} of 4 meals planned for ${day}. Tap again to undo.` : "")}</p>}
    </section>
  );
}
