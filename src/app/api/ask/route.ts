import { NextResponse, type NextRequest } from "next/server";
import { config } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/ai/ratelimit";
import { callGemini, GeminiError } from "@/lib/ai/gemini";
import { ASK_SCHEMA, ASK_SYSTEM, buildAskPrompt, buildCandidates, cleanQuestion, fallbackPicks, parseFilters, validateAsk, type AskPick } from "@/lib/ai/ask";
import { getExploreItems, getMenuForWeekday } from "@/lib/queries";
import { currentMealIST, weekdayIST } from "@/lib/menu";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export type AskResponse =
  | { status: "ok"; intro: string; picks: AskPick[]; ai: boolean; message?: string }
  | { status: "error"; message: string };

const FALLBACK_MODELS = ["gemini-flash-lite-latest", "gemini-flash-latest"];
const json = (body: AskResponse, status = 200, headers?: Record<string, string>) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return json({ status: "error", message: "Please log in to ask Food AI." }, 401);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const u = rateLimit(`ask:u:${auth.user.id}`, 10, 10 * 60_000);
  const i = rateLimit(`ask:ip:${ip}`, 60, 10 * 60_000);
  if (!u.ok || !i.ok) {
    const wait = Math.max(u.retryAfterSec, i.retryAfterSec);
    return json({ status: "error", message: `Too many questions. Please try again in about ${Math.ceil(wait / 60)} minute(s).` }, 429, { "Retry-After": String(wait) });
  }

  let body: { question?: unknown; filters?: unknown };
  try { body = await request.json(); } catch { return json({ status: "error", message: "Invalid request." }, 400); }
  const question = cleanQuestion(body.question);
  const filters = parseFilters(body.filters);

  const items = await getExploreItems();
  let servingNowIds: Set<string> | null = null;
  if (filters.servingNow) {
    const meal = currentMealIST();
    const today = await getMenuForWeekday(weekdayIST());
    servingNowIds = new Set(today.filter((m) => m.meal === meal).map((m) => m.dishId));
  }
  const cands = buildCandidates(items, question, filters, config.minReviewsForRating, servingNowIds);
  if (cands.length === 0) {
    return json({ status: "ok", ai: false, intro: "", picks: [], message: "Nothing matches those filters. Try relaxing the budget or diet." });
  }

  const apiKey = config.geminiKey;
  if (!apiKey) {
    return json({ status: "ok", ai: false, intro: "", picks: fallbackPicks(cands), message: "AI suggestions aren't switched on yet. Here are well-rated dishes that match your filters." });
  }
  try {
    const prompt = buildAskPrompt(question, cands);
    const opts = { apiKey, prompt, systemInstruction: ASK_SYSTEM, responseSchema: ASK_SCHEMA, timeoutMs: 30_000 };
    let raw: unknown;
    try {
      raw = await callGemini({ ...opts, model: config.aiModel });
    } catch (e) {
      const transient = e instanceof GeminiError && (e.status === undefined || e.status === 503 || e.status === 429 || e.status >= 500);
      if (!transient) throw e;
      raw = await callGemini({ ...opts, model: FALLBACK_MODELS.find((m) => m !== config.aiModel) ?? config.aiModel });
    }
    const { intro, picks } = validateAsk(raw, cands);
    if (picks.length === 0) {
      return json({ status: "ok", ai: true, intro: intro || "I can only help with food on campus. Try asking what to eat.", picks: [] });
    }
    return json({ status: "ok", ai: true, intro, picks });
  } catch (e) {
    console.error("[ask-ai]", e instanceof GeminiError ? e.message : "unexpected error");
    return json({ status: "ok", ai: false, intro: "", picks: fallbackPicks(cands), message: "The AI is busy right now. Here are well-rated dishes that match your filters." });
  }
}
