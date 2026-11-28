import { slotPhoto } from "@/lib/craving";

// left %, top %, size px, photo slot, seconds per cycle, delay seconds. Spread over the whole page, mostly at the sides.
const ITEMS: [number, number, number, string, number, number][] = [
  [1, 10, 220, "04", 20, 0], [76, 6, 190, "01", 22, 3], [86, 36, 240, "52", 24, 7], [3, 44, 210, "47", 21, 11],
  [70, 64, 200, "39", 23, 5], [14, 76, 230, "07", 25, 9], [44, 88, 190, "33", 22, 14], [90, 80, 170, "03", 26, 17],
];

/**
 * Soft food photos that drift and fade in and out behind the page (light, never dark, text stays easy to read).
 * Fixed behind the content; decorative only. Phones show fewer; reduced motion shows them still and very faint.
 */
export function FoodBackdrop({ photos }: { photos?: string[] }) {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true" data-ambient>
      {ITEMS.map(([x, y, s, slot, t, d], i) => {
        // With `photos` (e.g. a cuisine), only those pictures are used, repeated around the page; otherwise the default mix.
        const p = photos?.length ? { src: photos[i % photos.length] } : slotPhoto(slot, "portrait");
        if (!p) return null;
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={`${slot}-${p.src}`} src={p.src} alt="" width={s} height={s} loading="lazy" decoding="async" fetchPriority="low"
            className={`bg-food absolute rounded-full object-cover ${i > 4 ? "hidden sm:block" : ""}`}
            style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, ["--t" as string]: `${t}s`, ["--d" as string]: `${d}s` }} />
        );
      })}
    </div>
  );
}
