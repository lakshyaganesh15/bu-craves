# Kitchen view (demo)

A section on an outlet's page, "See how your food is prepared", with a DEMO badge and a permission notice. Two parts:

1. **Recorded clip.** Put a short MP4 (15-20 s, no audio, faces blurred or not shown) at `public/kitchen/demo.mp4`
   (optional poster: `public/kitchen/demo-poster.jpg`). Outlets are listed in `src/lib/kitchen.ts` (`KITCHEN_FEEDS`); add one line per outlet.
2. **Live phone camera (demo).** The outlet's manager opens `/kitchen/live` on a phone (link on their dashboard), allows the camera and presses
   **Go live**. Logged-in students see the picture on the outlet page while the manager is live. The video goes phone -> viewer directly (WebRTC);
   Supabase Realtime only carries the small connection-setup messages. **Nothing is recorded or stored.**

## One-time setup for the live demo
Run `supabase/kitchen_realtime.sql` in the Supabase SQL editor (after `schema.sql`). It lets any logged-in user listen, but only that outlet's
manager (or an admin) send on `kitchen:<slug>:host`, so nobody else can spoof the feed.

## Limits (be honest in the demo)
- Direct phone-to-viewer video works best on the same Wi-Fi; some college/mobile networks block it (no TURN relay is configured).
- Up to 8 viewers per broadcast (peer to peer).
- This is not a real CCTV integration. A real kitchen camera needs the written permission of the concerned authorities and the kitchen team,
  a safe relay (never expose the recorder or its password), face blurring and no audio.
- Test the connection logic with `npm run test:rtc` (Chromium with a fake camera).
