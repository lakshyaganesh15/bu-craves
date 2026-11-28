"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { clearOutletStatus, setOutletStatus } from "@/actions/campus";
import { CROWD_LEVELS } from "@/lib/crowd";
import { WAIT_CHOICES, fmtIstTime, type OfficialStatus } from "@/lib/status";

/** Manager: the outlet's official word on the queue: crowd level, expected wait, and when new orders open again. */
export function OutletStatusEditor({ placeId, current }: { placeId: string; current: OfficialStatus | null }) {
  const router = useRouter();
  const [level, setLevel] = useState<number | null>(current?.level ?? null);
  const [wait, setWait] = useState<number | null>(current?.waitMinutes ?? null);
  const [at, setAt] = useState("");
  const [note, setNote] = useState(current?.note ?? "");
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const save = () => { setMsg(""); start(async () => { const r = await setOutletStatus(placeId, { level, waitMinutes: wait, pausedAt: at, note }); setMsg(r.ok ? "Posted. Students see it on your page." : r.error ?? "Could not save."); if (r.ok) router.refresh(); }); };
  const clear = () => { setMsg(""); start(async () => { const r = await clearOutletStatus(placeId); if (r.ok) { setLevel(null); setWait(null); setAt(""); setNote(""); setMsg("Status cleared."); router.refresh(); } else setMsg(r.error ?? "Could not clear."); }); };
  return (
    <section className="card space-y-4 p-5" aria-labelledby="qs-h">
      <div><p className="kicker">Queue</p><h2 id="qs-h" className="font-display text-xl font-bold tracking-[-0.02em]">Tell students how busy you are</h2>
        <p className="text-sm text-ink/60">Your update is shown on your public page above student reports, and expires after 3 hours.</p></div>
      <div><p className="text-sm font-semibold">Crowd right now</p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Crowd level">
          {CROWD_LEVELS.map((c) => <button key={c.level} type="button" className="chip !min-h-9 !px-3 text-sm" aria-pressed={level === c.level} onClick={() => setLevel(level === c.level ? null : c.level)}><span className="h-2 w-2 rounded-full" style={{ background: c.color }} />{c.label}</button>)}
        </div></div>
      <div><p className="text-sm font-semibold">Expected wait</p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Wait time">
          {WAIT_CHOICES.map((m) => <button key={m} type="button" className="chip !min-h-9 !px-3 text-sm" aria-pressed={wait === m} onClick={() => setWait(wait === m ? null : m)}>{m === 0 ? "No wait" : `${m} min`}</button>)}
        </div></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">Not taking new orders until<input type="time" className="input mt-1 font-normal" value={at} onChange={(e) => setAt(e.target.value)} />
          <span className="mt-1 block text-xs font-normal text-ink/50">Optional. Today, India time.{current?.pausedUntil ? ` Currently set to ${fmtIstTime(current.pausedUntil)}.` : ""}</span></label>
        <label className="text-sm font-semibold">Note for students<input className="input mt-1 font-normal" maxLength={100} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Lunch rush, thanks for your patience" /></label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-dark" disabled={pending} onClick={save}>{pending ? "Saving…" : "Post status"}</button>
        {current && <button type="button" className="btn btn-ghost" disabled={pending} onClick={clear}>Clear status</button>}
        {msg && <span role="status" className="text-sm font-semibold text-ink/65">{msg}</span>}
      </div>
    </section>
  );
}
