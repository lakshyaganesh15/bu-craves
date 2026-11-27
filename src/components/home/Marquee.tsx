import { PixelSprite, type SpriteName } from "@/components/pixel/PixelSprite";

const ITEMS: { text: string; icon: SpriteName }[] = [
  { text: "Eat. Rate. Repeat.", icon: "burger" },
  { text: "Made for Bennett", icon: "coffee" },
  { text: "Real students. Real reviews.", icon: "pizza" },
  { text: "Eat. Rate. Repeat.", icon: "momos" },
  { text: "Made for Bennett", icon: "noodles" },
  { text: "Real students. Real reviews.", icon: "samosa" },
];

/** Slow horizontal text strip with pixel-art food between the phrases. Pure CSS loop, paused while off screen. */
export function Marquee() {
  const group = (k: string) => (
    <div key={k} className="flex shrink-0 items-center gap-8 pr-8" aria-hidden={k !== "a"}>
      {ITEMS.map((it, i) => (
        <span key={i} className="flex items-center gap-8">
          <span className="font-display whitespace-nowrap text-[clamp(1.5rem,3.4vw,2.5rem)] font-semibold uppercase tracking-[-0.01em]">{it.text}</span>
          <span className="px-bob" style={{ animationDelay: `${i * 0.25}s` }}><PixelSprite name={it.icon} size={3} /></span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="full-bleed overflow-hidden bg-star py-4 text-ink" data-ambient role="presentation">
      <div className="marquee-track" style={{ ["--dur" as string]: "70s" }}>{group("a")}{group("b")}</div>
    </div>
  );
}
