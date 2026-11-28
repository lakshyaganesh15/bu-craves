"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/session";
import { isUuid } from "@/lib/validation";

export interface BillLine { name: string; qty: number; price: number }
export interface CreatedBill { id: string; no: number; total: number; at: string; items: BillLine[] }
export type BillResult = { ok: true; bill: CreatedBill } | { ok: false; error: string };

/** Creates one bill for an outlet. The database re-checks the manager, the dishes and the prices. */
export async function createBill(placeId: string, items: { dishId: string; qty: number }[]): Promise<BillResult> {
  if (!isUuid(placeId)) return { ok: false, error: "Invalid outlet." };
  if (!Array.isArray(items) || items.length < 1 || items.length > 30) return { ok: false, error: "Add 1 to 30 items." };
  for (const i of items) if (!isUuid(i.dishId) || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 50) return { ok: false, error: "Check the items and quantities." };
  const me = await getCurrentUser();
  if (!me || !(me.role === "admin" || (me.role === "manager" && me.managedPlaceIds.includes(placeId)))) return { ok: false, error: "Only the outlet manager can bill." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_bill", { p_place: placeId, p_items: items.map((i) => ({ dish_id: i.dishId, qty: i.qty })) });
  if (error || !data) return { ok: false, error: /does not belong/i.test(error?.message ?? "") ? "A dish is no longer on your menu. Refresh the page." : "Could not create the bill. Please try again." };
  const d = data as { id: string; bill_no: number; total: number | string; created_at: string; items: BillLine[] };
  revalidatePath("/manager/billing");
  return { ok: true, bill: { id: d.id, no: d.bill_no, total: Number(d.total), at: d.created_at, items: d.items.map((x) => ({ name: x.name, qty: Number(x.qty), price: Number(x.price) })) } };
}
