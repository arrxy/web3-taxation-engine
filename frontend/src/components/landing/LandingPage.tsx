"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppState } from "@/state/AppState";
import { ingestWallet } from "@/api/client";

const PANELS = [
  {
    title: "Portfolio",
    value: "$25,900",
    sub: "Total value",
    side: "left",
    top: "22%",
    accent: "cyan",
    icon: "chart",
  },
  {
    title: "Compliance",
    value: "Risk 42",
    sub: "Overall score",
    side: "right",
    top: "24%",
    accent: "magenta",
    icon: "shield",
  },
  {
    title: "Simulation",
    value: "3 Scenarios",
    sub: "Saved",
    side: "left",
    top: "60%",
    accent: "magenta",
    icon: "vortex",
  },
  {
    title: "Reporting",
    value: "Live 00",
    sub: "Real-time",
    side: "right",
    top: "62%",
    accent: "cyan",
    icon: "globe",
  },
] as const;

export default function LandingPage() {
  const router = useRouter();
  const { setStatus, setHasUploaded, setWalletData, setWalletAddress } = useAppState();
  const [addressInput, setAddressInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = addressInput.trim();
    if (!trimmed) {
      setError("Please enter a wallet address.");
      return;
    }
    setError(null);
    setLoading(true);
    setStatus("processing");
    try {
      const response = await ingestWallet(trimmed);
      setWalletData(response);
      setWalletAddress(trimmed);
      setHasUploaded(true);
      setStatus("ready");
      router.replace("/portfolio");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setError(message);
      setStatus("ready");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center px-4 md:px-6 py-12 md:py-16 text-center relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
        {PANELS.map((panel, idx) => (
          <div
            key={panel.title}
            className={`hidden xl:block absolute w-80 h-52 rounded-xl overflow-hidden ${
              panel.accent === "cyan"
                ? "border border-[var(--cardBorder)] shadow-[0_0_20px_rgba(52,204,219,0.2)]"
                : "border border-[var(--magenta)]/80 shadow-[0_0_20px_rgba(255,63,208,0.2)]"
            }`}
            style={{
              top: panel.top,
              left: panel.side === "left" ? "5%" : undefined,
              right: panel.side === "right" ? "5%" : undefined,
              animation: `fade-in-up 0.8s ease-out ${0.12 * idx}s forwards, float-card ${7 + idx}s ease-in-out ${0.9 + idx * 1.2}s infinite`,
              opacity: 0,
              background: "linear-gradient(145deg, rgba(8, 25, 45, 0.85), rgba(6, 19, 37, 0.7))",
              backdropFilter: "blur(14px)",
            }}
          >
            {/* Inner grid pattern */}
            <div
              className="absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage: `linear-gradient(rgba(57,243,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(57,243,255,0.4) 1px, transparent 1px)`,
                backgroundSize: "12px 12px",
              }}
            />
            <div className="hud-grid-frame" />
            <div className="relative p-5 text-left flex flex-col h-full">
              <div className="flex items-start justify-between gap-2">
                <p className="font-[var(--font-orbitron)] uppercase tracking-[0.12em] text-[var(--muted)] text-sm font-medium">
                  {panel.title}
                </p>
                {/* Mini icon */}
                {panel.icon === "chart" && (
                  <svg className="w-12 h-12 text-[var(--cyan)]/60 shrink-0" viewBox="0 0 32 32" fill="none" strokeWidth="2">
                    <circle cx="16" cy="16" r="12" stroke="currentColor" opacity="0.5" />
                    <path d="M16 8v8l5-4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M10 20h12" stroke="currentColor" opacity="0.6" />
                  </svg>
                )}
                {panel.icon === "shield" && (
                  <svg className="w-12 h-12 text-[var(--magenta)]/60 shrink-0" viewBox="0 0 32 32" fill="none" strokeWidth="2">
                    <path d="M16 4L6 8v6c0 6 4 10 10 12 6-2 10-6 10-12V8L16 4z" stroke="currentColor" fill="none" opacity="0.7" />
                    <path d="M12 16l3 3 6-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                {panel.icon === "vortex" && (
                  <svg className="w-12 h-12 text-[var(--magenta)]/60 shrink-0" viewBox="0 0 32 32" fill="none" strokeWidth="2">
                    <path d="M16 6a10 10 0 010 20 10 10 0 010-20" stroke="currentColor" opacity="0.6" />
                    <path d="M16 10a6 6 0 010 12 6 6 0 010-12" stroke="currentColor" opacity="0.8" />
                    <circle cx="16" cy="16" r="2.5" fill="currentColor" opacity="0.7" />
                  </svg>
                )}
                {panel.icon === "globe" && (
                  <svg className="w-12 h-12 text-[var(--cyan)]/60 shrink-0" viewBox="0 0 32 32" fill="none" strokeWidth="2">
                    <ellipse cx="16" cy="16" rx="11" ry="6" stroke="currentColor" opacity="0.6" />
                    <path d="M5 16h22M16 10c-4 2-6 6-6 6s2 4 6 6c4-2 6-6 6-6s-2-4-6-6" stroke="currentColor" opacity="0.5" />
                  </svg>
                )}
              </div>
              <p className={`mt-2 text-3xl font-[var(--font-orbitron)] font-bold ${
                panel.accent === "cyan" ? "text-[var(--cyan)] drop-shadow-[0_0_14px_var(--glowCyan)]" : "text-[var(--magenta)] drop-shadow-[0_0_14px_var(--glowMagenta)]"
              }`}>
                {panel.value}
              </p>
              <p className="mt-1 text-xs uppercase tracking-wider text-[var(--muted)]/90 font-medium">{panel.sub}</p>
              {/* Decorative arc / progress bar at bottom */}
              <div className="mt-auto pt-3 flex gap-1">
                <div
                  className="h-1 rounded-full flex-1 max-w-[60%] opacity-60"
                  style={{
                    background: panel.accent === "cyan"
                      ? "linear-gradient(90deg, var(--cyan), transparent)"
                      : "linear-gradient(90deg, var(--magenta), transparent)",
                  }}
                />
                <div className="h-1 w-4 rounded-full bg-[var(--muted)]/30" />
                <div className="h-1 w-3 rounded-full bg-[var(--muted)]/20" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="relative z-10 max-w-3xl mx-auto space-y-7 md:space-y-8">
        <div
          className="w-20 h-20 rounded-2xl border border-[var(--borderCyan)] bg-[var(--cyan)]/10 flex items-center justify-center mx-auto text-4xl text-[var(--cyan)] shadow-[0_0_24px_var(--glowCyan)] animate-float"
          style={{ animationDelay: "0.2s" }}
        >
          ₿
        </div>

        <h1
          className="text-4xl md:text-6xl font-[var(--font-orbitron)] tracking-tight gradient-text opacity-0"
          style={{ animation: "fade-in-up 0.7s ease-out 0.1s forwards", textShadow: "0 0 24px var(--glowCyan), 0 0 52px var(--glowCyan)" }}
        >
          Autonomous Crypto Tax & Liquidation Intelligence
        </h1>

        <p
          className="neon-subtitle text-xs md:text-sm uppercase opacity-0"
          style={{ animation: "fade-in 0.6s ease-out 0.2s forwards" }}
        >
          Decentralized | Secure | Intelligent
        </p>

        <p
          className="text-base md:text-lg text-[var(--muted)] leading-relaxed max-w-2xl mx-auto opacity-0"
          style={{ animation: "fade-in 0.6s ease-out 0.3s forwards" }}
        >
          An AI system that reconstructs crypto transaction histories across wallets and exchanges,
          then recommends tax-aware liquidation strategies and compliance insights.
        </p>

        <ul
          className="text-left text-[var(--muted)] space-y-3 max-w-xl mx-auto opacity-0"
          style={{ animation: "fade-in 0.6s ease-out 0.42s forwards" }}
        >
          {[
            "Reconstruct transactions from Binance, Phantom, Jupiter",
            "Tax estimates and scenario simulation",
            "AI strategy and compliance insights",
          ].map((text, i) => (
            <li key={i} className="flex items-center gap-3 group">
              <span className="w-2 h-2 rounded-full bg-[var(--cyan)] shrink-0 group-hover:scale-125 transition-transform shadow-[0_0_8px_var(--glowCyan)]" />
              <span>{text}</span>
            </li>
          ))}
        </ul>

        <p
          className="text-[var(--muted)] text-sm opacity-0"
          style={{ animation: "fade-in 0.6s ease-out 0.55s forwards" }}
        >
          Enter your wallet address to get started.
        </p>

        <form
          onSubmit={handleSubmit}
          className="w-full max-w-2xl mx-auto pt-6 opacity-0 flex flex-col sm:flex-row gap-3"
          style={{ animation: "fade-in-up 0.6s ease-out 0.62s forwards" }}
        >
          <div className="flex-1 min-w-0 rounded-xl overflow-hidden border border-[var(--borderSoft)]/60 shadow-[0_0_24px_rgba(57,243,255,0.08)]">
            <input
              type="text"
              value={addressInput}
              onChange={(e) => {
                setAddressInput(e.target.value);
                setError(null);
              }}
              placeholder="0x... or your wallet address"
              disabled={loading}
              className="input-glass w-full px-5 py-3.5 text-base placeholder:text-[var(--muted)] rounded-xl"
              aria-label="Wallet address"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="shrink-0 px-6 py-3.5 rounded-xl font-[var(--font-orbitron)] text-sm font-medium uppercase tracking-wider border border-[var(--borderCyan)] bg-[var(--cyan)]/15 text-[var(--cyan)] hover:bg-[var(--cyan)]/25 hover:border-[var(--cyan)]/80 transition-colors disabled:opacity-50 disabled:pointer-events-none shadow-[0_0_16px_var(--glowCyan)]"
          >
            {loading ? "Connecting…" : "Continue"}
          </button>
        </form>
        {error && (
          <p className="text-amber-400/90 text-sm mt-2 animate-fade-in" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
