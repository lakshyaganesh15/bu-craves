import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { config } from "@/lib/config";
import { getCurrentUser } from "@/lib/session";

export const metadata = { title: "Sign up" };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/");
  return <AuthForm mode="signup" domain={config.allowedEmailDomain} next="/" />;
}
