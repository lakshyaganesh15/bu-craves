import { createBrowserClient } from "@supabase/ssr";

/** Browser Supabase client (anon key + the logged-in user's session cookie). Used only for the Kitchen view live demo (Realtime). */
export function createBrowserSupabase() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
