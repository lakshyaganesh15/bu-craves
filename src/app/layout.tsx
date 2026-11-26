import type { Metadata, Viewport } from "next";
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
        <TopBar isAdmin={me?.role === "admin"} loggedIn={!!me} />
        <main className="mx-auto w-full max-w-4xl px-4 pb-28 pt-5 md:pb-12">{children}</main>
        <BottomNav />
      </body>
    </html>
  );
}
