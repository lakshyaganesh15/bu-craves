"use server";

import { redirect } from "next/navigation";
import { config } from "@/lib/config";
import { createClient } from "@/lib/supabase/server";
import { normaliseCampusEmail, validateFullName, validatePassword } from "@/lib/validation";

export interface AuthState {
  error?: string;
  info?: string;
}

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
};

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const domain = config.allowedEmailDomain;
  const email = normaliseCampusEmail(form.get("email"), domain);
  if (!email) return { error: `Please use your @${domain} email address.` };
  const fullName = validateFullName(form.get("fullName"));
  if (!fullName) return { error: "Please enter your full name (2–80 characters)." };
  const password = validatePassword(form.get("password"));
  if (!password) return { error: "Password must be 8–72 characters." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) {
    if (/already|registered/i.test(error.message)) return { error: "An account with this email already exists. Try logging in." };
    if (/rate limit/i.test(error.message)) return { error: "Too many sign-up emails sent. Please wait a few minutes and try again." };
    if (/database error/i.test(error.message)) return { error: `Only @${domain} email addresses can register.` };
    return { error: "Could not create your account. Please try again." };
  }
  if (!data.session) {
    return { info: "Account created! Check your inbox for a confirmation link, then log in." };
  }
  redirect(safeNext(form.get("next")));
}

export async function logIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const domain = config.allowedEmailDomain;
  const email = normaliseCampusEmail(form.get("email"), domain);
  if (!email) return { error: `Please use your @${domain} email address.` };
  const password = form.get("password");
  if (typeof password !== "string" || !password) return { error: "Please enter your password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/confirm/i.test(error.message)) return { error: "Please confirm your email first (check your inbox)." };
    return { error: "Incorrect email or password." };
  }
  redirect(safeNext(form.get("next")));
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
