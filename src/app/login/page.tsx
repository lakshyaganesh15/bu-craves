import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { config } from "@/lib/config";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safe = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  if (await getCurrentUser()) redirect(safe);
  return <AuthForm mode="login" domain={config.allowedEmailDomain} next={safe} />;
}
