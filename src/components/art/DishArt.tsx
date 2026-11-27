import type { ReactNode } from "react";

export type ArtKey = "biryani" | "thali" | "dal" | "rice" | "roti" | "sabzi" | "dosa" | "noodles" | "roll" | "plate"
  | "momos" | "burger" | "sandwich" | "pasta" | "drink" | "dessert" | "soup" | "tandoori" | "snack";

export function artKey(category: string, name = ""): ArtKey {
  const s = `${category} ${name}`.toLowerCase();
  const has = (re: RegExp) => re.test(s);
  if (has(/biryani/)) return "biryani";
  if (has(/momo|dimsum/)) return "momos";
  if (has(/thali|combo|meal|platter/)) return "thali";
  if (has(/burger/)) return "burger";
  if (has(/sandwich|toast|\bsubs?\b/)) return "sandwich";
  if (has(/pasta/)) return "pasta";
  if (has(/noodle|chinese|manchurian|fried rice/)) return "noodles";
  if (has(/roll|wrap|kathi/)) return "roll";
  if (has(/dosa|idli|uttapam|vada|south/)) return "dosa";
  if (has(/main course|korma|lababdar|makhani|masala|curry|sabzi|paneer|bhaji|bhaaji/) && !has(/roti|naan|paratha|parantha/)) return "sabzi";
  if (has(/roti|naan|paratha|parantha|kulcha|bhature|bhatura|chapati/)) return "roti";
  if (has(/tandoori|tikka|kebab|kabab|tangdi|tangri|chaap|chap\b|wings|lollypop|lollipop/)) return "tandoori";
  if (has(/soup/)) return "soup";
  if (has(/cake|pastr|dessert|halwa|jamun|waffle|brownie|kulfi|falooda|muffin|pudding|donut|kheer|jalebi|rasgulla|tukda|softy|cream roll/)) return "dessert";
  if (has(/shake|coffee|\bchai\b|\btea\b|juice|mojito|mocktail|lassi|soda|drink|lemon|frappe|beverage|water|cola|crusher|cooler|latte|mocha|cocktail|milk|hot chocolate|blue lagoon|panna|jaljeera|rooh|banta|khatta/)) return "drink";
  if (has(/\bdal\b|daal|rajma|chole|choley|chana|kadhi/)) return "dal";
  if (has(/rice|pulao/)) return "rice";
  if (has(/fries|samosa|patty|pakora|snack|crispy|wedges|corn|potato|kachori/)) return "snack";
  return "plate";
}

