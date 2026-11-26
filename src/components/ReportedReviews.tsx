"use client";
import { useState, useTransition } from "react";
import { dismissReport, removeReportedReview } from "@/actions/admin";
import { Stars } from "./Stars";

export interface ReportItem {
  id: string; reason: string; createdAt: string; dishName: string; placeName: string;
  quality: number; delivery: number | null; comment: string | null;
}

export function ReportedReviews({ items }: { items: ReportItem[] }) {
  if (!items.length) return <p className="card p-6 text-center text-ink/60">No pending reports. 🎉</p>;
  return <ul className="space-y-3">{items.map((i) => <Item key={i.id} i={i} />)}</ul>;
}

function Item({ i }: { i: ReportItem }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => { const r = await fn(); if (!r.ok) setErr(r.error ?? "Failed."); });
  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars value={i.quality} size={15} />
        <span className="font-semibold">{i.dishName}</span><span className="text-sm text-ink/55">{i.placeName}</span>
        {i.delivery != null && <span className="text-xs text-ink/55">Delivery {i.delivery}/5</span>}
      </div>
      <p className="mt-2 whitespace-pre-line break-words text-ink/80">{i.comment ?? <em className="text-ink/45">(no comment)</em>}</p>
      <p className="mt-2 rounded-xl bg-amber-50 p-2 text-sm text-amber-900">Reported: {i.reason}</p>
      {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}
      <div className="mt-3 flex gap-2">
        <button className="btn btn-danger !min-h-10 text-sm" disabled={pending} onClick={() => run(() => removeReportedReview(i.id))}>Remove review</button>
        <button className="btn btn-ghost !min-h-10 text-sm" disabled={pending} onClick={() => run(() => dismissReport(i.id))}>Dismiss</button>
      </div>
    </li>
  );
}
