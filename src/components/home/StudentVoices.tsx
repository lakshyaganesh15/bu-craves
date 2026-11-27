import Link from "next/link";
import { Stars } from "@/components/Stars";
import { timeAgo } from "@/lib/dates";
import type { LatestComment } from "@/lib/queries";

const TINTS = ["bg-paper", "bg-gold-50", "bg-olive-50", "bg-brand-50", "bg-paper"];

/** Real student reviews that stack as you scroll (adapted from the React Bits "Scroll Stack" idea, using CSS sticky). */
export function StudentVoices({ items }: { items: LatestComment[] }) {
  return (
    <div className="relative pb-6">
      {items.map((r, i) => (
        <article key={r.id} className="sticky mb-6" style={{ top: `calc(5.5rem + ${i * 18}px)` }}>
          <Link href={`/places/${r.place.slug}`} className={`block min-h-[15rem] rounded-xl border border-line p-6 md:min-h-[18rem] md:p-10 ${TINTS[i % TINTS.length]}`}>
            <Stars value={r.quality} size={18} />
            <blockquote className="font-serif mt-5 max-w-3xl text-[clamp(1.6rem,3.6vw,2.8rem)] leading-[1.1]">&ldquo;{r.comment}&rdquo;</blockquote>
            <p className="mt-6 text-sm text-ink/70"><span className="font-medium text-ink">{r.dishName}</span> at {r.place.name}</p>
            <p className="text-xs text-ink/50">A Bennett student &middot; {timeAgo(r.createdAt)}</p>
          </Link>
        </article>
      ))}
    </div>
  );
}
