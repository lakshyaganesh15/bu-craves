import { PixelSprite } from "./pixel/PixelSprite";

export function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-[1.3rem] font-semibold tracking-tight ${className}`}>
      <PixelSprite name="coffee" size={2} />
      <span className={light ? "text-cream" : ""}>BU <span className="text-brand">Craves</span></span>
    </span>
  );
}
