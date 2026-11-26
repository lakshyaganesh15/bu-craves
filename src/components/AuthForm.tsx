"use client";
import Link from "next/link";
import { useActionState } from "react";
import { logIn, signUp, type AuthState } from "@/actions/auth";
import { DishArt } from "./art/DishArt";
import { Logo } from "./Logo";
import { IconCheck } from "./art/icons";

export function AuthForm({ mode, domain, next }: { mode: "login" | "signup"; domain: string; next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? logIn : signUp, {});
  const signup = mode === "signup";
  return (
    <div className="card mx-auto grid max-w-4xl overflow-hidden md:grid-cols-[1fr_1.1fr]">
      {/* Illustration side */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#F08A4B] via-brand to-[#B23D18] p-8 text-white md:block">
        <span className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
        <span className="absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-black/10" />
        <Logo light className="relative" />
        <div className="relative mt-10 grid grid-cols-2 gap-3">
          {[["Biryani", "Biryani"], ["Thali", "Thali"], ["South Indian", "Masala Dosa"], ["Rolls", "Kathi Roll"]].map(([c, n], i) => (
            <DishArt key={n} category={c} name={n} className={`aspect-square w-full border-4 border-white/80 shadow-xl ${i % 2 ? "translate-y-4" : ""}`} rounded="rounded-3xl" />
          ))}
        </div>
        <ul className="relative mt-12 space-y-2.5 text-sm font-semibold">
          {["Rate any dish in under 10 seconds", "Compare the same dish across places", "Reports that reach the people who run the food"].map((t) => (
            <li key={t} className="flex items-center gap-2.5"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/25"><IconCheck size={12} /></span>{t}</li>
          ))}
        </ul>
      </div>

      <form action={action} className="space-y-4 p-6 sm:p-9">
        <div>
          <p className="kicker">{signup ? "Join the community" : "Welcome back"}</p>
          <h1 className="font-display mt-1 text-4xl font-bold leading-tight">{signup ? "Make your voice count" : "Log in"}</h1>
          <p className="mt-1 text-sm text-ink/60">{signup ? `Use your @${domain} email to get started.` : `Use your @${domain} email.`}</p>
        </div>
        <input type="hidden" name="next" value={next} />
        {signup && (
          <div>
            <label htmlFor="fullName" className="mb-1.5 block text-sm font-extrabold">Full name</label>
            <input id="fullName" name="fullName" required minLength={2} maxLength={80} autoComplete="name" className="input" />
          </div>
        )}
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-extrabold">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" inputMode="email" placeholder={`you@${domain}`} className="input" />
        </div>
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-extrabold">Password</label>
          <input id="password" name="password" type="password" required minLength={signup ? 8 : 1} maxLength={72}
            autoComplete={signup ? "new-password" : "current-password"} className="input" />
          {signup && <p className="mt-1 text-xs text-ink/50">At least 8 characters.</p>}
        </div>
        {state.error && <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">{state.error}</p>}
        {state.info && <p role="status" className="rounded-2xl bg-emerald-50 p-3 text-sm font-semibold text-leaf">{state.info}</p>}
        <button className="btn btn-primary w-full !min-h-14 text-base" disabled={pending}>{pending ? "Please wait…" : signup ? "Create account" : "Log in"}</button>
        <p className="text-center text-sm text-ink/60">
          {signup ? <>Already have an account? <Link className="font-bold text-brand" href="/login">Log in</Link></>
            : <>New here? <Link className="font-bold text-brand" href="/signup">Create an account</Link></>}
        </p>
      </form>
    </div>
  );
}
