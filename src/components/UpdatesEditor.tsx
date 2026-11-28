"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addUpdate, deleteUpdate } from "@/actions/campus";
import { timeAgo } from "@/lib/dates";
import type { OutletUpdate } from "./YouSaidWeDid";

/** Manager: post "You said, we did" entries and remove old ones. */
export function UpdatesEditor({ placeId, updates }: { placeId: string; updates: OutletUpdate[] }) {
  const router = useRouter();
  const [issue, setIssue] = useState(""), [action, setAction] = useState(""), [msg, setMsg] = useState(""), [pending, start] = useTransition();
  function post() {
    setMsg("");
    start(async () => { const r = await addUpdate(placeId, issue, action); if (r.ok) { setIssue(""); setAction(""); setMsg("Posted. Students can see it on your page."); router.refresh(); } else setMsg(r.error ?? "Could not save."); });
  }
  return (
    <section className="card space-y-4 p-5" aria-labelledby="ysd-m">
      <div><h2 id="ysd-m" className="font-display text-xl font-bold">You said, we did</h2><p className="text-sm text-ink/60">Show students you listened. Post what they complained about and what you changed.</p></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">You said<input className="input mt-1 font-normal" maxLength={140} value={issue} onChange={(e) => setIssue(e.target.value)} placeholder="e.g. The dal was served cold" /></label>
        <label className="text-sm font-semibold">We did<input className="input mt-1 font-normal" maxLength={240} value={action} onChange={(e) => setAction(e.target.value)} placeholder="e.g. Added a hot plate at the counter" /></label>
      </div>
      <div className="flex flex-wrap items-center gap-3"><button type="button" className="btn btn-dark" disabled={pending || issue.trim().length < 3 || action.trim().length < 3} onClick={post}>{pending ? "Posting…" : "Post update"}</button>
        {msg && <span role="status" className="text-sm font-semibold text-ink/65">{msg}</span>}</div>
      {updates.length > 0 && (
        <ul className="divide-y divide-line border-t border-line">
          {updates.map((u) => (
            <li key={u.id} className="flex items-start justify-between gap-3 py-3 text-sm"><div><p><span className="text-ink/50">Said:</span> {u.issue}</p><p><span className="text-ink/50">Did:</span> <strong>{u.action}</strong> <span className="text-xs text-ink/40">· {timeAgo(u.created_at)}</span></p></div>
              <button type="button" className="text-xs font-semibold text-red-700 underline" onClick={() => start(async () => { await deleteUpdate(u.id); router.refresh(); })}>Remove</button></li>
          ))}
        </ul>
      )}
    </section>
  );
}
