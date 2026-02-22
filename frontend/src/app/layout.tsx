import type { Metadata } from "next";
import "./globals.css";
import { AppStateProvider } from "@/state/AppState";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Autonomous Crypto Tax & Liquidation Intelligence",
  description:
    "An AI system that reconstructs crypto transaction histories across wallets and exchanges, then recommends tax-aware liquidation strategies and compliance insights.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen text-slate-100 font-[var(--font-exo)]">
        <AppStateProvider>
          <AppShell>{children}</AppShell>
        </AppStateProvider>
      </body>
    </html>
  );
}
