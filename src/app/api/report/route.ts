import { NextResponse, type NextRequest } from "next/server";
import { config } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";
import { rateLimit } from "@/lib/ai/ratelimit";
import { computeReportStats, type AiReviewRow } from "@/lib/ai/stats";
import { scrubComment } from "@/lib/ai/scrub";
import { buildUserPrompt, callGemini, GeminiError } from "@/lib/ai/gemini";
import { validateAiReport, ReportValidationError, type AiReport } from "@/lib/ai/report";
import type { ReportStats } from "@/lib/ai/stats";
import type { PlaceType } from "@/lib/types";
import { tagLabel } from "@/lib/tags";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export type ReportResponse =
  | { status: "ok"; placeName: string; stats: ReportStats; report: AiReport; model: string; generatedAt: string }
  | { status: "insufficient"; message: string; placeName: string; reviewCount: number; needed: number }
  | { status: "ai_unavailable"; message: string; placeName: string; stats: ReportStats }
  | { status: "error"; message: string };

const FALLBACK_MODELS = ["gemini-flash-lite-latest", "gemini-flash-latest"];

const MSG_INSUFFICIENT =
  "We need more student feedback to generate a reliable report. Encourage your friends to share their food experiences!";

const json = (body: ReportResponse, status = 200, headers?: Record<string, string>) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function POST(request: NextRequest) {
  // 1. Auth (students only; keeps anonymous traffic away from the AI quota)
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return json({ status: "error", message: "Please log in to generate a report." }, 401);

  // 2. Rate limit: 5 reports / 10 min per user, 30 / 10 min per IP
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const u = rateLimit(`u:${auth.user.id}`, 5, 10 * 60_000);
  const i = rateLimit(`ip:${ip}`, 30, 10 * 60_000);
  if (!u.ok || !i.ok) {
    const wait = Math.max(u.retryAfterSec, i.retryAfterSec);
    return json(
      { status: "error", message: `You're generating reports too quickly. Please try again in about ${Math.ceil(wait / 60)} minute(s).` },
      429, { "Retry-After": String(wait) },
    );
  }

  // 3. Input
  let body: { placeId?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ status: "error", message: "Invalid request." }, 400);
  }
  if (!isUuid(body.placeId)) return json({ status: "error", message: "Invalid place." }, 400);

  const { data: place } = await supabase.from("places").select("id, name, type").eq("id", body.placeId).eq("active", true).maybeSingle();
  if (!place) return json({ status: "error", message: "Place not found." }, 404);

  // 4. Pull the window's reviews from the database (names masked inside the DB function, no user ids)
  const days = config.aiReportDays;
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const { data: rows, error } = await supabase.rpc("place_reviews_for_ai", { p_place: place.id, p_since: since });
  if (error) return json({ status: "error", message: "Could not load reviews. Please try again." }, 500);
  const reviews = ((rows ?? []) as AiReviewRow[]).map((r) => ({ ...r, comment: scrubComment(r.comment) }));

  // 5. Minimum review count
  const needed = config.minReviewsForAiReport;
  if (reviews.length < needed) {
    return json({ status: "insufficient", message: MSG_INSUFFICIENT, placeName: place.name, reviewCount: reviews.length, needed });
  }

  // 6. Statistics come from the database, never from the LLM
  const stats = computeReportStats(reviews, days);

  // 7. AI call (server-side only). Any failure → real statistics + friendly message.
  const apiKey = config.geminiKey;
  if (!apiKey) {
    return json({
      status: "ai_unavailable", placeName: place.name, stats,
      message: "The AI summary isn't switched on for this app yet. Here are the real statistics from student reviews.",
    });
  }
  try {
    const prompt = buildUserPrompt(
      place.name, place.type as PlaceType, stats,
      reviews.map((r) => ({
        dish: r.dish_name, meal: r.meal ?? null, tags: (r.tags ?? []).map((t) => tagLabel(t)), qualityRating: r.quality_rating, deliveryRating: r.delivery_rating,
        neverAgain: r.never_again, comment: r.comment,
      })),
    );
    // If Google's model is overloaded (503/429/timeouts), retry once, then try the lighter fallback model.
    let usedModel = config.aiModel;
    let raw: unknown;
    try {
      raw = await callGemini({ apiKey, model: usedModel, prompt });
    } catch (e) {
      const transient = e instanceof GeminiError && (e.status === undefined || e.status === 503 || e.status === 429 || e.status >= 500);
      if (!transient) throw e;
      usedModel = FALLBACK_MODELS.find((m) => m !== config.aiModel) ?? config.aiModel;
      raw = await callGemini({ apiKey, model: usedModel, prompt });
    }
    const report = validateAiReport(raw, stats);
    return json({ status: "ok", placeName: place.name, stats, report, model: usedModel, generatedAt: new Date().toISOString() });
  } catch (e) {
    console.error("[ai-report]", e instanceof GeminiError || e instanceof ReportValidationError ? e.message : "unexpected error");
    return json({
      status: "ai_unavailable", placeName: place.name, stats,
      message: "The AI summary couldn't be generated right now. Here are the real statistics from student reviews — you can try again in a moment.",
    });
  }
}
