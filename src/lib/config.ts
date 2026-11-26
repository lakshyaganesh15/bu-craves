// Central, server-side configuration. Everything is read from environment variables.
function int(name: string, fallback: number, min = 1, max = 365): number {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}

export const config = {
  get allowedEmailDomain(): string {
    return (process.env.ALLOWED_EMAIL_DOMAIN || "bennett.edu.in").trim().replace(/^@/, "").toLowerCase();
  },
  get minReviewsForRating(): number {
    return int("MIN_REVIEWS_FOR_RATING", 3);
  },
  get minReviewsForAiReport(): number {
    return int("MIN_REVIEWS_FOR_AI_REPORT", 3);
  },
  get aiReportDays(): number {
    return int("AI_REPORT_DAYS", 7, 1, 90);
  },
  get aiModel(): string {
    return (process.env.AI_MODEL || "gemini-flash-latest").trim();
  },
  get geminiKey(): string {
    return (process.env.GEMINI_API_KEY || "").trim();
  },
  get supabaseConfigured(): boolean {
    return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  },
};
