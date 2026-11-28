import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STUN = { urls: "stun:stun.l.google.com:19302" };

/**
 * Connection helpers for the live kitchen demo. STUN alone fails when the manager and the viewer are on different mobile networks
 * (carrier NAT). A TURN relay fixes that. Credentials live ONLY in server environment variables and are handed to logged-in users.
 *   Option A (Cloudflare, free tier): CLOUDFLARE_TURN_KEY_ID + CLOUDFLARE_TURN_API_TOKEN  (short-lived credentials)
 *   Option C (any TURN with a fixed username/password, e.g. Metered's dashboard credential): TURN_USERNAME + TURN_CREDENTIAL
 *            (+ optional TURN_URLS, comma separated; defaults to Metered's global relay)
 *   Option B (Metered, free tier):    METERED_DOMAIN (e.g. yourapp.metered.live) + METERED_API_KEY
 */
export async function GET() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ iceServers: [STUN], relay: false }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const headers = { "Cache-Control": "no-store" };
  try {
    const cfId = process.env.CLOUDFLARE_TURN_KEY_ID, cfToken = process.env.CLOUDFLARE_TURN_API_TOKEN;
    if (cfId && cfToken) {
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(cfId)}/credentials/generate-ice-servers`, {
        method: "POST", headers: { Authorization: `Bearer ${cfToken}`, "Content-Type": "application/json" }, body: JSON.stringify({ ttl: 7200 }), signal: AbortSignal.timeout(6000),
      });
      if (r.ok) { const j = (await r.json()) as { iceServers?: unknown[] }; if (Array.isArray(j.iceServers) && j.iceServers.length) return NextResponse.json({ iceServers: [STUN, ...j.iceServers], relay: true }, { headers }); }
    }
    const mDomain = process.env.METERED_DOMAIN, mKey = process.env.METERED_API_KEY;
    if (mDomain && mKey) {
      const r = await fetch(`https://${mDomain}/api/v1/turn/credentials?apiKey=${encodeURIComponent(mKey)}`, { signal: AbortSignal.timeout(6000) });
      if (r.ok) { const list = (await r.json()) as unknown[]; if (Array.isArray(list) && list.length) return NextResponse.json({ iceServers: [STUN, ...list], relay: true }, { headers }); }
    }
    const user = process.env.TURN_USERNAME, pass = process.env.TURN_CREDENTIAL;
    if (user && pass) {
      const urls = (process.env.TURN_URLS || "turn:global.relay.metered.ca:80,turn:global.relay.metered.ca:80?transport=tcp,turn:global.relay.metered.ca:443,turns:global.relay.metered.ca:443?transport=tcp")
        .split(",").map((u) => u.trim()).filter(Boolean);
      return NextResponse.json({ iceServers: [STUN, { urls: "stun:stun.relay.metered.ca:80" }, { urls, username: user, credential: pass }], relay: true }, { headers });
    }
  } catch { /* fall back to STUN only */ }
  return NextResponse.json({ iceServers: [STUN], relay: false }, { headers });
}
