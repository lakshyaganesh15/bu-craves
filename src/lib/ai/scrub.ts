/**
 * Extra privacy scrub applied to review comments before they go to the LLM.
 * (Reviewer names are already masked inside the database function place_reviews_for_ai,
 *  and reviews never carry user ids.)
 */
export function scrubComment(text: string | null | undefined): string | null {
  if (!text) return null;
  const cleaned = text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/https?:\/\/\S+|www\.\S+/gi, "[link]")
    .replace(/(?<![\w])(\+?\d[\d\s().-]{7,}\d)(?![\w])/g, "[phone]")
    .replace(/@\w{2,}/g, "[handle]")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
  return cleaned || null;
}
