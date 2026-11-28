import Link from "next/link";
import { getCampusPulse } from "@/lib/queries";
import { CountUp } from "@/components/home/CountUp";
import { SplitReveal } from "@/components/home/SplitReveal";
import { MagneticLink } from "@/components/home/MagneticLink";
import { PixelSprite, type SpriteName } from "@/components/pixel/PixelSprite";
import { IconArrow, IconCheck, IconCompass, IconFlag, IconHeart, IconSearch, IconSpark, IconStar, IconUser } from "@/components/art/icons";
import { BillShowcase } from "@/components/about/BillShowcase";
import { Reveal, ScrollWords, SpotCard, Stagger, StaggerItem, StepLine } from "@/components/about/AboutParts";

export const metadata = {
  title: "About us",
  description: "Why BU Craves exists and everything it does: ratings, today's mess menu, nearby restaurants, Ask Food AI, outlet dashboards, counter billing with review QR slips, meal planning, a live crowd meter and the kitchen view.",
};

type Icon = typeof IconStar;
const FEATURES: { Icon: Icon; tag: string; title: string; text: string }[] = [
  { Icon: IconStar, tag: "Students", title: "Rate in 10 seconds", text: "Stars, a couple of tags, one line if you like. Done before the chai cools." },
  { Icon: IconFlag, tag: "Students", title: "Today's mess menu", text: "Gobble Mess shows only what is served today, split into breakfast, lunch, snacks and dinner. Rate a meal once it starts, until the day ends." },
  { Icon: IconHeart, tag: "Students", title: "Compare the same dish", text: "Biryani across restaurants? Food and delivery ratings side by side, never blended into one fake number." },
  { Icon: IconCompass, tag: "Students", title: "Nearby restaurants", text: "Pick a cuisine, see who delivers, and jump straight to their Zomato page or give them a call." },
  { Icon: IconSpark, tag: "Students", title: "Ask Food AI", text: "Tell it what you crave: “spicy veg lunch under ₹150”. It suggests real dishes from real menus." },
  { Icon: IconSearch, tag: "Kitchens", title: "Reports for kitchens", text: "Every outlet gets anonymous feedback, its top complaints and an AI summary that sticks to the numbers." },
  { Icon: IconUser, tag: "Kitchens", title: "A login for every outlet", text: "Each manager edits their own menu and reads their own feedback. Nothing else, nobody else's." },
  { Icon: IconFlag, tag: "Students", title: "Plan your meals", text: "Tell the mess if you'll eat or skip a meal. Kitchens cook the right amount, so less food is wasted." },
  { Icon: IconCompass, tag: "Students", title: "Live crowd meter", text: "Quiet, busy or packed? See how crowded an outlet is, the expected wait, and when it takes orders again. Managers post it themselves." },
  { Icon: IconHeart, tag: "Trust", title: "You said, we did", text: "Managers publish what students complained about and exactly what they changed. They can also reply to any review, publicly and kindly, while the student stays anonymous." },
  { Icon: IconSearch, tag: "Students", title: "Filter by outlet and budget", text: "Pick one outlet, one dish type and a budget like “under ₹100”. B2B drinks under ₹100 take three taps." },
  { Icon: IconFlag, tag: "Students", title: "Now serving", text: "The home page shows which meal is being served right now, what is next and in how many minutes." },
  { Icon: IconHeart, tag: "Students", title: "Share with friends", text: "One tap sends a dish or outlet to WhatsApp with its rating, so the group chat decides where to eat." },
  { Icon: IconCheck, tag: "Kitchens", title: "Counter billing + QR slips", text: "Tap the order, print a 5 × 5 cm slip with a review QR, and see how many of each dish sold today." },
  { Icon: IconFlag, tag: "Trust", title: "Kitchen view", text: "A demo window into how food is prepared: live from a phone camera, only with permission, faces blurred, never recorded." },
  { Icon: IconCheck, tag: "Trust", title: "Honest by design", text: "Bennett emails only, anonymous reviews, three reviews before a rating counts, and managers can't rate themselves." },
];
const PROBLEMS: { n: string; problem: string; fix: string; text: string; who: string }[] = [
  { n: "01", problem: "Is there a queue right now?", fix: "Live crowd meter + wait time", text: "Students report Quiet to Packed. Managers post the official crowd, the expected wait in minutes and the time they take new orders again.", who: "Students and managers" },
  { n: "02", problem: "Food gets cooked, then wasted.", fix: "Meal planner + headcount", text: "Students mark each mess meal as eating or skipping. The kitchen sees counts for today and tomorrow, never names, and cooks the right amount.", who: "Mess students and kitchens" },
  { n: "03", problem: "Complaints vanish into thin air.", fix: "Replies + You said, we did", text: "Managers reply publicly to any review and post what they changed because of feedback. Students see that speaking up works.", who: "Everyone" },
  { n: "04", problem: "Billing and feedback never meet.", fix: "Counter billing + review QR", text: "Tap the order, print a 5 × 5 cm slip, and the QR on it opens the rating page for that outlet. Every bill counts the dish, so sales are tracked too.", who: "Outlet counters" },
];
const TICKER = ["Rate in 10 seconds", "Today's mess menu", "Ask Food AI", "Nearby restaurants", "Kitchen view", "Counter billing", "Plan your meals", "Now serving", "Budget filter", "Share on WhatsApp", "Live crowd meter", "You said, we did", "Outlet dashboards", "Honest by design", "Made by students"];
const STEPS = [
  { n: "01", t: "Pick the meal", d: "Choose where you ate and what you had. On the mess, you'll see only today's dishes, in the meal they were served." },
  { n: "02", t: "Tap, tag, done", d: "Give stars, add a tag like “served cold” or “great value”, and a line if you want. Ten seconds." },
  { n: "03", t: "Kitchens listen", d: "Managers see the patterns, not the people. Fixes become specific, and the next meal gets better." },
];
const HABITS = [
  "Rate what you actually ate.", "Be specific and kind. “The dal was cold” beats “worst ever”.", "Praise what is good. Kitchens need to hear it too.",
  "Use “Never make this again” sparingly. It's a suggestion, nothing is removed.", "Report unfair or abusive reviews.", "One honest review per dish. No ratings for friends.",
];
const SPRITES: SpriteName[] = ["burger", "pizza", "coffee", "momos", "samosa", "noodles"];

