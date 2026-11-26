"use client";
import Link from "next/link";
import { useState } from "react";
import type { ReportResponse } from "@/app/api/report/route";
import { IconCopy, IconRefresh, IconSpark } from "./art/icons";
import { reportToPlainText, type AiReport, type ProblemArea } from "@/lib/ai/report";
import type { ReportStats } from "@/lib/ai/stats";

type State = { phase: "idle" } | { phase: "loading" } | { phase: "done"; data: ReportResponse } | { phase: "failed"; message: string };

const SENTIMENT_STYLE = {
  Positive: "bg-emerald-50 text-leaf ring-emerald-200",
  Mixed: "bg-amber-50 text-amber-700 ring-amber-200",
  Negative: "bg-red-50 text-red-700 ring-red-200",
} as const;

export function AiReportPanel({ placeId, placeName, loggedIn }: { placeId: string; placeName: string; loggedIn: boolean }) {
  const [state, setState] = useState<State>({ phase: "idle" });
  const [copied, setCopied] = useState(false);

  async function generate() {
    setState({ phase: "loading" });
    setCopied(false);
    try {
      const res = await fetch("/api/report", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ placeId }),
      });
      const data = (await res.json()) as ReportResponse;
      if (data.status === "error") setState({ phase: "failed", message: data.message });
      else setState({ phase: "done", data });
    } catch {
      setState({ phase: "failed", message: "Couldn't reach the server. Check your connection and try again." });
    }
  }

  async function copy(stats: ReportStats, report: AiReport | null) {
    const text = reportToPlainText(placeName, stats, report);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); setCopied(true); } finally { ta.remove(); }
    }
  }

  return (
    <section className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-brand via-[#F08A4B] to-star p-[2px] shadow-float" aria-labelledby="ai-h"><div className="rounded-[calc(1.75rem-2px)] bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker flex items-center gap-1.5"><IconSpark size={13} /> For the people who run it</p>
          <h2 id="ai-h" className="font-display mt-1 text-2xl font-bold">AI management report</h2>
          <p className="text-sm text-ink/60">A summary of the last 7 days of student reviews for the people who run {placeName}.</p>
        </div>
        {!loggedIn ? (
          <Link href="/login" className="btn btn-primary">Log in to generate</Link>
        ) : (
          <button className="btn btn-primary" onClick={generate} disabled={state.phase === "loading"}>
            {state.phase === "loading" ? "Generating…" : state.phase === "idle" ? "Generate AI Report" : "Regenerate"}
          </button>
        )}
      </div>

      <div aria-live="polite" className="mt-4">
        {state.phase === "loading" && (
          <div className="space-y-2" role="status">
            <p className="text-sm font-medium text-ink/70">Reading student reviews and writing the report — this can take up to 20 seconds…</p>
            {[80, 95, 60].map((w) => <div key={w} className="h-3 animate-pulse rounded-full bg-stone-200" style={{ width: `${w}%` }} />)}
          </div>
        )}

        {state.phase === "failed" && (
          <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-800" role="alert">
            <p>{state.message}</p>
            <button onClick={generate} className="btn btn-ghost mt-3 !min-h-10">Retry</button>
          </div>
        )}

        {state.phase === "done" && state.data.status === "insufficient" && (
          <div className="rounded-2xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-200">
            <p className="font-medium">{state.data.message}</p>
            <p className="mt-1 text-sm">{state.data.reviewCount} of {state.data.needed} reviews needed in the last 7 days.</p>
            <Link href="/rate" className="btn btn-primary mt-3 !min-h-10">Add a review</Link>
          </div>
        )}

        {state.phase === "done" && (state.data.status === "ok" || state.data.status === "ai_unavailable") && (
          <ReportBody data={state.data} onRetry={generate} onCopy={copy} copied={copied} />
        )}
      </div>
    </div></section>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-cream p-3 ring-1 ring-line/70">
      <p className="text-xs font-medium uppercase tracking-wide text-ink/50">{label}</p>
      <p className="font-display text-2xl font-bold">{value}</p>
      {hint && <p className="text-xs text-ink/50">{hint}</p>}
    </div>
  );
}

