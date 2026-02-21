"use client";

export type Phase = 1 | 2 | 3 | 4 | 5;
const PHASE_LABELS: Record<Phase, string> = {
  1: "PHASE 1 Stage 1: Assessment... COMPLETE",
  2: "PHASE 2 Stage 2: Data Engine... COMPLETE",
  3: "PHASE 3 Stage 3: Scenarios... COMPLETE",
  4: "PHASE 3 Stage 3: Sponsors... COMPLETE",
  5: "PHASE 5 Demo... COMPLETE",
};

export default function Footer({ phase = 1 }: { phase?: Phase }) {
  return (
    <footer className="mt-auto border-t border-[var(--borderSoft)] bg-[var(--panel3)]/85 backdrop-blur-lg px-6 py-4">
      <div className="flex flex-wrap items-center justify-between gap-4 max-w-7xl mx-auto">
        <div className="flex items-center gap-6">
          <span className="text-[var(--muted)] text-[11px] font-[var(--font-orbitron)] uppercase tracking-[0.12em]">TrueMarkets</span>
          <span className="text-[var(--muted)] text-[11px] font-[var(--font-orbitron)] uppercase tracking-[0.12em]">Nemotron</span>
          <span className="text-[var(--muted)] text-[11px] font-[var(--font-orbitron)] uppercase tracking-[0.12em]">August</span>
        </div>
        <div className="text-[var(--muted)] text-[11px]">
          <span className="font-[var(--font-orbitron)] text-[var(--cyan)] uppercase tracking-[0.12em]">48 Hour Build Roadmap</span>
          <span className="ml-2">{PHASE_LABELS[phase]}</span>
        </div>
      </div>
    </footer>
  );
}
