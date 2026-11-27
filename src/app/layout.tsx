import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bricolage-grotesque/index.css";
import "@fontsource-variable/geist/index.css";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/silkscreen/400.css";
import "./globals.css";
import { config } from "@/lib/config";
import { getCurrentUser } from "@/lib/session";
import { BottomNav, TopBar } from "@/components/Nav";
import { SetupNeeded } from "@/components/SetupNeeded";
import { Footer } from "@/components/Footer";
import { Ambient } from "@/components/Ambient";

export const metadata: Metadata = {
  title: { default: "BU Craves — Campus food. Real opinions.", template: "%s · BU Craves" },
  description: "Rate campus mess, food outlets and outside restaurants. Make your voice count.",
};
export const viewport: Viewport = { themeColor: "#D94F30", width: "device-width", initialScale: 1 };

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
        <TopBar isAdmin={me?.role === "admin"} isManager={me?.role === "manager"} loggedIn={!!me} initial={(me?.fullName ?? "?").trim().charAt(0).toUpperCase()} />
        <main className="mx-auto w-full max-w-6xl px-4 pb-8 pt-5 md:pt-8">{children}</main>
        <Footer />
        <BottomNav />
        <Ambient />
      </body>
    </html>
  );
}
