"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/session";
import { isUuid, slugify, validateDishInput, validatePlaceInput } from "@/lib/validation";
import { isMeal } from "@/lib/menu";

export interface AdminResult {
  ok: boolean;
  error?: string;
  message?: string;
}

async function requireAdmin() {
  const me = await getCurrentUser();
  return me?.role === "admin" ? me : null;
}

/** Admins manage everything; a manager only their own outlet(s). The database enforces the same rule. */
async function requireManagerOf(placeId: string) {
  const me = await getCurrentUser();
  if (!me) return null;
  if (me.role === "admin") return me;
  return me.role === "manager" && me.managedPlaceIds.includes(placeId) ? me : null;
}

const dbError = (m: string) =>
  /duplicate|unique/i.test(m) ? "That name already exists." : /row-level security|permission/i.test(m) ? "You can only change your own outlet." : "Could not save. Please try again.";

export async function savePlace(raw: Record<string, unknown>): Promise<AdminResult> {
  if (!(await requireAdmin())) return { ok: false, error: "Admins only." };
  const checked = validatePlaceInput(raw);
  if ("error" in checked) return { ok: false, error: checked.error };
  const v = checked.value;
  const supabase = await createClient();

  if (raw.id) {
    if (!isUuid(raw.id)) return { ok: false, error: "Invalid place." };
    const { data, error } = await supabase
      .from("places").update({ name: v.name, type: v.type, description: v.description, active: v.active }).eq("id", raw.id).select("id");
    if (error) return { ok: false, error: dbError(error.message) };
    if (!data?.length) return { ok: false, error: "Place not found." };
  } else {
    let slug = slugify(v.name);
    const { data: clash } = await supabase.from("places").select("id").eq("slug", slug).maybeSingle();
    if (clash) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    const { error } = await supabase.from("places").insert({ slug, name: v.name, type: v.type, description: v.description, active: v.active });
    if (error) return { ok: false, error: dbError(error.message) };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: raw.id ? "Place updated." : "Place added." };
}

export async function saveDish(raw: Record<string, unknown>): Promise<AdminResult> {
  const checked = validateDishInput(raw);
  if ("error" in checked) return { ok: false, error: checked.error };
  const v = checked.value;
  if (!(await requireManagerOf(v.placeId))) return { ok: false, error: "You can only change your own outlet." };
  const supabase = await createClient();
  const row = {
    place_id: v.placeId, name: v.name, category: v.category, price_inr: v.price, price_note: v.priceNote,
    food_pref: v.foodPref, verified: v.verified, active: v.active,
  };
  if (raw.id) {
    if (!isUuid(raw.id)) return { ok: false, error: "Invalid dish." };
    const { data, error } = await supabase.from("dishes").update(row).eq("id", raw.id).select("id");
    if (error) return { ok: false, error: dbError(error.message) };
    if (!data?.length) return { ok: false, error: "Dish not found." };
  } else {
    const { error } = await supabase.from("dishes").insert(row);
    if (error) return { ok: false, error: dbError(error.message) };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: raw.id ? "Dish updated." : "Dish added." };
}

/** Remove = hide the review everywhere (kept for audit) and mark every report on it as handled. */
export async function removeReportedReview(reportId: string): Promise<AdminResult> {
  if (!(await requireAdmin())) return { ok: false, error: "Admins only." };
  if (!isUuid(reportId)) return { ok: false, error: "Report not found." };
  const supabase = await createClient();
  const { data: report } = await supabase.from("review_reports").select("review_id").eq("id", reportId).maybeSingle();
  if (!report) return { ok: false, error: "Report not found." };
  const { error } = await supabase.from("reviews").update({ hidden: true }).eq("id", report.review_id);
  if (error) return { ok: false, error: dbError(error.message) };
  await supabase.from("review_reports").update({ status: "removed" }).eq("review_id", report.review_id).eq("status", "pending");
  revalidatePath("/", "layout");
  return { ok: true, message: "Review removed." };
}

export async function dismissReport(reportId: string): Promise<AdminResult> {
  if (!(await requireAdmin())) return { ok: false, error: "Admins only." };
  if (!isUuid(reportId)) return { ok: false, error: "Report not found." };
  const supabase = await createClient();
  const { error } = await supabase.from("review_reports").update({ status: "dismissed" }).eq("id", reportId);
  if (error) return { ok: false, error: dbError(error.message) };
  revalidatePath("/admin");
  return { ok: true, message: "Report dismissed." };
}

// ───────────── Weekly menu ─────────────

export async function addMenuItem(raw: { placeId: unknown; dishId: unknown; weekday: unknown; meal: unknown; date?: unknown }): Promise<AdminResult> {
  const weekday = Number(raw.weekday);
  if (!isUuid(raw.placeId) || !isUuid(raw.dishId) || !Number.isInteger(weekday) || weekday < 1 || weekday > 7 || !isMeal(raw.meal)) {
    return { ok: false, error: "Invalid menu entry." };
  }
  const date = typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) && !Number.isNaN(Date.parse(raw.date)) ? raw.date : null;
  if (raw.date != null && !date) return { ok: false, error: "Invalid date." };
  if (!(await requireManagerOf(raw.placeId))) return { ok: false, error: "You can only change your own outlet." };
  const supabase = await createClient();
  const { error } = await supabase.from("menu_items").insert({ place_id: raw.placeId, dish_id: raw.dishId, weekday, meal: raw.meal, ...(date ? { menu_date: date } : {}) });
  if (error) {
    if (/duplicate|unique/i.test(error.message)) return { ok: false, error: "That dish is already in this meal." };
    if (/belong/i.test(error.message)) return { ok: false, error: "That dish belongs to another place." };
    return { ok: false, error: "Could not add to the menu." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeMenuItem(id: string): Promise<AdminResult> {
  if (!isUuid(id)) return { ok: false, error: "Invalid menu entry." };
  const me = await getCurrentUser();
  if (!me || (me.role !== "admin" && me.role !== "manager")) return { ok: false, error: "Not allowed." };
  const supabase = await createClient();
  // RLS only lets a manager delete entries of their own outlet; 0 rows = not theirs.
  const { data, error } = await supabase.from("menu_items").delete().eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, error: "Could not remove." };
  revalidatePath("/", "layout");
  return { ok: true };
}
