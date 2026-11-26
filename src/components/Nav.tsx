"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { IconCompass, IconHome, IconStar, IconUser } from "./art/icons";

const LINKS = [
  { href: "/", label: "Home", Icon: IconHome },
  { href: "/explore", label: "Explore", Icon: IconCompass },
  { href: "/rate", label: "Rate", Icon: IconStar },
  { href: "/profile", label: "Profile", Icon: IconUser },
];
const active = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

export function TopBar({ isAdmin, loggedIn, initial }: { isAdmin: boolean; loggedIn: boolean; initial: string }) {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-cream/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label="BU Craves home"><Logo /></Link>
        <nav className="hidden items-center gap-1 rounded-full border border-line bg-white/80 p-1 shadow-sm md:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={active(path, l.href) ? "page" : undefined}
              className={`rounded-full px-5 py-2 text-sm font-bold transition ${active(path, l.href) ? "bg-ink text-white shadow" : "text-ink/65 hover:bg-brand-50 hover:text-ink"}`}>
              {l.label}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/admin" className={`rounded-full px-5 py-2 text-sm font-bold transition ${path.startsWith("/admin") ? "bg-brand text-white" : "text-brand hover:bg-brand-50"}`}>Admin</Link>
          )}
        </nav>
        {loggedIn ? (
          <Link href="/profile" aria-label="My profile" className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-700 font-display text-lg font-bold text-white shadow-lift">{initial}</Link>
        ) : (
          <Link href="/login" className="btn btn-primary !min-h-10 !px-5 text-sm">Log in</Link>
        )}
      </div>
    </header>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-3 bottom-3 z-50 pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="glass mx-auto grid max-w-md grid-cols-4 items-end rounded-[1.75rem] px-2 shadow-float">
        {LINKS.map(({ href, label, Icon }) => {
          const on = active(path, href);
          const center = label === "Rate";
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? "page" : undefined}
                className={`relative flex min-h-[3.9rem] flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition ${on ? "text-brand" : "text-ink/50"}`}>
                {center ? (
                  <span className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-[#f2704a] to-brand-600 text-white shadow-lift ring-4 ring-cream">
                    <Icon size={26} />
                  </span>
                ) : (
                  <Icon size={23} strokeWidth={on ? 2.5 : 2} />
                )}
                <span className={center ? "-mt-0.5" : ""}>{label}</span>
                {on && !center && <span className="absolute bottom-1 h-1 w-1 rounded-full bg-brand" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
