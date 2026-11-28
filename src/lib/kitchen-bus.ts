import { createBrowserSupabase } from "./supabase/client";
import type { Bus, Msg } from "./kitchen-rtc";

export interface OpenBus { bus: Bus; close: () => void }

/**
 * Connect the two signalling channels of one outlet over Supabase Realtime (private channels: only logged-in users, see
 * supabase/kitchen_realtime.sql). `kitchen:<slug>:host` may only be sent to by that outlet's manager; `kitchen:<slug>:viewers` is how viewers reach the host.
 * Only tiny setup messages go through here, never video.
 */
export async function openBus(slug: string, role: "host" | "viewer"): Promise<OpenBus> {
  const supabase = createBrowserSupabase();
  // Private channels check the logged-in user's token, so hand it to Realtime explicitly.
  const { data: sess } = await supabase.auth.getSession();
  if (!sess.session) throw new Error("Not logged in: please log in again");
  await supabase.realtime.setAuth(sess.session.access_token);
  const opts = { config: { private: true, broadcast: { self: false } } };
  const host = supabase.channel(`kitchen:${slug}:host`, opts);
  const viewers = supabase.channel(`kitchen:${slug}:viewers`, opts);
  const handlers: Record<"host" | "viewers", ((m: Msg) => void)[]> = { host: [], viewers: [] };
  host.on("broadcast", { event: "m" }, ({ payload }) => handlers.host.forEach((f) => f(payload as Msg)));
  viewers.on("broadcast", { event: "m" }, ({ payload }) => handlers.viewers.forEach((f) => f(payload as Msg)));

  const join = (ch: ReturnType<typeof supabase.channel>) =>
    new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`Timed out connecting to ${ch.topic}`)), 12000);
      ch.subscribe((status, err) => {
        if (status === "SUBSCRIBED") { clearTimeout(t); resolve(); }
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          clearTimeout(t);
          reject(new Error(`${status} on ${ch.topic}${err ? `: ${err.message ?? String(err)}` : ""}`));
        }
      });
    });
  // The host must read `viewers` and send on `host`; a viewer must read `host` (it may only be allowed to SEND on `viewers`).
  if (role === "host") await Promise.all([join(host), join(viewers)]);
  else { await join(host); await join(viewers).catch(() => undefined); }

  return {
    bus: {
      send: (ch, msg) => void (ch === "host" ? host : viewers).send({ type: "broadcast", event: "m", payload: msg }),
      on: (ch, fn) => { handlers[ch].push(fn); },
    },
    close: () => { void supabase.removeChannel(host); void supabase.removeChannel(viewers); },
  };
}
