"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { reportReview } from "@/actions/reviews";

const REASONS = ["Spam or irrelevant", "Offensive language", "Contains personal information", "Fake or misleading", "Other"];

export function ReportReviewButton({ reviewId, loggedIn }: { reviewId: string; loggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  if (!loggedIn) return <Link href="/login" className="text-xs font-medium text-ink/50 underline">Log in to report</Link>;
  if (msg?.ok) return <span className="text-xs font-medium text-leaf" role="status">{msg.text}</span>;

  if (!open) {
    return <button onClick={() => setOpen(true)} className="min-h-8 px-1 text-xs font-medium text-ink/50 underline">Report</button>;
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor={`r-${reviewId}`}>Reason</label>
      <select id={`r-${reviewId}`} value={reason} onChange={(e) => setReason(e.target.value)} className="input !min-h-10 !w-auto !py-1 text-sm">
        {REASONS.map((r) => <option key={r}>{r}</option>)}
      </select>
      <button disabled={pending} className="btn btn-danger !min-h-10 !px-4 text-sm"
        onClick={() => start(async () => { const r = await reportReview(reviewId, reason); setMsg({ ok: r.ok, text: r.ok ? "Reported — thank you." : r.error ?? "Failed" }); })}>
        {pending ? "Sending…" : "Send report"}
      </button>
      <button onClick={() => setOpen(false)} className="text-xs text-ink/50 underline">Cancel</button>
      {msg && !msg.ok && <p role="alert" className="w-full text-xs text-red-700">{msg.text}</p>}
    </div>
  );
}
