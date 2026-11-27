import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "./types";

export interface CurrentUser {
  id: string;
  fullName: string;
  role: Role;
  /** Places this user manages (empty unless role is manager). */
  managedPlaceIds: string[];
}

/** Current logged-in user + role (from the profiles table), or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", data.user.id).maybeSingle();
  const role: Role = profile?.role === "admin" ? "admin" : profile?.role === "manager" ? "manager" : "student";
  let managedPlaceIds: string[] = [];
  if (role === "manager") {
    const { data: rows } = await supabase.from("place_managers").select("place_id").eq("user_id", data.user.id);
    managedPlaceIds = (rows ?? []).map((r) => r.place_id as string);
  }
  return { id: data.user.id, fullName: profile?.full_name ?? "Student", role, managedPlaceIds };
});