const BG: Record<ArtKey, [string, string]> = {
  biryani: ["#FFE7B8", "#FFD08A"], thali: ["#E4F3EA", "#BFE3CE"], dal: ["#FFF0C2", "#FFDD87"], rice: ["#F4ECE0", "#E7D9C3"],
  roti: ["#FBE9D2", "#F3CFA3"], sabzi: ["#FFE1D2", "#FFC3A6"], dosa: ["#FFEBC9", "#FFD494"], noodles: ["#FFE4D6", "#FFC8B0"],
  roll: ["#FFEFD6", "#FFDCA8"], plate: ["#F3ECE3", "#E5D9CB"],
  momos: ["#EAF1F8", "#C9DCEF"], burger: ["#FFE9C7", "#FFCB8A"], sandwich: ["#E8F4DC", "#C6E3A6"], pasta: ["#FFE3D6", "#FFC2A6"],
  drink: ["#FFE3EC", "#FFB9CF"], dessert: ["#F6E6F0", "#EBC3DC"], soup: ["#FFE9D2", "#FFC896"], tandoori: ["#FFE0D0", "#FFB89A"], snack: ["#FFF0C8", "#FFD97A"],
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

  momos: (
    <g>
      <circle cx="60" cy="64" r="44" fill="#000" opacity=".08" /><circle cx="60" cy="60" r="44" fill="#fff" /><circle cx="60" cy="60" r="36" fill="#F3F6FA" />
      {[[42, 50, -20], [74, 48, 20], [58, 72, 0], [86, 74, 35], [34, 78, -35]].map(([x, y, r], i) => (
        <g key={i} transform={`rotate(${r} ${x} ${y})`}><path d={`M${x - 15} ${y + 6} q15 -26 30 0 q-15 6 -30 0z`} fill="#FBF6EA" stroke="#E4D6B8" strokeWidth="1.5" />
          {[-8, -3, 2, 7].map((d) => <path key={d} d={`M${x + d} ${y - 8 + Math.abs(d) * 0.2} l2 7`} stroke="#E4D6B8" strokeWidth="1.2" />)}</g>
      ))}
      <circle cx="90" cy="34" r="9" fill="#E0481E" /><circle cx="90" cy="34" r="5" fill="#F1713E" />
    </g>
  ),
  burger: (
    <g>
      <ellipse cx="60" cy="100" rx="40" ry="6" fill="#000" opacity=".12" />
      <path d="M22 62q0-34 38-34t38 34z" fill="#E2A24B" /><path d="M22 62q0-34 38-34t38 34z" fill="#F0B861" opacity=".6" transform="translate(0 -2)" />
      {[[45, 44], [60, 38], [76, 44], [52, 52], [68, 52]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="3" ry="1.6" fill="#FFF3D1" transform={`rotate(${i * 30} ${x} ${y})`} />)}
      <path d="M18 66q8 8 14 0t14 0t14 0t14 0t14 0t14 0v4H18z" fill="#4FA23F" />
      <rect x="20" y="70" width="80" height="9" rx="4.5" fill="#6B3A1E" /><path d="M24 79h72l-8 7H32z" fill="#F5B93A" />
      <path d="M22 86h76q0 14-38 14T22 86z" fill="#D9963F" />
    </g>
  ),
  sandwich: (
    <g>
      <ellipse cx="60" cy="102" rx="42" ry="5" fill="#000" opacity=".1" />
      <g transform="rotate(-8 60 60)"><path d="M16 80L60 24l44 56z" fill="#E7C27A" /><path d="M22 76L60 30l38 46z" fill="#F4DB9E" />
        <path d="M20 80L60 30l40 50" fill="none" stroke="#4FA23F" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" opacity=".9" />
        <path d="M26 82L60 40l34 42" fill="none" stroke="#E24A33" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" opacity=".9" />
        <path d="M16 84h88v9H16z" fill="#D9A653" /><path d="M16 84h88" stroke="#B98438" strokeWidth="2" /></g>
    </g>
  ),
  pasta: <Bowl fill="#FBE9CF" inner={<g>{[44, 52, 60, 68, 76].map((x, i) => <path key={i} d={`M${x} 46q10 8 0 14t0 14`} stroke="#F7D28C" strokeWidth="5" fill="none" strokeLinecap="round" />)}<circle cx="56" cy="58" r="12" fill="#D6402A" opacity=".85" /><circle cx="70" cy="68" r="9" fill="#E65A3A" opacity=".85" /><path d="M54 52q6 -8 12 0q-6 6 -12 0z" fill="#3F8F46" /></g>} />,
  drink: (
    <g>
      <path d="M82 14l-8 34" stroke="#E24A6B" strokeWidth="4" strokeLinecap="round" />
      <path d="M34 34h52l-6 66a6 6 0 0 1-6 5H46a6 6 0 0 1-6-5z" fill="#fff" opacity=".85" stroke="#fff" strokeWidth="2" />
      <path d="M37 52h46l-4 48a5 5 0 0 1-5 4H46a5 5 0 0 1-5-4z" fill="#FF7A98" /><path d="M39 72h42l-2 28a5 5 0 0 1-5 4H46a5 5 0 0 1-5-4z" fill="#FFB347" />
      {[[50, 60], [64, 66], [56, 84], [70, 88]].map(([x, y], i) => <rect key={i} x={x - 6} y={y - 6} width="12" height="12" rx="3" fill="#fff" opacity=".45" transform={`rotate(${i * 20} ${x} ${y})`} />)}
      <circle cx="90" cy="36" r="13" fill="#9BD34A" /><circle cx="90" cy="36" r="9" fill="#C7EB74" /><path d="M90 27v18M81 36h18" stroke="#9BD34A" strokeWidth="1.5" />
    </g>
  ),
  dessert: (
    <g>
      <ellipse cx="60" cy="100" rx="42" ry="6" fill="#000" opacity=".1" />
      <path d="M18 92V56l84-18v54z" fill="#6B3A22" /><path d="M18 56l84-18v10L18 66z" fill="#F7E7C9" /><path d="M18 74l84-18v8L18 82z" fill="#F7E7C9" />
      <path d="M18 56l84-18 -10 -12 -74 20z" fill="#8A4A2C" /><path d="M18 92h84v6H18z" fill="#FFF3DE" />
      <circle cx="46" cy="42" r="8" fill="#D61F3C" /><circle cx="43" cy="39" r="2.5" fill="#fff" opacity=".6" /><path d="M46 34q4 -8 10 -10" stroke="#3F8F46" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </g>
  ),
  soup: (
    <g>
      <Bowl fill="#E8742E" inner={<g><circle cx="60" cy="62" r="20" fill="#F0883F" /><path d="M46 60q14 -10 28 0" stroke="#FFD7A8" strokeWidth="3" fill="none" strokeLinecap="round" /><rect x="52" y="56" width="7" height="7" rx="1.5" fill="#F3D9A4" transform="rotate(20 55 59)" /><rect x="64" y="64" width="7" height="7" rx="1.5" fill="#F3D9A4" transform="rotate(-15 67 67)" /></g>} />
      <path d="M50 22q-4 6 0 11M60 18q-4 6 0 11M70 22q-4 6 0 11" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity=".9" />
    </g>
  ),
  tandoori: (
    <g>
      <ellipse cx="60" cy="102" rx="44" ry="5" fill="#000" opacity=".1" />
      <path d="M12 38L108 74M12 70L108 34" stroke="#B7BDC2" strokeWidth="3.5" strokeLinecap="round" />
      {[[30, 44, 8], [48, 51, 8], [66, 57, 8], [84, 64, 8]].map(([x, y], i) => <rect key={i} x={x - 9} y={y - 9} width="18" height="18" rx="4" fill={["#D2461E", "#E0702E", "#C83A1A", "#E0702E"][i]} transform={`rotate(${i * 12} ${x} ${y})`} />)}
      {[[30, 64], [48, 57], [66, 51], [84, 44]].map(([x, y], i) => <rect key={i} x={x - 9} y={y - 9} width="18" height="18" rx="4" fill={["#E0702E", "#C83A1A", "#E0702E", "#D2461E"][i]} transform={`rotate(${-i * 12} ${x} ${y})`} opacity=".92" />)}
      <circle cx="96" cy="92" r="9" fill="#9BD34A" /><circle cx="96" cy="92" r="5.5" fill="#C7EB74" />
    </g>
  ),
  snack: (
    <g>
      <ellipse cx="60" cy="104" rx="30" ry="5" fill="#000" opacity=".12" />
      {[[40, 26, -12], [52, 20, -4], [64, 18, 2], [76, 22, 10], [86, 30, 16], [46, 32, -8], [72, 30, 6]].map(([x, y, r], i) => <rect key={i} x={x - 4} y={y} width="8" height="52" rx="3" fill={i % 2 ? "#F7CB52" : "#F2B93A"} transform={`rotate(${r} ${x} ${y + 40})`} />)}
      <path d="M30 56h60l-6 46a4 4 0 0 1-4 3H40a4 4 0 0 1-4-3z" fill="#D8362B" /><path d="M30 56h60l-1 8H31z" fill="#B82A22" />
      <circle cx="60" cy="82" r="9" fill="#FFE8A8" /><path d="M56 82h8M60 78v8" stroke="#D8362B" strokeWidth="2" />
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
