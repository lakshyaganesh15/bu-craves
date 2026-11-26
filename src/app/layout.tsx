import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import "./globals.css";
import { config } from "@/lib/config";
import { getCurrentUser } from "@/lib/session";
import { BottomNav, TopBar } from "@/components/Nav";
import { SetupNeeded } from "@/components/SetupNeeded";

export const metadata: Metadata = {
  title: { default: "BU Craves — Eat Better. Order Smarter.", template: "%s · BU Craves" },
  description: "Rate campus mess, food points and outside restaurants. Make your voice count.",
};
export const viewport: Viewport = { themeColor: "#E85D32", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  if (!config.supabaseConfigured) {
    return (
      <html lang="en"><body><SetupNeeded /></body></html>
    );
  }
  const me = await getCurrentUser();
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <TopBar isAdmin={me?.role === "admin"} loggedIn={!!me} initial={(me?.fullName ?? "?").trim().charAt(0).toUpperCase()} />
        <main className="mx-auto w-full max-w-5xl px-4 pb-32 pt-5 md:pb-16 md:pt-8">{children}</main>
        <footer className="mx-auto hidden max-w-5xl px-4 pb-10 text-center text-xs text-ink/40 md:block">
          BU Craves · Made by students, for students of Bennett University
        </footer>
        <BottomNav />
      </body>
    </html>
  );
}
