import Link from "next/link";
import { IconArrow, IconCheck, IconFlag, IconHeart, IconSpark, IconStar, IconUser } from "@/components/art/icons";

export const metadata = {
  title: "About BU Craves",
  description: "Why BU Craves exists, the problem it solves, and how to use it well for student welfare.",
};

const PROBLEMS = [
  { t: "Honest opinions got lost", d: "Complaints about the mess or a food outlet used to disappear into group chats. Nobody who could fix the problem ever saw them in one place." },
  { t: "Choosing was guesswork", d: "Which outlet makes the best biryani? Is the delivery restaurant worth the wait? New students and busy students had no quick, trusted way to know." },
  { t: "Kitchens had no clear feedback", d: "Mess teams and outlet owners want to improve, but they need to know exactly what went wrong: too salty, served cold, small portion. Not just 'bad food'." },
];

const DOES = [
  { Icon: IconStar, t: "Rate in 10 seconds", d: "Pick the dish, tap the stars, add a tag or two. That's it." },
  { Icon: IconFlag, t: "Today's mess menu", d: "For Gobble Mess you see only what is being served today, split into breakfast, lunch, snacks and dinner, and you rate a meal once it has started." },
  { Icon: IconHeart, t: "Compare the same dish", d: "See the same dish across outlets and restaurants, with food and delivery ratings kept separate." },
  { Icon: IconSpark, t: "Ask Food AI", d: "Tell it what you feel like. It suggests real dishes from the menus, using what students actually rate well." },
  { Icon: IconUser, t: "Reports for the kitchen", d: "Each outlet's manager gets anonymous feedback, the most common complaints and an AI summary, so fixes are specific." },
];

const TIPS = [
  { t: "Rate what you actually ate", d: "Rate the meal you had, not what you heard about. Mess ratings open once the meal has started, so each rating reflects that day's food." },
  { t: "Be specific and kind", d: "“The dal was cold and the rotis were hard” helps a kitchen. “Worst mess ever” does not. Use the tags: they are the fastest way to be precise." },
  { t: "Praise what is good", d: "Great-value and well-cooked tags matter as much as complaints. Good kitchens should hear it too." },
  { t: "Use “Never make this again” sparingly", d: "It is a suggestion to the kitchen. Nothing is removed automatically." },
  { t: "Report unfair reviews", d: "If a review is abusive, spam or about something other than food, use Report. An admin looks at it." },
  { t: "No ratings for friends or yourself", d: "One honest review per dish per day. Outlet managers cannot rate their own outlet." },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-14 pb-6">
      <header>
        <p className="kicker">About</p>
        <h1 className="font-display mt-2 text-[clamp(2.4rem,7vw,4.2rem)] font-semibold leading-[1] tracking-[-0.04em]">
          Good food deserves <span className="font-serif text-brand">good feedback.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink/70">
          BU Craves is a student-built place to rate and compare the food at Bennett University: the mess, the campus food outlets and the restaurants
          that deliver to the gate. Our goal is simple: <strong className="text-ink">better food and better health for every student</strong>, through honest, specific and kind feedback.
        </p>
      </header>

      <section aria-labelledby="problem">
        <p className="kicker">The problem</p>
        <h2 id="problem" className="h-section mt-1">What we are fixing</h2>
        <ul className="mt-5 grid gap-3">
          {PROBLEMS.map((p) => (
            <li key={p.t} className="card p-5">
              <h3 className="font-display text-lg font-bold">{p.t}</h3>
              <p className="mt-1 text-ink/65">{p.d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="does">
        <p className="kicker">What it does</p>
        <h2 id="does" className="h-section mt-1">One place for every plate</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {DOES.map(({ Icon, t, d }) => (
            <li key={t} className="card flex gap-4 p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand"><Icon size={20} /></span>
              <div><h3 className="font-display text-lg font-bold">{t}</h3><p className="mt-1 text-sm text-ink/65">{d}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="use">
        <p className="kicker">How to use it well</p>
        <h2 id="use" className="h-section mt-1">Six habits that help everyone</h2>
        <ol className="mt-5 space-y-3">
          {TIPS.map((t, i) => (
            <li key={t.t} className="card flex gap-4 p-5">
              <span className="font-pixel flex h-9 w-9 shrink-0 items-center justify-center rounded bg-ink text-sm text-cream">{i + 1}</span>
              <div><h3 className="font-display text-lg font-bold">{t.t}</h3><p className="mt-1 text-ink/65">{t.d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="welfare" className="rounded-2xl bg-olive-50 p-6 ring-1 ring-olive-100 sm:p-8">
        <p className="kicker !text-leaf">Student welfare</p>
        <h2 id="welfare" className="h-section mt-1">Your health comes first</h2>
        <ul className="mt-4 space-y-3 text-ink/80">
          {[
            "If a meal made you unwell, please tell the mess committee and the campus health centre straight away. A rating is a record, not a substitute for getting help.",
            "The “Unhygienic” tag helps kitchens notice problems early. Use it honestly, and raise serious hygiene concerns with the people responsible for the kitchen too.",
            "Allergies and dietary needs: always ask the outlet directly. Dish details here, including veg / non-veg marks and photos, can be incomplete or illustrative.",
            "Good feedback lifts everyone: the same kitchens that hear your complaint can also hear what they got right.",
          ].map((x) => (
            <li key={x} className="flex gap-3"><span className="mt-1 text-leaf"><IconCheck size={16} /></span><span>{x}</span></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="trust">
        <p className="kicker">Fair and private</p>
        <h2 id="trust" className="h-section mt-1">How we keep it honest</h2>
        <ul className="mt-5 space-y-3 text-ink/75">
          <li className="card p-5"><strong className="text-ink">Only real students.</strong> You can sign up only with your @bennett.edu.in email, and the database enforces it.</li>
          <li className="card p-5"><strong className="text-ink">Anonymous reviews.</strong> Other students and outlet managers never see who wrote a review. The AI reports mask names before anything is summarised.</li>
          <li className="card p-5"><strong className="text-ink">No fake ratings.</strong> A dish needs at least 3 reviews before its rating counts; until then it says “Limited reviews”. The AI never makes up numbers, and ratings come from the database.</li>
          <li className="card p-5"><strong className="text-ink">Managers cannot rate their own outlet</strong>, and an admin can remove abusive reviews that are reported.</li>
          <li className="card p-5"><strong className="text-ink">Photos are illustrative.</strong> Food pictures are free stock photos or drawings, not necessarily what is served. <Link href="/credits" className="font-semibold text-brand underline">See photo credits</Link>.</li>
        </ul>
      </section>

      <section aria-labelledby="next">
        <p className="kicker">What is next</p>
        <h2 id="next" className="h-section mt-1">Kitchen view, only with permission</h2>
        <p className="mt-3 text-ink/70">
          We are exploring a “Kitchen view” so students can see how their food is prepared. This will only go live with the written permission of the
          concerned authorities and the kitchen team, with workers&apos; faces blurred and no audio. Until then, any clip you see on the site is a clearly labelled demo.
        </p>
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div><h2 className="font-display text-xl font-bold">Ready to try it?</h2><p className="text-sm text-ink/60">Rate your next meal. It takes under 10 seconds.</p></div>
        <div className="flex flex-wrap gap-2">
          <Link href="/rate" className="btn btn-primary">Rate a dish <IconArrow size={16} /></Link>
          <Link href="/explore" className="btn btn-ghost">Explore food</Link>
        </div>
      </section>
    </div>
  );
}
