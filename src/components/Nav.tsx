"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";

const ICONS = {
  home: "M3 11.5L12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-8.5z",
  explore: "M11 4a7 7 0 1 0 4.2 12.6l4.1 4.1 1.4-1.4-4.1-4.1A7 7 0 0 0 11 4zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10z",
  rate: "M12 2.5l2.94 6.1 6.56.9-4.8 4.6 1.2 6.6L12 17.5 6.1 20.7l1.2-6.6-4.8-4.6 6.56-.9L12 2.5z",
  profile: "M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z",
};

const LINKS = [
  { href: "/", label: "Home", icon: ICONS.home },
  { href: "/explore", label: "Explore", icon: ICONS.explore },
  { href: "/rate", label: "Rate", icon: ICONS.rate },
  { href: "/profile", label: "Profile", icon: ICONS.profile },
];

const active = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

export function TopBar({ isAdmin, loggedIn }: { isAdmin: boolean; loggedIn: boolean }) {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-cream/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
        <Link href="/" aria-label="BU Craves home"><Logo /></Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={active(path, l.href) ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${active(path, l.href) ? "bg-ink text-white" : "text-ink/70 hover:bg-white"}`}>
              {l.label}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/admin" className={`rounded-full px-4 py-2 text-sm font-semibold ${path.startsWith("/admin") ? "bg-ink text-white" : "text-brand hover:bg-white"}`}>Admin</Link>
          )}
        </nav>
        {!loggedIn && (
          <Link href="/login" className="btn btn-primary !min-h-10 !px-4 text-sm md:ml-2">Log in</Link>
        )}
      </div>
    </header>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {LINKS.map((l) => {
          const on = active(path, l.href);
          return (
            <li key={l.href}>
              <Link href={l.href} aria-current={on ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${on ? "text-brand" : "text-ink/55"}`}>
                {l.label === "Rate" ? (
                  <span className={`-mt-6 flex h-12 w-12 items-center justify-center rounded-full shadow-lift ${on ? "bg-brand-dark" : "bg-brand"} text-white`}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={l.icon} /></svg>
                  </span>
                ) : (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={l.icon} /></svg>
                )}
                <span>{l.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
