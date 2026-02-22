"use client";

import Link from "next/link";
import BitcoinBackdrop from "@/components/ui/BitcoinBackdrop";
import ParticleField from "@/components/ui/ParticleField";
import StaticParticles from "@/components/ui/StaticParticles";

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-hud relative">
      <div className="bg-scanlines" aria-hidden />
      <div className="bg-noise" aria-hidden />
      <StaticParticles />
      <ParticleField />
      <div className="hud-shell-globe" aria-hidden />
      <BitcoinBackdrop />
      <div className="relative z-10 flex flex-col flex-1 min-h-0">
        <header className="sticky top-0 z-50 border-b border-[var(--borderSoft)] bg-[var(--panel3)]/90 backdrop-blur-xl shadow-[0_8px_28px_rgba(0,0,0,0.35)]">
          <div className="flex items-center justify-center h-16 px-4">
            <Link href="/" className="flex items-center gap-2 text-[var(--text)] font-semibold tracking-tight transition-all duration-200 hover:scale-105">
              <span className="w-9 h-9 rounded-md border border-[var(--borderCyan)] bg-[var(--cyan)]/10 flex items-center justify-center text-[var(--cyan)] text-sm shadow-[0_0_14px_var(--glowCyan)]">₿</span>
              <span className="hidden sm:inline font-[var(--font-orbitron)] text-sm md:text-base uppercase tracking-[0.16em] gradient-text">
                Crypto Tax Engine
              </span>
            </Link>
          </div>
        </header>
        <main className="flex-1 relative">{children}</main>
      </div>
    </div>
  );
}
