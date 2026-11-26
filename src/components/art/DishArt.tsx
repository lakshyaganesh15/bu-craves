import type { ReactNode } from "react";

export type ArtKey = "biryani" | "thali" | "dal" | "rice" | "roti" | "sabzi" | "dosa" | "noodles" | "roll" | "plate";

export function artKey(category: string, name = ""): ArtKey {
  const s = `${category} ${name}`.toLowerCase();
  if (s.includes("biryani")) return "biryani";
  if (s.includes("thali")) return "thali";
  if (s.includes("dal")) return "dal";
  if (s.includes("rice")) return "rice";
  if (s.includes("roti") || s.includes("naan") || s.includes("paratha")) return "roti";
  if (s.includes("roll") || s.includes("kathi")) return "roll";
  if (s.includes("noodle") || s.includes("chinese") || s.includes("manchurian")) return "noodles";
  if (s.includes("dosa") || s.includes("idli") || s.includes("south")) return "dosa";
  if (s.includes("sabzi") || s.includes("paneer") || s.includes("curry")) return "sabzi";
  return "plate";
}

const BG: Record<ArtKey, [string, string]> = {
  biryani: ["#FFE7B8", "#FFD08A"], thali: ["#E4F3EA", "#BFE3CE"], dal: ["#FFF0C2", "#FFDD87"], rice: ["#F4ECE0", "#E7D9C3"],
  roti: ["#FBE9D2", "#F3CFA3"], sabzi: ["#FFE1D2", "#FFC3A6"], dosa: ["#FFEBC9", "#FFD494"], noodles: ["#FFE4D6", "#FFC8B0"],
  roll: ["#FFEFD6", "#FFDCA8"], plate: ["#F3ECE3", "#E5D9CB"],
};

const Bowl = ({ cx = 60, cy = 62, r = 38, fill, inner }: { cx?: number; cy?: number; r?: number; fill: string; inner?: ReactNode }) => (
  <g>
    <circle cx={cx} cy={cy + 3} r={r} fill="#000" opacity=".1" />
    <circle cx={cx} cy={cy} r={r} fill="#D5D9DC" /><circle cx={cx} cy={cy} r={r - 4} fill="#EEF0F1" />
    <circle cx={cx} cy={cy} r={r - 9} fill={fill} />{inner}
  </g>
);

