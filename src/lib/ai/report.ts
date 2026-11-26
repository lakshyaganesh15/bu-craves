import type { ReportStats } from "./stats";

export type Sentiment = "Positive" | "Mixed" | "Negative";
export type ProblemArea = "food_quality" | "delivery" | "other";

export interface AiReport {
  sentiment: Sentiment;
  sentimentReason: string;
  problems: { area: ProblemArea; issue: string; evidence: string }[];
  fixes: string[];
  mostDislikedDishes: string[];
  mostAppreciatedDishes: string[];
  managementSummary: string;
}

/** JSON schema handed to Gemini (responseSchema, OpenAPI subset). */
export const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    sentiment: { type: "STRING", enum: ["Positive", "Mixed", "Negative"] },
    sentimentReason: { type: "STRING" },
    problems: {
      type: "ARRAY",
      maxItems: 3,
      items: {
        type: "OBJECT",
        properties: {
          area: { type: "STRING", enum: ["food_quality", "delivery", "other"] },
          issue: { type: "STRING" },
          evidence: { type: "STRING" },
        },
        required: ["area", "issue", "evidence"],
      },
    },
    fixes: { type: "ARRAY", maxItems: 3, items: { type: "STRING" } },
    mostDislikedDishes: { type: "ARRAY", items: { type: "STRING" } },
    mostAppreciatedDishes: { type: "ARRAY", items: { type: "STRING" } },
    managementSummary: { type: "STRING" },
  },
  required: ["sentiment", "sentimentReason", "problems", "fixes", "mostDislikedDishes", "mostAppreciatedDishes", "managementSummary"],
};

export class ReportValidationError extends Error {}

const str = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const s = v.replace(/\s+/g, " ").trim();
  return s ? s.slice(0, max) : null;
};

/** Every number the model is allowed to mention: only values that appear in the DB statistics. */
export function allowedNumbers(stats: ReportStats): Set<string> {
  const set = new Set<string>(["1", "2", "3", "4", "5"]);
  const add = (n: number | null | undefined) => {
    if (n == null) return;
    set.add(String(n));
    set.add(n.toFixed(1));
  };
  add(stats.windowDays); add(stats.reviewCount); add(stats.commentCount); add(stats.avgQuality);
  add(stats.avgDelivery); add(stats.deliveryCount); add(stats.neverAgainCount);
  Object.values(stats.qualityDistribution).forEach(add);
  stats.dishes.forEach((d) => { add(d.reviewCount); add(d.avgQuality); add(d.neverAgainCount); });
  stats.tags.forEach((t) => add(t.uses));
  stats.meals.forEach((m) => { add(m.reviewCount); add(m.avgQuality); });
  return set;
}

/**
 * Validates the model output. Throws ReportValidationError if the shape is wrong, if it
 * contains percentages / numbers that are not in the database statistics, or no usable text.
 * Dish names are matched against real dishes of this place; unknown names are dropped.
 */
export function validateAiReport(raw: unknown, stats: ReportStats): AiReport {
  if (!raw || typeof raw !== "object") throw new ReportValidationError("not an object");
  const o = raw as Record<string, unknown>;

  const sentiment = o.sentiment;
  if (sentiment !== "Positive" && sentiment !== "Mixed" && sentiment !== "Negative") throw new ReportValidationError("bad sentiment");
  const sentimentReason = str(o.sentimentReason, 400);
  const managementSummary = str(o.managementSummary, 1200);
  if (!sentimentReason || !managementSummary) throw new ReportValidationError("missing text");

  const problems = (Array.isArray(o.problems) ? o.problems : []).slice(0, 3).flatMap((p) => {
    const x = p as Record<string, unknown>;
    const area = x?.area === "food_quality" || x?.area === "delivery" || x?.area === "other" ? x.area : null;
    const issue = str(x?.issue, 200), evidence = str(x?.evidence, 300);
    return area && issue && evidence ? [{ area, issue, evidence } as AiReport["problems"][number]] : [];
  });
  const fixes = (Array.isArray(o.fixes) ? o.fixes : []).map((f) => str(f, 300)).filter((f): f is string => !!f).slice(0, 3);

  const known = new Map(stats.dishes.map((d) => [d.name.toLowerCase(), d.name]));
  const dishList = (v: unknown) => [
    ...new Set((Array.isArray(v) ? v : []).map((n) => known.get(String(n).trim().toLowerCase())).filter((n): n is string => !!n)),
  ].slice(0, 5);

  const report: AiReport = {
    sentiment, sentimentReason, problems, fixes,
    mostDislikedDishes: dishList(o.mostDislikedDishes),
    mostAppreciatedDishes: dishList(o.mostAppreciatedDishes),
    managementSummary,
  };

  // "Never invent statistics": reject percentages and numbers that are not in the DB stats.
  const text = [sentimentReason, managementSummary, ...problems.flatMap((p) => [p.issue, p.evidence]), ...fixes].join(" ");
  if (/\d\s?%|percent/i.test(text)) throw new ReportValidationError("percentage in text");
  const allowed = allowedNumbers(stats);
  for (const m of text.match(/\d+(?:\.\d+)?/g) ?? []) {
    if (!allowed.has(m) && !allowed.has(String(Number(m)))) throw new ReportValidationError(`unsupported number ${m}`);
  }
  return report;
}

export function reportToPlainText(placeName: string, stats: ReportStats, r: AiReport | null): string {
  const L: string[] = [];
  L.push(`BU Craves — Student feedback report: ${placeName}`);
  L.push(`Period: last ${stats.windowDays} days · ${stats.reviewCount} reviews (${stats.commentCount} with comments)`);
  L.push(`Average food quality: ${stats.avgQuality ?? "n/a"}/5` + (stats.avgDelivery != null ? ` · Average delivery: ${stats.avgDelivery}/5 (${stats.deliveryCount} ratings)` : ""));
  if (stats.neverAgainCount) L.push(`"Never again" votes: ${stats.neverAgainCount}`);
  const bad = stats.tags.filter((t) => t.negative), good = stats.tags.filter((t) => !t.negative);
  if (bad.length) L.push(`Issues students tagged: ${bad.map((t) => `${t.label} ×${t.uses}`).join(", ")}`);
  if (good.length) L.push(`Praise students tagged: ${good.map((t) => `${t.label} ×${t.uses}`).join(", ")}`);
  if (stats.meals.length) L.push(`By meal: ${stats.meals.map((m) => `${m.label} ${m.avgQuality}/5 (${m.reviewCount})`).join(", ")}`);
  if (r) {
    L.push("", `Overall sentiment: ${r.sentiment} — ${r.sentimentReason}`);
    const group = (title: string, area: ProblemArea) => {
      const items = r.problems.filter((p) => p.area === area);
      if (items.length) L.push("", title, ...items.map((p, i) => `${i + 1}. ${p.issue} (${p.evidence})`));
    };
    group("Food quality problems:", "food_quality");
    group("Delivery problems:", "delivery");
    group("Other problems:", "other");
    if (r.fixes.length) L.push("", "Suggested fixes:", ...r.fixes.map((f, i) => `${i + 1}. ${f}`));
    if (r.mostDislikedDishes.length) L.push("", `Most disliked dishes: ${r.mostDislikedDishes.join(", ")}`);
    if (r.mostAppreciatedDishes.length) L.push(`Most appreciated dishes: ${r.mostAppreciatedDishes.join(", ")}`);
    L.push("", "Summary:", r.managementSummary);
  }
  L.push("", "Generated by BU Craves from student reviews. AI summaries can be imperfect; numbers come from the database.");
  return L.join("\n");
}
