"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/session";
import { isUuid } from "@/lib/validation";
import { isMeal } from "@/lib/menu";

export interface CampusResult { ok: boolean; error?: string }

const friendlyError = (m: string): string =>
  /already reported/i.test(m) ? "You already reported this place a moment ago. Try again in a few minutes."
  : /row-level security|permission/i.test(m) ? "That isn't allowed right now. Meals can be planned for today (before they start) and tomorrow."
  : "Could not save. Please try again.";

/** Student: "I'm eating" / "I'm skipping" a mess meal (today before it starts, or tomorrow). plan = null clears it. */
export async function setMealPlan(placeId: string, date: string, meal: string, plan: "eat" | "skip" | null): Promise<CampusResult> {
  if (!isUuid(placeId) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !isMeal(meal) || (plan !== null && plan !== "eat" && plan !== "skip")) return { ok: false, error: "Invalid request." };
  const me = await getCurrentUser();
  if (!me) return { ok: false, error: "Please log in first." };
  const supabase = await createClient();
  const { error } = plan === null
    ? await supabase.from("meal_rsvps").delete().eq("user_id", me.id).eq("place_id", placeId).eq("meal_date", date).eq("meal", meal)
    : await supabase.from("meal_rsvps").upsert({ user_id: me.id, place_id: placeId, meal_date: date, meal, plan, updated_at: new Date().toISOString() }, { onConflict: "user_id,place_id,meal_date,meal" });
  if (error) return { ok: false, error: friendlyError(error.message) };
  revalidatePath("/manager");
  return { ok: true };
}

/** Student: how crowded is it right now? 1 quiet, 2 moderate, 3 busy, 4 packed. */
export async function reportCrowd(placeId: string, level: number): Promise<CampusResult> {
  if (!isUuid(placeId) || !Number.isInteger(level) || level < 1 || level > 4) return { ok: false, error: "Invalid request." };
  const me = await getCurrentUser();
  if (!me) return { ok: false, error: "Please log in to report." };
  const supabase = await createClient();
  const { error } = await supabase.from("crowd_reports").insert({ place_id: placeId, level });
  if (error) return { ok: false, error: friendlyError(error.message) };
  return { ok: true };
}

/** Manager: publish "You said ... We did ...". */
export async function addUpdate(placeId: string, issue: string, action: string): Promise<CampusResult> {
  const i = String(issue ?? "").trim(), a = String(action ?? "").trim();
  if (!isUuid(placeId)) return { ok: false, error: "Invalid outlet." };
  if (i.length < 3 || i.length > 140) return { ok: false, error: "Describe what students said in 3 to 140 characters." };
  if (a.length < 3 || a.length > 240) return { ok: false, error: "Describe what you did in 3 to 240 characters." };
  const me = await getCurrentUser();
  if (!me || !(me.role === "admin" || (me.role === "manager" && me.managedPlaceIds.includes(placeId)))) return { ok: false, error: "Only the outlet manager can post updates." };
  const supabase = await createClient();
  const { error } = await supabase.from("outlet_updates").insert({ place_id: placeId, issue: i, action: a });
  if (error) return { ok: false, error: "Could not save. Please try again." };
  revalidatePath("/manager"); revalidatePath("/places", "layout");
  return { ok: true };
}

export async function deleteUpdate(id: string): Promise<CampusResult> {
  if (!isUuid(id)) return { ok: false, error: "Invalid update." };
  const me = await getCurrentUser();
  if (!me || (me.role !== "manager" && me.role !== "admin")) return { ok: false, error: "Only the outlet manager can remove updates." };
  const supabase = await createClient();
  const { error } = await supabase.from("outlet_updates").delete().eq("id", id); // RLS: only your own outlet's rows
  if (error) return { ok: false, error: "Could not remove it." };
  revalidatePath("/manager"); revalidatePath("/places", "layout");
  return { ok: true };
}
