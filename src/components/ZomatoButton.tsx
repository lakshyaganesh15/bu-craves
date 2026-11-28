import { IconArrow } from "./art/icons";

/** The restaurant's own Zomato page, opened in a new tab. A plain text button: BU Craves is not affiliated with Zomato. */
export function ZomatoButton({ url, name, size = "md", label = "View on Zomato" }: { url: string; name: string; size?: "sm" | "md"; label?: string }) {
  const pad = size === "sm" ? "px-4 py-2 text-sm" : "px-6 py-3 text-base";
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${label}: ${name} (opens Zomato in a new tab)`}
      className={`btn-shine group inline-flex items-center justify-center gap-2 rounded-full bg-[#E23744] ${pad} font-bold text-white shadow-[0_6px_16px_-6px_rgba(226,55,68,0.7)] transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E23744]`}>
      {label}
      <IconArrow size={size === "sm" ? 15 : 18} className="-rotate-45 transition-transform group-hover:translate-x-0.5" />
    </a>
  );
}
