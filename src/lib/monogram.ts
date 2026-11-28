// A small coloured badge with a restaurant's initials: every restaurant gets its own look, with no food photo implying it is their dish.
const PAIRS: [string, string][] = [
  ["#D94F30", "#F08A4B"], ["#B8861B", "#F2BF55"], ["#52613B", "#8FA760"], ["#8A5A33", "#D9A15B"],
  ["#A83A22", "#E0562B"], ["#24211E", "#5A4A3E"], ["#2F6F62", "#5DBBA0"], ["#7A3B5E", "#C26A94"],
];
// FNV-1a with a final mix, so similar names still land on different colours.
function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return h >>> 0;
}

export function monogram(name: string): { letters: string; from: string; to: string } {
  const words = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  const letters = (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "?").slice(0, 2)).toUpperCase();
  const [from, to] = PAIRS[hash(name) % PAIRS.length];
  return { letters, from, to };
}
