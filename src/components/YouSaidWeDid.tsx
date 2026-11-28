import { timeAgo } from "@/lib/dates";

export interface OutletUpdate { id: string; issue: string; action: string; created_at: string }
/** Public board: what students said, and what the outlet changed because of it. */
export function YouSaidWeDid({ updates, placeName }: { updates: OutletUpdate[]; placeName: string }) {
  if (!updates.length) return null;
  return (
    <section aria-labelledby="ysd-h">
      <div className="mb-4"><p className="kicker">Feedback closes the loop</p><h2 id="ysd-h" className="h-section mt-1">You said, <span className="font-serif font-normal italic text-brand">we did</span></h2>
        <p className="mt-1 text-sm text-ink/60">Changes {placeName} made because of student feedback.</p></div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {updates.map((u) => (
          <li key={u.id} className="card flex flex-col gap-3 p-4">
            <p className="text-sm"><span className="font-pixel mr-2 rounded bg-red-50 px-1.5 py-0.5 text-[10px] text-red-700">YOU SAID</span>{u.issue}</p>
            <p className="text-sm"><span className="font-pixel mr-2 rounded bg-olive-50 px-1.5 py-0.5 text-[10px] text-leaf">WE DID</span><strong>{u.action}</strong></p>
            <p className="mt-auto text-xs text-ink/40">{timeAgo(u.created_at)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
