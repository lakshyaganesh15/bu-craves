"use client";
import { useState } from "react";
import { KITCHEN_NOTICE, type KitchenFeed } from "@/lib/kitchen";
import { KitchenLive } from "./KitchenLive";

/** "See how your food is prepared": a clearly labelled demo clip, with the permission and privacy notice always visible. */
export function KitchenView({ feed, loggedIn }: { feed: KitchenFeed; loggedIn: boolean }) {
  return (
    <div className="space-y-4">
      {feed.live && <KitchenLive slug={feed.slug} title={feed.title} loggedIn={loggedIn} />}
    {feed.live && !feed.clip && <p className="rounded-lg bg-cream/70 px-4 py-3 text-xs leading-relaxed text-ink/65 ring-1 ring-line" role="note">{KITCHEN_NOTICE}</p>}
    {feed.clip && <KitchenClipCard feed={feed} />}
    </div>
  );
}

/** The recorded "Demo video" card (shared sample clip). Also shown on the manager's Go live page. */
export function KitchenClipCard({ feed }: { feed: KitchenFeed }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="card overflow-hidden">
    <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
      <h3 className="font-display text-xl font-bold">Demo video</h3>
      <span className="font-pixel rounded bg-amber-100 px-2 py-1 text-[10px] text-amber-800">DEMO</span>
      <span className="ml-auto text-xs font-semibold text-ink/50">Recorded clip, not live</span>
    </div>
    {feed.clip && !failed ? (
      <video className="aspect-video w-full bg-ink object-cover" controls playsInline muted autoPlay loop preload="metadata" poster={feed.clip.poster}
        aria-label="Demo video of how food is prepared">
        {/* a missing file fires "error" on the <source>, not on the <video> */}
        <source src={feed.clip.src} type="video/mp4" onError={() => setFailed(true)} />
      </video>
    ) : (
      <div className="flex aspect-video w-full items-center justify-center bg-ink/95 p-6 text-center text-cream/70">
        <p><span className="font-display block text-2xl text-cream">Demo clip coming soon</span><span className="mt-1 block text-sm">The kitchen team will decide what, if anything, is shared.</span></p>
      </div>
    )}
    <p className="border-t border-line bg-cream/60 px-5 py-3 text-xs leading-relaxed text-ink/65" role="note">{KITCHEN_NOTICE}</p>
  </div>
  );
}
