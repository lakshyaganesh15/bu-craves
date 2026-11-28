"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Logo } from "./Logo";
import { IconCompass, IconHome, IconSpark, IconStar, IconUser } from "./art/icons";

const LINKS = [
  { href: "/", label: "Home", Icon: IconHome },
  { href: "/explore", label: "Explore", Icon: IconCompass },
  { href: "/rate", label: "Rate", Icon: IconStar },
  { href: "/ask", label: "Ask AI", Icon: IconSpark },
  { href: "/profile", label: "Profile", Icon: IconUser },
];
const active = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

export function TopBar({ isAdmin, isManager = false, loggedIn, initial }: { isAdmin: boolean; isManager?: boolean; loggedIn: boolean; initial: string }) {
  const path = usePathname();
  const links = [LINKS[0], { href: "/about", label: "About us", Icon: IconSpark }, ...LINKS.slice(1, 4), { href: "/nearby", label: "Nearby", Icon: IconCompass }, ...LINKS.slice(4), ...(isManager || isAdmin ? [{ href: "/manager", label: "My outlet", Icon: IconUser }] : []), ...(isAdmin ? [{ href: "/admin", label: "Admin", Icon: IconUser }] : [])];
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label="BU Craves home"><Logo animated /></Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((l) => {
            const on = active(path, l.href);
            return (
              <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined}
                className={`relative px-4 py-2 text-sm font-medium transition-colors ${on ? "text-ink" : "text-ink/60 hover:text-ink"}`}>
                {l.label}
                {on && <motion.span layoutId="nav-underline" className="absolute inset-x-4 -bottom-[17px] h-[2px] bg-brand" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              </Link>
            );
          })}
        </nav>
        {loggedIn ? (
          <Link href="/profile" aria-label="My profile" className="flex h-10 w-10 items-center justify-center rounded-lg bg-ink font-display text-lg font-semibold text-cream">{initial}</Link>
        ) : (
          <Link href="/login" className="btn btn-primary !min-h-10 !px-4 text-sm">Log in</Link>
        )}
      </div>
    </header>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {LINKS.map(({ href, label, Icon }) => {
          const on = active(path, href);
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? "page" : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${on ? "text-ink" : "text-ink/50"}`}>
                {on && <motion.span layoutId="tab-bar" className="absolute inset-x-6 top-0 h-[2px] bg-brand" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                <Icon size={22} strokeWidth={on ? 2.2 : 1.7} className={on ? "text-brand" : ""} />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