function ReportBody({ data, onRetry, onCopy, copied }: {
  data: Extract<ReportResponse, { status: "ok" | "ai_unavailable" }>;
  onRetry: () => void; onCopy: (s: ReportStats, r: AiReport | null) => void; copied: boolean;
}) {
  const s = data.stats;
  const r = data.status === "ok" ? data.report : null;
  const group = (area: ProblemArea, title: string) => {
    const items = r?.problems.filter((p) => p.area === area) ?? [];
    if (!items.length) return null;
    return (
      <div>
        <h4 className="text-sm font-semibold text-ink/70">{title}</h4>
        <ul className="mt-1 space-y-2">
          {items.map((p, i) => (
            <li key={i} className="rounded-2xl border border-line p-3"><p className="font-medium">{p.issue}</p><p className="text-sm text-ink/60">{p.evidence}</p></li>
          ))}
        </ul>
      </div>
    );
  };
  return (
    <div className="space-y-5">
      {data.status === "ai_unavailable" && (
        <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200" role="status">{data.message}</p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Reviews" value={String(s.reviewCount)} hint={`last ${s.windowDays} days`} />
        <Stat label="Food quality" value={s.avgQuality != null ? `${s.avgQuality.toFixed(1)}/5` : "–"} />
        {s.deliveryCount > 0 && <Stat label="Delivery" value={s.avgDelivery != null ? `${s.avgDelivery.toFixed(1)}/5` : "–"} hint={`${s.deliveryCount} ratings`} />}
        {s.neverAgainCount > 0 && <Stat label="Never again" value={String(s.neverAgainCount)} hint="student votes" />}
      </div>

      {(s.tags.length > 0 || s.meals.length > 0) && (
        <div className="space-y-3 rounded-2xl bg-cream/60 p-4 ring-1 ring-line/70">
          {s.tags.some((t) => t.negative) && (
            <div><p className="text-xs font-bold uppercase tracking-wider text-red-700">Issues students tagged</p>
              <ul className="mt-1.5 flex flex-wrap gap-2">{s.tags.filter((t) => t.negative).map((t) => <li key={t.tag} className="rounded-full bg-red-50 px-3 py-1 text-sm font-bold text-red-700 ring-1 ring-red-100">{t.label} <span className="opacity-60">×{t.uses}</span></li>)}</ul></div>
          )}
          {s.tags.some((t) => !t.negative) && (
            <div><p className="text-xs font-bold uppercase tracking-wider text-leaf">Praise students tagged</p>
              <ul className="mt-1.5 flex flex-wrap gap-2">{s.tags.filter((t) => !t.negative).map((t) => <li key={t.tag} className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-bold text-leaf ring-1 ring-emerald-100">{t.label} <span className="opacity-60">×{t.uses}</span></li>)}</ul></div>
          )}
          {s.meals.length > 0 && (
            <div><p className="text-xs font-bold uppercase tracking-wider text-ink/50">By meal</p>
              <ul className="mt-1.5 flex flex-wrap gap-2">{s.meals.map((m) => <li key={m.meal} className="rounded-full bg-white px-3 py-1 text-sm font-bold ring-1 ring-line">{m.label} · {m.avgQuality.toFixed(1)}/5 <span className="font-normal text-ink/45">({m.reviewCount})</span></li>)}</ul></div>
          )}
        </div>
      )}

      {r && (
        <>
          <div>
            <span className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ring-1 ${SENTIMENT_STYLE[r.sentiment]}`}>Overall: {r.sentiment}</span>
            <p className="mt-2 text-ink/80">{r.sentimentReason}</p>
          </div>
          {r.problems.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-semibold">Top problems</h3>
              {group("food_quality", "Food quality")}
              {group("delivery", "Delivery")}
              {group("other", "Other")}
            </div>
          )}
          {r.fixes.length > 0 && (
            <div>
              <h3 className="font-semibold">Suggested fixes</h3>
              <ol className="mt-1 list-decimal space-y-1 pl-5 text-ink/80">{r.fixes.map((f, i) => <li key={i}>{f}</li>)}</ol>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-red-50/60 p-3">
              <h3 className="text-sm font-semibold text-red-800">Most disliked dishes</h3>
              <p className="text-sm">{r.mostDislikedDishes.length ? r.mostDislikedDishes.join(", ") : "None stood out"}</p>
            </div>
            <div className="rounded-2xl bg-emerald-50/70 p-3">
              <h3 className="text-sm font-semibold text-leaf">Most appreciated dishes</h3>
              <p className="text-sm">{r.mostAppreciatedDishes.length ? r.mostAppreciatedDishes.join(", ") : "None stood out"}</p>
            </div>
          </div>
          <div className="rounded-2xl border border-line p-4">
            <h3 className="font-semibold">Summary for management</h3>
            <p className="mt-1 text-ink/80">{r.managementSummary}</p>
          </div>
          <p className="text-xs text-ink/45">AI-generated from anonymous student reviews ({data.status === "ok" ? data.model : ""}). Statistics are computed from the database; wording can be imperfect.</p>
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <button onClick={() => onCopy(s, r)} className="btn btn-ghost"><IconCopy size={16} /> {copied ? "Copied ✓" : "Copy Report"}</button>
        <button onClick={onRetry} className="btn btn-ghost"><IconRefresh size={16} /> {r ? "Regenerate" : "Retry"}</button>
      </div>
    </div>
  );
}
