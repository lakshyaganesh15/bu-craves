"use client";
import { useState } from "react";

/** Shares a dish or outlet: the phone's share sheet when there is one, otherwise a WhatsApp message. Never sends anything on its own. */
export function ShareButton({ text, path, className = "", label = "Share" }: { text: string; path: string; className?: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = `${window.location.origin}${path}`;
    const message = `${text}\n${url}`;
    try {
      if (navigator.share) { await navigator.share({ title: "BU Craves", text, url }); return; }
    } catch { return; /* the person closed the share sheet */ }
    const wa = `https://wa.me/?text=${encodeURIComponent(message)}`;
    const w = window.open(wa, "_blank", "noopener,noreferrer");
    if (!w) { try { await navigator.clipboard.writeText(message); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* nothing else to try */ } }
  }
  return (
    <button type="button" onClick={share} className={`btn btn-ghost !min-h-9 !px-3 text-sm ${className}`} aria-label={`${label} on WhatsApp or other apps`}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" /></svg>
      {copied ? "Link copied" : label}
    </button>
  );
}
