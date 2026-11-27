import type { PlaceType } from "@/lib/types";
import { IconCup, IconMess, IconScooter } from "./icons";

const PALETTES: [string, string][] = [
  ["#D94F30", "#F5B942"], ["#C94B24", "#F08A4B"], ["#B23D18", "#D94F30"], ["#D9822B", "#F5B942"], ["#E0562B", "#F28D5C"],
];
const GREENS: [string, string][] = [["#1B7A4B", "#5DBB8A"], ["#52613B", "#8ACB9E"]];
const DARKS: [string, string][] = [["#4A3426", "#E08A3A"], ["#5A2E22", "#E8643A"], ["#3B3A2A", "#C8962E"]];

const hash = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

export function placeGradient(name: string, type: PlaceType): [string, string] {
  const h = hash(name);
  const list = type === "mess" ? PALETTES : type === "food_point" ? GREENS : DARKS;
  return list[h % list.length];
}

/** Cover tile for a place: gradient by name, big soft icon by type. */
export function PlaceArt({ name, type, className = "" }: { name: string; type: PlaceType; className?: string }) {
  const [a, b] = placeGradient(name, type);
  const Icon = type === "mess" ? IconMess : type === "food_point" ? IconCup : IconScooter;
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden text-white ${className}`} style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} aria-hidden="true">
      <span className="absolute -right-[18%] -top-[18%] h-[70%] w-[70%] rounded-full bg-white/15" />
      <span className="absolute -bottom-[22%] -left-[10%] h-[60%] w-[60%] rounded-full bg-black/10" />
      <Icon size={28} className="relative h-1/2 w-1/2 opacity-95" strokeWidth={1.8} />
    </span>
  );
}
