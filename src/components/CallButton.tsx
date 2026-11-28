import { IconArrow } from "./art/icons";

/** For a restaurant without a listing link: a button that calls its phone number. */
export function CallButton({ phone, name, size = "md" }: { phone: string; name: string; size?: "sm" | "md" }) {
  const pad = size === "sm" ? "px-4 py-2 text-sm" : "px-6 py-3 text-base";
  return (
    <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} aria-label={`Call ${name} on ${phone}`}
      className={`group inline-flex items-center justify-center gap-2 rounded-full bg-ink ${pad} font-bold text-cream shadow-[0_6px_16px_-6px_rgba(34,32,28,0.6)] transition hover:-translate-y-0.5 hover:brightness-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink`}>
      Call {phone}
      <IconArrow size={size === "sm" ? 15 : 18} className="-rotate-45 transition-transform group-hover:translate-x-0.5" />
    </a>
  );
}
