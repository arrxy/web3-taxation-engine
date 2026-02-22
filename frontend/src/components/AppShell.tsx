"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAppState } from "@/state/AppState";
import LandingLayout from "@/components/landing/LandingLayout";
import { HudBadge, HudButton } from "@/components/ui";
import BitcoinBackdrop from "@/components/ui/BitcoinBackdrop";
import ParticleField from "@/components/ui/ParticleField";
import StaticParticles from "@/components/ui/StaticParticles";

const NAV = [
  { href: "/portfolio", label: "Portfolio" },
  { href: "/simulate", label: "Simulate" },
  { href: "/compliance", label: "Compliance" },
];

function StatusPill({ status }: { status: "ready" | "processing" | "needs_review" }) {
  const labels = { ready: "Ready", processing: "Processing", needs_review: "Needs Review" };
  if (status === "ready") return <HudBadge variant="ready">{labels[status]}</HudBadge>;
  return (
    <HudBadge className={status === "processing" ? "animate-pulse-soft border-[var(--cyan)] text-[var(--cyan)]" : "border-amber-500/40 text-amber-400"}>
      {labels[status]}
    </HudBadge>
  );
}

function formatLastUpdate(d: Date | null) {
  if (!d) return "—";
  const now = new Date();
  const sec = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (sec < 60) return "Just now";
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { hasUploaded, setHasUploaded, status, lastPriceUpdate, explainability, explainabilityOpen, setExplainabilityOpen } = useAppState();

  const handleStartOver = () => {
    setHasUploaded(false);
    router.replace("/");
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!hasUploaded && pathname && pathname !== "/") {
      router.replace("/");
      return;
    }
    if (hasUploaded && pathname === "/") {
      router.replace("/portfolio");
    }
  }, [hasUploaded, pathname, router]);

  if (!hasUploaded) {
    if (pathname && pathname !== "/") {
      return (
        <LandingLayout>
          <div className="flex items-center justify-center min-h-[60vh] text-slate-400">Redirecting…</div>
        </LandingLayout>
      );
    }
    return <LandingLayout>{children}</LandingLayout>;
  }

  if (pathname === "/") {
    return (
      <LandingLayout>
        <div className="flex items-center justify-center min-h-[60vh] text-slate-400">Redirecting…</div>
      </LandingLayout>
    );
  }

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
        <div className="h-16 px-4 md:px-6 max-w-[1440px] mx-auto w-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/portfolio" className="flex items-center gap-2 text-[var(--text)] font-semibold tracking-tight transition-all duration-200 hover:scale-105">
              <span className="w-9 h-9 rounded-md border border-[var(--borderCyan)] bg-[var(--cyan)]/10 flex items-center justify-center text-[var(--cyan)] text-sm shadow-[0_0_14px_var(--glowCyan)]">₿</span>
              <span className="hidden sm:inline font-[var(--font-orbitron)] text-sm md:text-base uppercase tracking-[0.16em] gradient-text">
                Crypto Tax Engine
              </span>
            </Link>
            <StatusPill status={status} />
          </div>
          <nav className="hidden lg:flex items-center gap-1 p-1 rounded-lg border border-[var(--borderSoft)] bg-[var(--panel2)]/60">
            {NAV.map(({ href, label }) => {
              const active = pathname === href || (href !== "/upload" && (pathname ?? "").startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  className={`px-4 py-2 rounded-md text-xs font-medium transition-all duration-200 border font-[var(--font-orbitron)] uppercase tracking-[0.1em] ${
                    active
                      ? "bg-[var(--cyan)]/14 text-[var(--cyan)] border-[var(--borderCyan)] shadow-[0_0_12px_var(--glowCyan)]"
                      : "text-[var(--muted)] border-transparent hover:text-[var(--text)] hover:bg-[var(--panel2)]"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden md:inline text-xs text-[var(--muted)] font-[var(--font-orbitron)] tracking-[0.08em]">Last price: {formatLastUpdate(lastPriceUpdate)}</span>
            <HudButton
              variant={explainabilityOpen ? "primary" : "secondary"}
              onClick={() => setExplainabilityOpen(!explainabilityOpen)}
              className="text-xs py-1.5 px-3"
            >
              Explain
            </HudButton>
            <HudButton variant="ghost" onClick={handleStartOver} className="text-xs py-1.5 px-3">
              Start over
            </HudButton>
          </div>
        </div>
        <div className="lg:hidden px-4 md:px-6 pb-3">
          <nav className="flex items-center gap-2 overflow-x-auto">
            {NAV.map(({ href, label }) => {
              const active = pathname === href || (href !== "/upload" && (pathname ?? "").startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  className={`px-3 py-1.5 whitespace-nowrap rounded-md text-[11px] font-medium transition-all duration-200 border font-[var(--font-orbitron)] uppercase tracking-[0.1em] ${
                    active
                      ? "bg-[var(--cyan)]/14 text-[var(--cyan)] border-[var(--borderCyan)] shadow-[0_0_10px_var(--glowCyan)]"
                      : "text-[var(--muted)] border-[var(--borderSoft)] hover:text-[var(--text)] hover:bg-[var(--panel2)]"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        <main className="flex-1 flex min-w-0 relative z-10">
          <div className="flex-1 p-4 md:p-6 overflow-auto">
            <div className="max-w-[1320px] mx-auto">{children}</div>
          </div>

          {/* Explainability Drawer */}
          <div
            className={`shrink-0 border-l border-[var(--borderSoft)] transition-all duration-300 overflow-hidden ${explainabilityOpen ? "w-80" : "w-0"}`}
            style={{ minWidth: explainabilityOpen ? 320 : 0 }}
          >
            <div className="h-full w-80 border-l border-[var(--borderCyan)] bg-[var(--panel3)] backdrop-blur-xl p-4 overflow-y-auto rounded-l-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-[var(--text)] font-[var(--font-orbitron)] uppercase tracking-[0.1em]">Explainability</h3>
                <button type="button" onClick={() => setExplainabilityOpen(false)} className="text-[var(--muted)] hover:text-[var(--text)]">
                  ✕
                </button>
              </div>
              {explainability ? (
                <div className="space-y-4 text-sm">
                  {explainability.title && <p className="font-medium text-[var(--text)]">{explainability.title}</p>}
                  {(() => {
                    const exclude = ["portfolio snapshot", "transactions", "scenario result", "price history"];
                    const filtered = (explainability.inputsUsed ?? []).filter((i) => !exclude.includes(i.toLowerCase()));
                    return filtered.length > 0 ? (
                      <div>
                        <p className="text-[var(--muted)] text-xs uppercase tracking-wider mb-1">Inputs used</p>
                        <div className="flex flex-wrap gap-1">
                          {filtered.map((i) => (
                            <span key={i} className="px-2 py-0.5 rounded bg-[var(--panel2)] text-[var(--text)] text-xs border border-[var(--borderSoft)]">{i}</span>
                          ))}
                        </div>
                      </div>
                    ) : null;
                  })()}
                  {explainability.assumptions && explainability.assumptions.length > 0 && (
                    <div>
                      <p className="text-[var(--muted)] text-xs uppercase tracking-wider mb-1">Assumptions</p>
                      <ul className="list-disc list-inside text-[var(--muted)] space-y-0.5">
                        {explainability.assumptions.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {explainability.coveragePercent != null && (
                    <p className="text-[var(--muted)]">Coverage: <span className="text-[var(--cyan)]">{explainability.coveragePercent}%</span></p>
                  )}
                  {explainability.timestamp && (
                    <p className="text-[var(--muted)] text-xs">Updated: {new Date(explainability.timestamp).toLocaleString()}</p>
                  )}
                  {explainability.aiInsight && (
                    <div className="pt-2 border-t border-[var(--borderSoft)]">
                      <p className="text-[var(--muted)] text-xs uppercase tracking-wider mb-1">AI ({explainability.aiInsight.sponsor})</p>
                      {explainability.aiInsight.error && <p className="text-amber-400 text-xs">{explainability.aiInsight.error}</p>}
                      <ul className="list-disc list-inside text-[var(--muted)] text-xs space-y-0.5">
                        {(explainability.aiInsight.summaryBullets || []).slice(0, 3).map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[var(--muted)] text-sm">Select an AI output or metric to see inputs, assumptions, and coverage.</p>
              )}
            </div>
          </div>
        </main>
      </div>
      </div>
    </div>
  );
}
