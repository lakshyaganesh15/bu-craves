"use client";
import Link from "next/link";
import { useActionState } from "react";
import { logIn, signUp, type AuthState } from "@/actions/auth";

export function AuthForm({ mode, domain, next }: { mode: "login" | "signup"; domain: string; next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? logIn : signUp, {});
  const signup = mode === "signup";
  return (
    <form action={action} className="card mx-auto max-w-md space-y-4 p-6 sm:p-8">
      <div>
        <h1 className="font-display text-3xl font-bold">{signup ? "Join BU Craves" : "Welcome back"}</h1>
        <p className="text-ink/60">{signup ? "Use your Bennett email to make your voice count." : "Log in with your Bennett email."}</p>
      </div>
      <input type="hidden" name="next" value={next} />
      {signup && (
        <div>
          <label htmlFor="fullName" className="mb-1 block text-sm font-semibold">Full name</label>
          <input id="fullName" name="fullName" required minLength={2} maxLength={80} autoComplete="name" className="input" />
        </div>
      )}
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-semibold">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" inputMode="email" placeholder={`you@${domain}`} className="input" />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-semibold">Password</label>
        <input id="password" name="password" type="password" required minLength={signup ? 8 : 1} maxLength={72}
          autoComplete={signup ? "new-password" : "current-password"} className="input" />
        {signup && <p className="mt-1 text-xs text-ink/50">At least 8 characters.</p>}
      </div>
      {state.error && <p role="alert" className="rounded-2xl bg-red-50 p-3 text-sm font-medium text-red-700">{state.error}</p>}
      {state.info && <p role="status" className="rounded-2xl bg-emerald-50 p-3 text-sm font-medium text-leaf">{state.info}</p>}
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Please wait…" : signup ? "Create account" : "Log in"}</button>
      <p className="text-center text-sm text-ink/60">
        {signup ? <>Already have an account? <Link className="font-semibold text-brand" href="/login">Log in</Link></>
          : <>New here? <Link className="font-semibold text-brand" href="/signup">Create an account</Link></>}
      </p>
    </form>
  );
}
