import data from "@/lib/sprites.json";

export type SpriteName = keyof typeof data.sprites;
const PAL = data.palette as Record<string, string>;

/** Renders one pixel-art sprite as crisp SVG rects (merged horizontal runs keep the DOM tiny). `size` = screen px per sprite pixel. */
export function PixelSprite({ name, size = 4, className = "", label }: { name: SpriteName; size?: number; className?: string; label?: string }) {
  const sp = data.sprites[name];
  const rects: { x: number; y: number; w: number; c: string }[] = [];
  sp.rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === ".") { x++; continue; }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      rects.push({ x, y, w, c: PAL[ch] });
      x += w;
    }
  });
  return (
    <svg viewBox={`0 0 ${sp.w} ${sp.rows.length}`} width={sp.w * size} height={sp.rows.length * size} shapeRendering="crispEdges"
      className={`px ${className}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {rects.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />)}
    </svg>
  );
}

/** Rising pixel steam above something hot. Position it inside a `relative` box. */
export function PixelSteam({ left = "50%", className = "" }: { left?: string; className?: string }) {
  return (
    <span className={`pointer-events-none absolute -top-1 ${className}`} style={{ left }} aria-hidden="true" data-ambient>
      {[0, 1, 2].map((i) => <i key={i} className="px-steam" style={{ left: i * 10 - 10, animationDelay: `${i * 0.7}s` }} />)}
    </span>
  );
}

/** A hot cup with steam. */
export function CoffeeScene({ size = 5, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`relative inline-block ${className}`} data-ambient>
      <PixelSteam left="38%" />
      <PixelSprite name="coffee" size={size} />
    </span>
  );
}

/** Chef flipping an egg in a pan: loops quietly, e.g. for loading and empty states. */
export function ChefFlipping({ size = 5, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`relative inline-block ${className}`} style={{ width: 30 * size, height: 26 * size }} data-ambient aria-hidden="true">
      <span className="absolute" style={{ left: 0, top: 11 * size }}><PixelSprite name="chef" size={size} /></span>
      <span className="px-pan absolute" style={{ left: 15 * size, top: 22 * size }}><span className="block" style={{ transform: "scaleX(-1)" }}><PixelSprite name="pan" size={size} /></span></span>
      <span className="px-flip absolute" style={{ left: 19 * size, top: 17 * size }}><PixelSprite name="egg" size={Math.max(2, size - 2)} /></span>
    </span>
  );
}

/** Chef jumping with confetti: the success moment after a review. */
export function ChefCelebrate({ size = 5, className = "" }: { size?: number; className?: string }) {
  const bits = [["#D94F30", -46, -40], ["#F2BF55", 40, -52], ["#52613B", -30, -64], ["#F2BF55", 58, -22], ["#D94F30", 24, -70], ["#52613B", -58, -18]] as const;
  return (
    <span className={`relative inline-block ${className}`} style={{ width: 20 * size, height: 26 * size }} aria-hidden="true">
      <span className="px-jump absolute left-0 top-[8px]"><PixelSprite name="chef" size={size} /></span>
      {bits.map(([c, dx, dy], i) => (
        <i key={i} className="absolute left-1/2 top-4 block h-2 w-2" style={{ background: c, ["--dx" as string]: `${dx}px`, ["--dy" as string]: `${dy}px`, animation: `px-confetti 1.2s steps(8) ${i * 0.12}s infinite` }} />
      ))}
    </span>
  );
}
