import { PixelSprite, type SpriteName } from "./PixelSprite";

/** Rating reaction (1-5) drawn in pixel art. Replaces emoji faces. */
export function PixelFace({ value, size = 4 }: { value: number; size?: number }) {
  const n = Math.min(5, Math.max(1, Math.round(value || 3)));
  return <PixelSprite name={`face${n}` as SpriteName} size={size} />;
}
