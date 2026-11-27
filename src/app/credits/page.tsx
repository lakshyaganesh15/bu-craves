import credits from "@/lib/photo-credits.json";

export const metadata = { title: "Photo credits" };

type Credit = { name: string; photographer: string; photographerUrl: string; url: string; source: string; license: string };

export default function CreditsPage() {
  const rows = Object.entries(credits as Record<string, Credit>).sort(([a], [b]) => a.localeCompare(b));
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="kicker">Credits</p>
        <h1 className="h-section mt-2">Food photos</h1>
        <p className="mt-2 max-w-xl text-ink/65">Food photography on BU Craves comes from free libraries such as Wikimedia Commons and is shown as illustrative imagery, not as food served at Bennett. Thank you to the photographers. Photos marked CC BY-SA are licensed under Creative Commons Attribution-ShareAlike (creativecommons.org/licenses/by-sa/4.0): they are resized and cropped for display.</p>
      </div>
      {rows.length === 0 ? (
        <p className="card p-5 text-ink/65">Credits appear here once photos are fetched with <code>npm run photos</code>.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-paper">
          {rows.map(([slot, c]) => (
            <li key={slot} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 p-4 text-sm">
              <span className="font-medium capitalize">{c.name.replace(/-/g, " ")}</span>
              <span className="text-ink/65">
                <a href={c.photographerUrl} target="_blank" rel="noopener noreferrer" className="underline">{c.photographer}</a> on{" "}
                <a href={c.url} target="_blank" rel="noopener noreferrer" className="underline">{c.source}</a> · {c.license}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
