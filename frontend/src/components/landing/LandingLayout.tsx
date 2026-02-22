"use client";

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
        <main className="flex-1 relative">{children}</main>
      </div>
    </div>
  );
}
