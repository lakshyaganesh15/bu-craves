"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { openBus, type OpenBus } from "@/lib/kitchen-bus";
import { KitchenViewer, fetchIceServers, type ViewerState } from "@/lib/kitchen-rtc";

type Status = ViewerState | "login" | "setup";

/** Viewer side of the live demo: shows the outlet manager's phone camera when they are live. Logged-in students only. */
export function KitchenLive({ slug, title, loggedIn }: { slug: string; title: string; loggedIn: boolean }) {
  const [status, setStatus] = useState<Status>(loggedIn ? "searching" : "login");
  const [detail, setDetail] = useState("");
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!loggedIn) return;
    let closed: OpenBus | null = null, viewer: KitchenViewer | null = null, off = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      try {
        const o = await openBus(slug, "viewer");
        if (off) { o.close(); return; }
        closed = o;
        viewer = new KitchenViewer(o.bus, await fetchIceServers());
        viewer.onStream = (s) => { if (video.current) { video.current.srcObject = s; void video.current.play().catch(() => undefined); } };
        viewer.onState = (s) => { setStatus(s); if (timer) clearTimeout(timer); };
        // nothing heard for a while = the camera is not live
        timer = setTimeout(() => setStatus((s) => (s === "searching" ? "ended" : s)), 9000);
      } catch (e) {
        setDetail(e instanceof Error ? e.message : String(e));
        setStatus("setup");
      }
    })();
    return () => { off = true; if (timer) clearTimeout(timer); viewer?.close(); closed?.close(); };
  }, [slug, loggedIn]);

  const live = status === "live";
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
        <h3 className="font-display text-xl font-bold">{title}</h3>
        <span className="font-pixel rounded bg-amber-100 px-2 py-1 text-[10px] text-amber-800">DEMO</span>
        {live ? <span className="font-pixel ml-auto flex items-center gap-1.5 rounded bg-red-600 px-2 py-1 text-[10px] text-white"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />LIVE</span>
          : <span className="ml-auto text-xs font-semibold text-ink/50">Live camera demo</span>}
      </div>
      <div className="relative aspect-video w-full bg-ink">
        <video ref={video} className={`h-full w-full object-cover ${live ? "" : "hidden"}`} autoPlay playsInline muted aria-label={`${title}: live demo camera`} />
        {!live && (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-cream/75">
            {status === "login" ? <p><span className="font-display block text-xl text-cream">Log in to watch</span><Link href={`/login?next=/places/${slug}`} className="btn btn-primary mt-3">Log in</Link></p>
              : status === "setup" ? <p><span className="font-display block text-xl text-cream">Live view isn&apos;t set up yet</span><span className="mt-1 block text-sm">The admin needs to run supabase/kitchen_realtime.sql once.</span>{detail && <span className="mt-2 block text-xs text-cream/50">Detail: {detail}</span>}</p>
              : status === "connecting" ? <p className="font-display text-xl text-cream">Connecting to the camera…</p>
              : status === "searching" ? <p className="font-display text-xl text-cream">Looking for the camera…</p>
              : <p><span className="font-display block text-xl text-cream">Not live right now</span><span className="mt-1 block text-sm">When the outlet starts its demo camera, it appears here by itself.</span></p>}
          </div>
        )}
      </div>
    </div>
  );
}
