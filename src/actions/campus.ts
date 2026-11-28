"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/session";
import { isUuid } from "@/lib/validation";
import { isMeal } from "@/lib/menu";
import { istTimeToIso } from "@/lib/status";
import { todayIST } from "@/lib/dates";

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

/** Manager: post the official crowd level, expected wait, and when new orders open again (today, India time). */
export async function setOutletStatus(placeId: string, input: { level: number | null; waitMinutes: number | null; pausedAt: string; note: string }): Promise<CampusResult> {
  if (!isUuid(placeId)) return { ok: false, error: "Invalid outlet." };
  const { level, waitMinutes } = input;
  const note = String(input.note ?? "").trim();
  if (level !== null && (!Number.isInteger(level) || level < 1 || level > 4)) return { ok: false, error: "Pick a crowd level." };
  if (waitMinutes !== null && (!Number.isInteger(waitMinutes) || waitMinutes < 0 || waitMinutes > 180)) return { ok: false, error: "Wait time must be 0 to 180 minutes." };
  if (note.length > 100) return { ok: false, error: "Keep the note under 100 characters." };
  let pausedUntil: string | null = null;
  if (input.pausedAt) {
    pausedUntil = istTimeToIso(input.pausedAt, todayIST());
    if (!pausedUntil) return { ok: false, error: "Pick a time later today for when orders open again." };
  }
  if (level === null && waitMinutes === null && !pausedUntil && !note) return { ok: false, error: "Set at least one thing: crowd, wait time, a reopen time or a note." };
  const me = await getCurrentUser();
  if (!me || !(me.role === "admin" || (me.role === "manager" && me.managedPlaceIds.includes(placeId)))) return { ok: false, error: "Only the outlet manager can post a status." };
  const supabase = await createClient();
  const { error } = await supabase.from("outlet_status").upsert(
    { place_id: placeId, level, wait_minutes: waitMinutes, paused_until: pausedUntil, note: note || null, updated_at: new Date().toISOString(), updated_by: me.id }, { onConflict: "place_id" });
  if (error) return { ok: false, error: "Could not save. Please try again." };
  revalidatePath("/manager"); revalidatePath("/places", "layout");
  return { ok: true };
}

export async function clearOutletStatus(placeId: string): Promise<CampusResult> {
  if (!isUuid(placeId)) return { ok: false, error: "Invalid outlet." };
  const me = await getCurrentUser();
  if (!me || !(me.role === "admin" || (me.role === "manager" && me.managedPlaceIds.includes(placeId)))) return { ok: false, error: "Only the outlet manager can clear the status." };
  const supabase = await createClient();
  const { error } = await supabase.from("outlet_status").delete().eq("place_id", placeId);
  if (error) return { ok: false, error: "Could not clear it." };
  revalidatePath("/manager"); revalidatePath("/places", "layout");
  return { ok: true };
}

/** Manager: one public reply per review. Saving again edits it. */
export async function replyToReview(reviewId: string, placeId: string, body: string): Promise<CampusResult> {
  const text = String(body ?? "").trim();
  if (!isUuid(reviewId) || !isUuid(placeId)) return { ok: false, error: "Invalid request." };
  if (text.length < 2 || text.length > 300) return { ok: false, error: "Write a reply of 2 to 300 characters." };
  const me = await getCurrentUser();
  if (!me || !(me.role === "admin" || (me.role === "manager" && me.managedPlaceIds.includes(placeId)))) return { ok: false, error: "Only the outlet manager can reply." };
  const supabase = await createClient();
  const { error } = await supabase.from("review_replies").upsert(
    { review_id: reviewId, place_id: placeId, body: text, created_by: me.id, updated_at: new Date().toISOString() }, { onConflict: "review_id" });
  if (error) return { ok: false, error: "Could not save the reply. Please try again." };
  revalidatePath("/manager"); revalidatePath("/places", "layout");
  return { ok: true };
}

export async function deleteReply(reviewId: string): Promise<CampusResult> {
  if (!isUuid(reviewId)) return { ok: false, error: "Invalid request." };
  const me = await getCurrentUser();
  if (!me || (me.role !== "manager" && me.role !== "admin")) return { ok: false, error: "Only the outlet manager can remove replies." };
  const supabase = await createClient();
  const { error } = await supabase.from("review_replies").delete().eq("review_id", reviewId); // RLS: own outlet only
  if (error) return { ok: false, error: "Could not remove it." };
  revalidatePath("/manager"); revalidatePath("/places", "layout");
  return { ok: true };
}
