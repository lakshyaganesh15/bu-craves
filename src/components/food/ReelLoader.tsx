import { REEL_SLOTS, slotPhoto } from "@/lib/craving";

/** "Looking through the menus": three small slot-machine reels of real dishes. Pure CSS, only mounted while the AI is thinking. */
export function ReelLoader() {
  return (
    <div className="flex items-center gap-2" aria-hidden="true">
      {REEL_SLOTS.map((slots, r) => {
        const imgs = [...slots, slots[0]].map((s) => slotPhoto(s, "portrait")).filter(Boolean) as { src: string }[];
        return (
          <div key={r} className="reel">
            <div className="reel-strip" style={{ ["--t" as string]: `${0.8 + r * 0.17}s` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {imgs.map((im, i) => <img key={i} src={im.src} alt="" width={72} height={72} decoding="async" />)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
