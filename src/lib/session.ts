import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "./types";

export interface CurrentUser {
  id: string;
  fullName: string;
  role: Role;
}

/** Current logged-in user + role (from the profiles table), or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", data.user.id).maybeSingle();
  return {
    id: data.user.id,
    fullName: profile?.full_name ?? "Student",
    role: profile?.role === "admin" ? "admin" : "student",
  };
});
