"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { todayIST } from "@/lib/dates";
import { isUuid, validateReview } from "@/lib/validation";
import type { PlaceType } from "@/lib/types";

export interface ActionResult {
  ok: boolean;
  error?: string;
  mode?: "created" | "updated";
  placeSlug?: string;
}

function friendly(message: string): string {
  if (/not on today/i.test(message)) return "That dish isn't on today's menu, so it can't be rated today.";
  if (/not started/i.test(message)) return "That meal hasn't started yet. You can rate it once it starts.";
  if (/choose the meal/i.test(message)) return "Please choose the meal.";
  if (/duplicate|unique/i.test(message)) return "You already rated this dish today. Reload to edit your review.";
  if (/belong/i.test(message)) return "That dish does not belong to the selected place.";
  if (/delivery/i.test(message)) return "Please check the delivery rating and tags.";
  if (/meal|tags_valid/i.test(message)) return "Please check the meal and tags.";
  if (/own outlet/i.test(message)) return "You manage this outlet, so you can't rate it. You can still rate other outlets.";
  if (/no longer open/i.test(message)) return "This item is no longer open for rating.";
  if (/removed/i.test(message)) return "This review was removed and can't be edited.";
  if (/row-level security|permission/i.test(message)) return "You don't have permission to do that.";
  return "Something went wrong. Please try again.";
}

/** Create today's review for a dish, or edit it if the student already reviewed that dish today (IST). */
export async function submitReview(raw: Record<string, unknown>): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "Please log in to rate." };

  if (!isUuid(raw.placeId) || !isUuid(raw.dishId)) return { ok: false, error: "Please choose a place and a dish." };

  // Look up the place + dish (server-side) to validate by place type and the dish→place link.
  const { data: dish } = await supabase
    .from("dishes").select("id, place_id, active, places!inner(id, slug, type, active)").eq("id", raw.dishId).maybeSingle();
  const place = dish && (Array.isArray(dish.places) ? dish.places[0] : dish.places);
  if (!dish || !place || dish.place_id !== raw.placeId) return { ok: false, error: "That dish does not belong to the selected place." };
  if (!dish.active || !place.active) return { ok: false, error: "This item is no longer open for rating." };

  const checked = validateReview(raw, place.type as PlaceType);
  if ("error" in checked) return { ok: false, error: checked.error };
  const v = checked.value;

  const { data: existing } = await supabase
    .from("reviews").select("id").eq("user_id", auth.user.id).eq("dish_id", v.dishId).eq("review_date", todayIST()).maybeSingle();

  const fields = {
    quality_rating: v.quality,
    delivery_rating: v.delivery,
    comment: v.comment,
    never_again: v.neverAgain,
    tags: v.tags,
    meal: v.meal,
  };

  let mode: "created" | "updated" = existing ? "updated" : "created";
  let error;
  if (existing) {
    ({ error } = await supabase.from("reviews").update(fields).eq("id", existing.id));
  } else {
    ({ error } = await supabase.from("reviews").insert({ ...fields, user_id: auth.user.id, place_id: v.placeId, dish_id: v.dishId }));
    if (error && /duplicate|unique/i.test(error.message)) {
      // Lost a race with a second tab: turn it into an edit.
      ({ error } = await supabase
        .from("reviews").update(fields).eq("user_id", auth.user.id).eq("dish_id", v.dishId).eq("review_date", todayIST()));
      mode = "updated";
    }
  }
  if (error) return { ok: false, error: friendly(error.message) };

  revalidatePath("/", "layout");
  return { ok: true, mode, placeSlug: place.slug };
}

/** Edit one of my existing reviews (from the Profile page). Ownership is enforced by RLS + the user_id filter. */
export async function updateMyReview(raw: Record<string, unknown>): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "Please log in." };
  if (!isUuid(raw.reviewId)) return { ok: false, error: "Review not found." };

  const { data: review } = await supabase
    .from("reviews").select("id, place_id, dish_id, meal, places!inner(type)").eq("id", raw.reviewId).eq("user_id", auth.user.id).maybeSingle();
  const place = review && (Array.isArray(review.places) ? review.places[0] : review.places);
  if (!review || !place) return { ok: false, error: "Review not found." };

  const checked = validateReview({ ...raw, placeId: review.place_id, dishId: review.dish_id, meal: raw.meal === undefined ? review.meal : raw.meal }, place.type as PlaceType);
  if ("error" in checked) return { ok: false, error: checked.error };
  const v = checked.value;
  const { data, error } = await supabase
    .from("reviews")
    .update({ quality_rating: v.quality, delivery_rating: v.delivery, comment: v.comment, never_again: v.neverAgain, tags: v.tags, meal: v.meal })
    .eq("id", review.id).eq("user_id", auth.user.id).select("id");
  if (error) return { ok: false, error: friendly(error.message) };
  if (!data?.length) return { ok: false, error: "You can only edit your own reviews." };
  revalidatePath("/", "layout");
  return { ok: true, mode: "updated" };
}

export async function deleteMyReview(reviewId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "Please log in." };
  if (!isUuid(reviewId)) return { ok: false, error: "Review not found." };
  const { data, error } = await supabase.from("reviews").delete().eq("id", reviewId).eq("user_id", auth.user.id).select("id");
  if (error) return { ok: false, error: friendly(error.message) };
  if (!data?.length) return { ok: false, error: "You can only delete your own reviews." };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function reportReview(reviewId: string, reason: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "Please log in to report a review." };
  if (!isUuid(reviewId)) return { ok: false, error: "Review not found." };
  const r = typeof reason === "string" ? reason.trim() : "";
  if (r.length < 3 || r.length > 300) return { ok: false, error: "Please give a short reason (3–300 characters)." };
  const { error } = await supabase.from("review_reports").insert({ review_id: reviewId, reporter_id: auth.user.id, reason: r });
  if (error) {
    if (/duplicate|unique/i.test(error.message)) return { ok: false, error: "You already reported this review." };
    if (/own review/i.test(error.message)) return { ok: false, error: "You can't report your own review." };
    return { ok: false, error: "Could not send the report. Please try again." };
  }
  return { ok: true };
}
