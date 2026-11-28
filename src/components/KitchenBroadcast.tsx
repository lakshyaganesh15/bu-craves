"use client";
import { useEffect, useRef, useState } from "react";
import { openBus, type OpenBus } from "@/lib/kitchen-bus";
import { KitchenHost } from "@/lib/kitchen-rtc";

/** Host side: the outlet manager opens this on a phone, allows the camera and presses Go live. Nothing is recorded or stored. */
export function KitchenBroadcast({ feeds }: { feeds: { slug: string; title: string }[] }) {
  const [slug, setSlug] = useState(feeds[0]?.slug ?? "");
  const [phase, setPhase] = useState<"idle" | "starting" | "live">("idle");
  const [error, setError] = useState("");
  const [viewers, setViewers] = useState(0);
  const preview = useRef<HTMLVideoElement>(null);
  const state = useRef<{ stream?: MediaStream; host?: KitchenHost; bus?: OpenBus }>({});

  async function goLive() {
    setError(""); setPhase("starting");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser can't use the camera here. Open the https site in Safari or Chrome.");
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 960 }, height: { ideal: 540 }, frameRate: { ideal: 24 } }, audio: false });
      if (preview.current) { preview.current.srcObject = stream; void preview.current.play().catch(() => undefined); }
      const bus = await openBus(slug, "host");
      const host = new KitchenHost(bus.bus, stream);
      host.onViewers = setViewers;
      host.start();
      state.current = { stream, host, bus };
      setPhase("live");
    } catch (e) {
      stop();
      const msg = e instanceof Error ? e.message : "";
      setError(/permission|denied|notallowed/i.test(msg) ? "Camera permission was denied. Allow the camera for this site and try again."
        : /timed out|channel|closed/i.test(msg) ? "Couldn't connect to the live channel. Ask the admin to run supabase/kitchen_realtime.sql, and check you are logged in as this outlet's manager."
        : msg || "Couldn't start the camera.");
    }
  }
  function stop() {
    const s = state.current;
    s.host?.stop(); s.bus?.close(); s.stream?.getTracks().forEach((t) => t.stop());
    state.current = {};
    if (preview.current) preview.current.srcObject = null;
    setViewers(0); setPhase("idle");
  }
  useEffect(() => stop, []); // stop everything if the page is closed

  return (
    <div className="card space-y-4 p-5">
      {feeds.length > 1 && (
        <div>
          <label htmlFor="kv-place" className="mb-1 block text-sm font-semibold">Outlet</label>
          <select id="kv-place" className="input" value={slug} disabled={phase !== "idle"} onChange={(e) => setSlug(e.target.value)}>
            {feeds.map((f) => <option key={f.slug} value={f.slug}>{f.title}</option>)}
          </select>
        </div>
      )}
      <div className="relative aspect-video overflow-hidden rounded-lg bg-ink">
        <video ref={preview} className="h-full w-full object-cover" playsInline muted aria-label="Your camera preview" />
        {phase !== "live" && <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-cream/70">{phase === "starting" ? "Starting the camera…" : "Camera is off"}</p>}
        {phase === "live" && <span className="font-pixel absolute left-3 top-3 flex items-center gap-1.5 rounded bg-red-600 px-2 py-1 text-[10px] text-white"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />LIVE · {viewers} watching</span>}
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
      {phase === "live"
        ? <button className="btn btn-dark w-full" onClick={stop}>Stop broadcast</button>
        : <button className="btn btn-primary w-full" onClick={goLive} disabled={phase === "starting" || !slug}>Go live (demo)</button>}
      <p className="text-xs leading-relaxed text-ink/55">
        Demo only. Point the camera at the food and counters, not at people&apos;s faces. Nothing is recorded or stored: viewers see the picture only while you are live.
        A real kitchen camera needs the written permission of the concerned authorities and the kitchen team.
      </p>
    </div>
  );
}