export default async function AboutPage() {
  const pulse = await getCampusPulse().catch(() => ({ reviews: 0, places: 0, dishes: 0, dishesReviewed: 0 }));
  const stat = (n: number, label: string) => (
    <div className="text-center"><p className="font-display text-5xl font-semibold leading-none tracking-[-0.04em] sm:text-6xl"><CountUp to={n} /></p><p className="mt-2 text-sm font-medium text-ink/55">{label}</p></div>
  );
  return (
    <div className="-mt-5 space-y-20 pb-6 md:-mt-8 md:space-y-28">
      {/* HERO */}
      <section className="relative isolate overflow-hidden pb-6 pt-14 text-center sm:pt-20" aria-labelledby="about-h">
        <div aria-hidden className="about-grid absolute inset-x-[-10%] inset-y-0 -z-10" />
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 hidden xl:block" data-ambient>
          {SPRITES.map((s, i) => (
            <span key={s} className="px-float absolute" style={{ left: `${[2, 93, 5, 90, 1, 95][i]}%`, top: `${[12, 8, 58, 54, 34, 32][i]}%`, animationDelay: `${i * 0.4}s` }}><PixelSprite name={s} size={i % 2 ? 4 : 5} /></span>
          ))}
        </div>
        <p className="font-pixel text-[11px] tracking-wider text-brand">ABOUT BU CRAVES</p>
        <h1 id="about-h" className="font-display mx-auto mt-5 max-w-5xl text-[clamp(2.5rem,7.2vw,5rem)] font-semibold leading-[1] tracking-[-0.04em]">
          <SplitReveal text="Every plate on campus," /><br />
          <SplitReveal className="font-serif font-normal italic text-brand" text="rated by the people who eat it." startIndex={22} delay={120} />
        </h1>
        <Reveal delay={0.35}>
          <p className="mx-auto mt-7 max-w-2xl text-lg leading-relaxed text-ink/65 sm:text-xl">
            A student-built food guide for Bennett University: the mess, the campus outlets and the restaurants that deliver to the gate. Honest, specific and kind, so the next meal is better than the last.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <MagneticLink href="/rate" className="btn btn-primary !min-h-12 !px-7 text-base">Rate a dish <IconArrow size={17} /></MagneticLink>
            <MagneticLink href="/explore" className="btn btn-ghost !min-h-12 !px-7 text-base">Explore food</MagneticLink>
          </div>
        </Reveal>
      </section>

      {/* TICKER */}
      <div className="full-bleed overflow-hidden bg-ink py-4 text-cream" data-ambient role="presentation">
        <div className="marquee-track" style={{ ["--dur" as string]: "55s" }}>
          {["a", "b"].map((k) => (
            <div key={k} className="flex shrink-0 items-center gap-7 pr-7" aria-hidden={k !== "a"}>
              {TICKER.map((t, i) => (<span key={i} className="flex items-center gap-7"><span className="font-display whitespace-nowrap text-xl font-semibold uppercase tracking-[-0.01em] sm:text-2xl">{t}</span><IconSpark size={18} className="text-star" /></span>))}
            </div>
          ))}
        </div>
      </div>

      {/* LIVE NUMBERS */}
      <section aria-label="BU Craves in numbers" className="mx-auto max-w-3xl">
        <Reveal>
          <div className="grid grid-cols-3 gap-4 rounded-3xl border border-line bg-paper px-4 py-9 sm:px-10">
            {stat(pulse.places, "places to eat")}{stat(pulse.dishes, "dishes to rate")}{stat(pulse.reviews, "student reviews")}
          </div>
          <p className="mt-3 text-center text-xs text-ink/40">Live from the database, not a mock-up.</p>
        </Reveal>
      </section>

      {/* WHY */}
      <section aria-labelledby="why-h" className="mx-auto max-w-4xl">
        <p className="kicker text-center">Why we built it</p>
        <h2 id="why-h" className="sr-only">Why we built it</h2>
        <ScrollWords className="font-display mt-5 text-center text-[clamp(1.8rem,4.6vw,3.2rem)] font-semibold leading-[1.15] tracking-[-0.03em]"
          text="Food is the one thing every student has an opinion on, and nobody was hearing it. So we built a place where opinions turn into better meals." />
        <Stagger className="mt-12 grid gap-4 md:grid-cols-3">
          {[["Honest opinions got lost", "Complaints used to vanish into group chats. Nobody who could fix the problem ever saw them in one place."],
            ["Choosing was guesswork", "Which outlet makes the best biryani? Is the delivery worth the wait? There was no quick, trusted way to know."],
            ["Kitchens needed specifics", "Teams want to improve, but “bad food” doesn't help. “Too salty, served cold, small portion” does."]].map(([t, d]) => (
            <StaggerItem key={t}><div className="h-full rounded-2xl bg-sand/70 p-6"><h3 className="font-display text-xl font-bold">{t}</h3><p className="mt-2 text-ink/65">{d}</p></div></StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* FEATURES */}
      <section aria-labelledby="feat-h">
        <Reveal className="text-center"><p className="kicker">What it does</p><h2 id="feat-h" className="font-display mt-2 text-[clamp(2rem,5vw,3.4rem)] font-semibold leading-[1.05] tracking-[-0.035em]">One place for <span className="font-serif font-normal italic text-brand">every plate</span></h2></Reveal>
        <Stagger className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ Icon, tag, title, text }) => (
            <StaggerItem key={title}>
              <SpotCard className="h-full">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110"><Icon size={22} /></span>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${tag === "Students" ? "bg-brand-50 text-brand-600" : tag === "Kitchens" ? "bg-star/25 text-ink/75" : "bg-olive-50 text-leaf"}`}>{tag}</span>
                </div>
                <h3 className="font-display mt-5 text-xl font-bold tracking-[-0.01em]">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/65">{text}</p>
              </SpotCard>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* REAL CAMPUS PROBLEMS */}
      <section aria-labelledby="prob-h" className="mx-auto max-w-5xl">
        <Reveal className="text-center"><p className="kicker">Built for real campus problems</p><h2 id="prob-h" className="font-display mt-2 text-[clamp(2rem,5vw,3.2rem)] font-semibold leading-[1.05] tracking-[-0.035em]">Problems we <span className="font-serif font-normal italic text-brand">actually have</span></h2>
          <p className="mx-auto mt-4 max-w-xl text-ink/65">Every feature starts from something a Bennett student or kitchen runs into every day.</p></Reveal>
        <Stagger className="mt-10 grid gap-4 sm:grid-cols-2">
          {PROBLEMS.map((p) => (
            <StaggerItem key={p.n}>
              <SpotCard className="h-full">
                <span className="font-pixel text-xs text-brand">{p.n}</span>
                <p className="font-display mt-3 text-2xl font-bold leading-tight tracking-[-0.02em]">{p.problem}</p>
                <p className="mt-3 inline-block rounded-full bg-ink px-3 py-1 text-xs font-bold text-cream">{p.fix}</p>
                <p className="mt-3 text-sm leading-relaxed text-ink/65">{p.text}</p>
                <p className="mt-4 text-xs font-semibold text-ink/45">For: {p.who}</p>
              </SpotCard>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* COUNTER BILLING */}
      <section aria-labelledby="bill-h" className="mx-auto max-w-5xl">
        <Reveal className="mb-10 text-center"><p className="kicker">New for outlets</p><h2 id="bill-h" className="font-display mt-2 text-[clamp(2rem,5vw,3.2rem)] font-semibold leading-[1.05] tracking-[-0.035em]">A bill that asks for <span className="font-serif font-normal italic text-brand">your review</span></h2>
          <p className="mx-auto mt-4 max-w-xl text-ink/65">Counter billing for campus outlets: the order is counted, a tiny 5 × 5 cm slip prints, and the QR on it takes the student straight to rating that meal.</p></Reveal>
        <BillShowcase />
      </section>

      {/* HOW IT WORKS */}
      <section aria-labelledby="how-h" className="mx-auto max-w-4xl">
        <Reveal className="text-center"><p className="kicker">How it works</p><h2 id="how-h" className="font-display mt-2 text-[clamp(2rem,5vw,3.2rem)] font-semibold leading-[1.05] tracking-[-0.035em]">Three taps from plate to <span className="font-serif font-normal italic text-brand">progress</span></h2></Reveal>
        <div className="mt-12">
          <StepLine>
            <ol className="space-y-10 md:space-y-16">
              {STEPS.map((s, i) => (
                <li key={s.n} className="relative sm:pl-14 md:grid md:grid-cols-2 md:gap-16 md:pl-0">
                  <span className="font-pixel absolute left-0 top-0 hidden h-10 w-10 items-center justify-center rounded bg-ink text-xs text-cream sm:flex md:left-1/2 md:-translate-x-1/2">{s.n}</span>
                  <Reveal delay={0.05} className={i % 2 ? "md:col-start-2 md:pl-6" : "md:col-start-1 md:pr-6 md:text-right"}>
                    <h3 className="font-display text-2xl font-bold tracking-[-0.02em]"><span className="font-pixel mr-2 text-xs text-brand sm:hidden">{s.n}</span>{s.t}</h3>
                    <p className="mt-2 text-ink/65">{s.d}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </StepLine>
        </div>
      </section>

      {/* USE IT WELL + WELFARE */}
      <section aria-labelledby="use-h" className="mx-auto grid max-w-5xl gap-6 md:grid-cols-[1.1fr_1fr]">
        <Reveal>
          <h2 id="use-h" className="font-display text-[clamp(1.8rem,4vw,2.6rem)] font-semibold leading-[1.1] tracking-[-0.03em]">Six habits that make it work</h2>
          <ul className="mt-6 space-y-3">
            {HABITS.map((h) => (<li key={h} className="flex gap-3 text-ink/75"><span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-leaf text-cream"><IconCheck size={12} /></span>{h}</li>))}
          </ul>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="h-full rounded-3xl bg-olive-50 p-7 ring-1 ring-olive-100">
            <p className="kicker !text-leaf">Student welfare</p>
            <h3 className="font-display mt-1 text-2xl font-bold">Your health comes first</h3>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink/75">
              <li>If a meal made you unwell, tell the mess committee and the campus health centre straight away. A rating is a record, not help.</li>
              <li>Allergies and diets: always ask the outlet directly. Photos and veg marks here can be incomplete or illustrative.</li>
              <li>Serious hygiene concerns deserve a word with the people responsible for the kitchen, too.</li>
            </ul>
          </div>
        </Reveal>
      </section>

      {/* FINAL CTA */}
      <section className="full-bleed relative overflow-hidden bg-ink px-4 py-20 text-center text-cream" data-ambient aria-labelledby="cta-h">
        <div aria-hidden className="pointer-events-none absolute inset-0 hidden lg:block">
          {SPRITES.map((s, i) => (<span key={s} className="px-bob absolute opacity-80" style={{ left: `${[4, 9, 15, 85, 91, 96][i]}%`, top: `${[18, 66, 40, 22, 62, 40][i]}%`, animationDelay: `${i * 0.3}s` }}><PixelSprite name={s} size={3} /></span>))}
        </div>
        <Reveal>
          <h2 id="cta-h" className="font-display mx-auto max-w-3xl text-[clamp(2.2rem,6vw,4.4rem)] font-semibold leading-[1] tracking-[-0.04em]">Hungry for <span className="font-serif font-normal italic text-star">better food?</span></h2>
          <p className="mx-auto mt-5 max-w-xl text-cream/65">Rate your next meal. It takes ten seconds, and a kitchen will read it.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <MagneticLink href="/rate" className="btn btn-primary !min-h-12 !px-7 text-base">Rate a dish <IconArrow size={17} /></MagneticLink>
            <MagneticLink href="/nearby" className="btn btn-light-ghost !min-h-12 !px-7 text-base">Nearby restaurants</MagneticLink>
          </div>
          <p className="mt-8 text-xs text-cream/40">Made by students, for Bennett University. <Link href="/credits" className="underline">Photo credits</Link></p>
        </Reveal>
      </section>
    </div>
  );
}
