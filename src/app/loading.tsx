import { ChefFlipping } from "@/components/pixel/PixelSprite";

export default function Loading() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4" role="status" aria-label="Loading">
      <ChefFlipping size={4} />
      <p className="text-sm text-ink/55">Plating it up</p>
    </div>
  );
}
