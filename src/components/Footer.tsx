import Link from "next/link";
import { Logo } from "./Logo";
import { PixelSprite, CoffeeScene } from "./pixel/PixelSprite";

export function Footer() {
  return (
    <footer className="mt-16 overflow-hidden bg-ink text-cream" data-ambient>
      <div className="mx-auto max-w-6xl px-4 pb-28 pt-14 md:pb-14">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <h2 className="font-display max-w-4xl text-[clamp(2.5rem,9vw,6.5rem)] font-semibold leading-[0.95] tracking-[-0.04em]">
            Good food deserves <span className="font-serif text-brand">good feedback.</span>
          </h2>
          <div className="hidden items-end gap-4 md:flex" aria-hidden="true">
            <CoffeeScene size={5} />
            <span className="px-bob"><PixelSprite name="burger" size={5} /></span>
            <span className="px-float"><PixelSprite name="pizza" size={5} /></span>
          </div>
        </div>
        <div className="mt-12 grid gap-8 border-t border-cream/15 pt-8 sm:grid-cols-[1.2fr_1fr_1fr]">
          <div><Logo light /><p className="mt-3 max-w-xs text-sm text-cream/60">Student ratings for Bennett University&apos;s mess, food outlets and delivery restaurants.</p></div>
          <nav aria-label="Footer" className="grid gap-2 text-sm">
            <Link href="/explore" className="text-cream/80 hover:text-cream">Explore food</Link>
            <Link href="/rate" className="text-cream/80 hover:text-cream">Rate your meal</Link>
            <Link href="/profile" className="text-cream/80 hover:text-cream">My reviews</Link>
            <Link href="/about" className="text-cream/80 hover:text-cream">About BU Craves</Link>
            <Link href="/credits" className="text-cream/80 hover:text-cream">Photo credits</Link>
          </nav>
          <nav aria-label="Places" className="grid gap-2 text-sm">
            <Link href="/places?type=mess" className="text-cream/80 hover:text-cream">Campus mess</Link>
            <Link href="/places?type=food_point" className="text-cream/80 hover:text-cream">Campus food outlets</Link>
            <Link href="/places?type=restaurant" className="text-cream/80 hover:text-cream">Outside restaurants</Link>
            <Link href="/nearby" className="text-cream/80 hover:text-cream">Compare nearby restaurants</Link>
          </nav>
        </div>
        <p className="mt-10 text-xs text-cream/40">Made by students, for Bennett University. Ratings are anonymous and come only from real students.</p>
      </div>
    </footer>
  );
}
