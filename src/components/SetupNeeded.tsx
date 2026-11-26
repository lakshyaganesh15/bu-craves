import { Logo } from "./Logo";

export function SetupNeeded() {
  return (
    <main className="mx-auto max-w-lg px-4 py-16">
      <Logo className="mb-6" />
      <div className="card p-6">
        <h1 className="font-display text-2xl font-bold">Almost there — connect Supabase</h1>
        <p className="mt-2 text-ink/70">
          This app needs a Supabase project. Copy <code className="rounded bg-stone-100 px-1">.env.example</code> to{" "}
          <code className="rounded bg-stone-100 px-1">.env.local</code>, set <code className="rounded bg-stone-100 px-1">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="rounded bg-stone-100 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, then restart <code className="rounded bg-stone-100 px-1">npm run dev</code>.
        </p>
        <p className="mt-3 text-sm text-ink/60">Step-by-step guide: <strong>docs/SETUP.md</strong></p>
      </div>
    </main>
  );
}
