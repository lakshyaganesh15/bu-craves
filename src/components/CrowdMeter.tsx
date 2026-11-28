"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { reportCrowd } from "@/actions/campus";
import { CROWD_LEVELS, crowdLabel } from "@/lib/crowd";
import { fmtIstTime, type OfficialStatus } from "@/lib/status";
import { timeAgo } from "@/lib/dates";

/** Live crowd meter: the last 45 minutes of student reports, plus four buttons to add yours. */
export function CrowdMeter({ placeId, slug, level: studentLevel, reports, loggedIn, official = null }: { placeId: string; slug: string; level: number | null; reports: number; loggedIn: boolean; official?: OfficialStatus | null }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const level = official?.level ?? studentLevel; // the outlet's own word wins over student reports
  const cur = crowdLabel(level);
  function report(l: number) {
    setMsg("");
    start(async () => { const r = await reportCrowd(placeId, l); setMsg(r.ok ? "Thanks! Your report helps everyone." : r.error ?? "Could not save."); if (r.ok) router.refresh(); });
  }
  return (
    <section className="card p-5" aria-labelledby="crowd-h">
      <div className="flex items-center justify-between gap-3">
        <div><p className="kicker">Right now</p><h2 id="crowd-h" className="font-display text-xl font-bold tracking-[-0.02em]">How crowded is it?</h2></div>
        {cur ? <span className="rounded-full px-3 py-1 text-sm font-bold text-white" style={{ background: cur.color }}>{cur.label}</span> : <span className="rounded-full bg-ink/8 px-3 py-1 text-sm font-semibold text-ink/55">No reports yet</span>}
      </div>
      {official?.pausedUntil && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900 ring-1 ring-amber-200" role="status">Not taking new orders until {fmtIstTime(official.pausedUntil)}</p>}
      {official && (official.waitMinutes != null || official.note) && (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {official.waitMinutes != null && <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-cream">{official.waitMinutes === 0 ? "No wait" : `About ${official.waitMinutes} min wait`}</span>}
          {official.note && <span className="text-ink/70">{official.note}</span>}
        </p>
      )}
      <div className="mt-4 grid grid-cols-4 gap-1.5" aria-hidden="true">
        {CROWD_LEVELS.map((c) => (
          <motion.span key={c.level} className="h-2.5 rounded-full" style={{ background: level && c.level <= level ? c.color : "rgba(36,33,30,.1)", transformOrigin: "left" }}
            initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: c.level * 0.08, duration: 0.4 }} />
        ))}
      </div>
      <p className="mt-2 text-xs text-ink/55">{official?.level != null ? `${cur!.hint} · posted by the outlet ${timeAgo(official.updatedAt)}` : cur ? `${cur.hint} · based on ${reports} student report${reports === 1 ? "" : "s"} in the last 45 minutes` : "Be the first to tell others how it looks."}</p>
      <div className="mt-4">
        {loggedIn ? (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Report the crowd">
            {CROWD_LEVELS.map((c) => <button key={c.level} type="button" disabled={pending} onClick={() => report(c.level)} className="chip !min-h-9 !px-3 text-sm"><span className="h-2 w-2 rounded-full" style={{ background: c.color }} />{c.label}</button>)}
          </div>
        ) : <p className="text-sm text-ink/60"><Link href={`/login?next=/places/${slug}`} className="font-semibold text-brand underline">Log in</Link> to report how crowded it is.</p>}
        {msg && <p role="status" className="mt-2 text-xs font-semibold text-ink/65">{msg}</p>}
      </div>
    </section>
  );
}
