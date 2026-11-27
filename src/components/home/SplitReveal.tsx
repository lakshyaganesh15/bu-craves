/** Kinetic headline: words split into characters that rise in one after another (pure CSS, no JS, SSR-safe). */
export function SplitReveal({ text, className = "", delay = 0, startIndex = 0 }: { text: string; className?: string; delay?: number; startIndex?: number }) {
  let i = startIndex;
  return (
    <span className={className} aria-label={text}>
      {text.split(" ").map((word, w) => (
        <span key={w} className="inline-block whitespace-nowrap" aria-hidden="true">
          {[...word].map((ch) => <span key={i} className="char" style={{ ["--i" as string]: i++, ["--d" as string]: `${delay}ms` }}>{ch}</span>)}
          {" "}
        </span>
      ))}
    </span>
  );
}