const ART: Record<ArtKey, ReactNode> = {
  biryani: (
    <g>
      <circle cx="60" cy="64" r="44" fill="#000" opacity=".1" />
      <circle cx="60" cy="60" r="44" fill="#C8923A" /><circle cx="60" cy="60" r="38" fill="#8A5A1C" /><circle cx="60" cy="60" r="35" fill="#F5D56E" />
      {[[40, 44], [70, 38], [82, 58], [52, 74], [34, 62], [72, 78], [58, 52], [46, 56], [66, 66]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="5" ry="1.8" fill={i % 3 ? "#FFF6CF" : "#E89A33"} transform={`rotate(${i * 37} ${x} ${y})`} />
      ))}
      {[[50, 50], [70, 56], [58, 72]].map(([x, y], i) => (
        <g key={i} transform={`rotate(${i * 50} ${x} ${y})`}><ellipse cx={x} cy={y} rx="11" ry="7" fill="#8C4A1F" /><ellipse cx={x - 2} cy={y - 2} rx="8" ry="4.5" fill="#B4672C" /></g>
      ))}
      {[[44, 66], [76, 46], [62, 40], [80, 70]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q5 -7 11 0 q-5 7 -11 0z`} fill="#2F8F46" />)}
    </g>
  ),
  thali: (
    <g>
      <circle cx="60" cy="64" r="46" fill="#000" opacity=".1" />
      <circle cx="60" cy="60" r="46" fill="#C9CCCE" /><circle cx="60" cy="60" r="42" fill="#EEF0F1" />
      <circle cx="42" cy="42" r="13" fill="#D5D9DC" /><circle cx="42" cy="42" r="10" fill="#E0A12E" />
      <circle cx="78" cy="42" r="13" fill="#D5D9DC" /><circle cx="78" cy="42" r="10" fill="#D24F1F" />
      <rect x="74" y="38" width="4" height="4" rx="1" fill="#F6E3B4" /><rect x="79" y="42" width="4" height="4" rx="1" fill="#F6E3B4" />
      <circle cx="40" cy="78" r="12" fill="#D5D9DC" /><circle cx="40" cy="78" r="9" fill="#B8481C" />
      <ellipse cx="76" cy="78" rx="17" ry="13" fill="#fff" /><circle cx="60" cy="60" r="11" fill="#E8BE78" /><circle cx="57" cy="58" r="1.6" fill="#B9843C" /><circle cx="63" cy="63" r="1.4" fill="#B9843C" />
    </g>
  ),
  dal: <Bowl fill="#E7B02E" inner={<g><circle cx="60" cy="62" r="20" fill="#F4C84F" /><path d="M46 60q14 -12 28 0" stroke="#D24F1F" strokeWidth="3" fill="none" strokeLinecap="round" /><circle cx="52" cy="68" r="2" fill="#3F8F3F" /><circle cx="68" cy="66" r="2" fill="#3F8F3F" /></g>} />,
  rice: (
    <g>
      <Bowl fill="#F7F4EC" inner={<g><path d="M34 62q26 -34 52 0z" fill="#fff" />{[[48, 56], [58, 50], [66, 58], [54, 60], [72, 62], [44, 62]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="4" ry="1.5" fill="#EDE7D6" transform={`rotate(${i * 30} ${x} ${y})`} />)}</g>} />
      <path d="M50 22q-4 6 0 11M60 20q-4 6 0 11M70 22q-4 6 0 11" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity=".9" />
    </g>
  ),
  roti: (
    <g>
      {[[64, 70, 36], [58, 62, 36], [54, 52, 36]].map(([x, y, r], i) => (
        <g key={i}><circle cx={x} cy={y + 3} r={r} fill="#000" opacity=".08" /><circle cx={x} cy={y} r={r} fill={["#D9A25D", "#E3B070", "#ECBF80"][i]} />
          {[[-12, -8], [8, 10], [-4, 12], [14, -12]].map(([dx, dy], j) => <circle key={j} cx={x + dx} cy={y + dy} r="3.2" fill="#A86A2A" opacity=".55" />)}</g>
      ))}
    </g>
  ),
  sabzi: <Bowl fill="#C44A1C" inner={<g><circle cx="60" cy="62" r="20" fill="#DE6A2C" />{[[50, 56], [62, 52], [68, 64], [54, 68], [60, 60]].map(([x, y], i) => <rect key={i} x={x - 4} y={y - 4} width="8" height="8" rx="2" fill="#F8E7BD" transform={`rotate(${i * 20} ${x} ${y})`} />)}<circle cx="72" cy="54" r="2" fill="#3F8F3F" /><circle cx="48" cy="70" r="2" fill="#3F8F3F" /></g>} />,
  dosa: (
    <g>
      <g transform="rotate(-14 60 60)"><path d="M10 62C28 36 80 34 110 54c4 3 4 9 0 12C80 86 28 86 10 62z" fill="#000" opacity=".1" transform="translate(0 4)" /><path d="M10 62C28 36 80 34 110 54c4 3 4 9 0 12C80 86 28 86 10 62z" fill="#E3963A" /><path d="M16 62C32 42 78 40 104 56c2 2 2 5 0 7C78 80 32 80 16 62z" fill="#F0B45A" opacity=".8" />{[[40, 56], [60, 52], [80, 60], [52, 68], [70, 66]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.4" fill="#9A5A1B" opacity=".4" />)}</g>
      <circle cx="26" cy="96" r="12" fill="#fff" /><circle cx="26" cy="96" r="8" fill="#D4531E" /><circle cx="96" cy="26" r="12" fill="#fff" /><circle cx="96" cy="26" r="8" fill="#F6F0E4" />
    </g>
  ),
  noodles: (
    <g>
      <Bowl fill="#E8B05A" inner={<g>{[44, 52, 60, 68, 76].map((x, i) => <path key={i} d={`M${x} 46q-8 8 0 14t0 14q-6 5 0 8`} stroke={i % 2 ? "#F4CC7A" : "#E6AB4A"} strokeWidth="3.5" fill="none" strokeLinecap="round" />)}<circle cx="50" cy="56" r="3" fill="#D24F1F" /><circle cx="70" cy="66" r="3" fill="#3F8F3F" /><circle cx="62" cy="52" r="2.5" fill="#E0481E" /></g>} />
      <path d="M78 18L96 56M86 16L102 52" stroke="#8A5A1C" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  roll: (
    <g>
      {[[60, 44], [56, 76]].map(([x, y], i) => (
        <g key={i} transform={`rotate(-14 ${x} ${y})`}>
          <rect x={x - 42} y={y - 15} width="84" height="30" rx="15" fill="#000" opacity=".1" transform="translate(0 4)" />
          <rect x={x - 42} y={y - 15} width="84" height="30" rx="15" fill="#E7BF79" /><path d={`M${x - 40} ${y - 4}q42 -12 80 0`} stroke="#CF9A4A" strokeWidth="3" fill="none" opacity=".7" />
          <ellipse cx={x + 42} cy={y} rx="9" ry="14" fill="#C98C3D" /><ellipse cx={x + 42} cy={y} rx="6" ry="10" fill={i ? "#A64A1F" : "#C9582A"} />
          <ellipse cx={x + 41} cy={y - 3} rx="4" ry="1.6" fill="#9B2F66" /><ellipse cx={x + 43} cy={y + 3} rx="4" ry="1.6" fill="#9B2F66" />
        </g>
      ))}
    </g>
  ),
  plate: (
    <g>
      <circle cx="60" cy="64" r="40" fill="#000" opacity=".08" /><circle cx="60" cy="60" r="40" fill="#E1DDD6" /><circle cx="60" cy="60" r="31" fill="#fff" />
      <path d="M18 34v22a4 4 0 0 0 8 0V34M22 34v54M102 34c-7 4-9 12-9 22 0 6 4 9 9 9V34zM102 65v23" stroke="#B9B2A6" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  ),
};

/** Friendly illustrated tile for a dish. Pure SVG: no network, no stock photos. */
export function DishArt({ category, name, className = "", rounded = "rounded-2xl" }: { category: string; name?: string; className?: string; rounded?: string }) {
  const k = artKey(category, name);
  const [a, b] = BG[k];
  return (
    <span className={`relative inline-flex shrink-0 overflow-hidden ${rounded} ${className}`} style={{ background: `linear-gradient(145deg, ${a}, ${b})` }} aria-hidden="true">
      <svg viewBox="0 0 120 120" className="h-full w-full">{ART[k]}</svg>
    </span>
  );
}
