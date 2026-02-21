"use client";

import { useState } from "react";
import { useAppState } from "@/state/AppState";
import type { AiInsight } from "@/types";

const TABS = [
  { id: "claude", label: "Strategy" },
  { id: "nemotron", label: "Forecast" },
  { id: "august", label: "Compliance" },
] as const;

type Props = {
  claude: AiInsight | null;
  nemotron: AiInsight | null;
  august: AiInsight | null;
};

export default function SponsorTabs({ claude, nemotron, august }: Props) {
  const [active, setActive] = useState<(typeof TABS)[number]["id"]>("claude");
  const { setExplainability } = useAppState();

  const currentInsight = active === "claude" ? claude : active === "nemotron" ? nemotron : active === "august" ? august : null;

  const handleShowExplain = () => {
    if (currentInsight)
      setExplainability({
        inputsUsed: currentInsight.inputsUsed,
        coveragePercent: currentInsight.coveragePercent,
        timestamp: currentInsight.timestamp,
        title: `AI: ${currentInsight.sponsor}`,
        aiInsight: currentInsight,
      });
  };

  return (
    <div className="relative rounded-xl border border-[var(--cardBorder)] bg-[var(--panel)] backdrop-blur-md overflow-hidden shadow-[0_0_20px_rgba(52,204,219,0.25),0_0_40px_rgba(52,204,219,0.12)] hover:shadow-[0_0_28px_rgba(52,204,219,0.35),0_0_56px_rgba(52,204,219,0.18)] transition-shadow duration-300">
      <span className="absolute top-0 left-0 w-4 h-4 border-l-2 border-t-2 border-[var(--cyan)] opacity-80 rounded-tl" />
      <span className="absolute top-0 right-0 w-4 h-4 border-r-2 border-t-2 border-[var(--cyan)] opacity-80 rounded-tr" />
      <div className="flex border-b border-[var(--borderSoft)]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActive(t.id)}
            className={`px-5 py-3 text-sm font-medium transition-all duration-200 border-b-2 -mb-px ${active === t.id ? "text-[var(--cyan)] border-[var(--cyan)] bg-[var(--cyan)]/5" : "text-[var(--muted)] border-transparent hover:text-[var(--text)] hover:bg-[var(--panel2)]"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="p-5 min-h-[180px] relative">
        {currentInsight && (
          <>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {(currentInsight.inputsUsed ?? []).map((i) => (
                <span key={i} className="px-2.5 py-1 rounded bg-[var(--panel2)] border border-[var(--borderSoft)] text-[var(--muted)] text-xs">{i}</span>
              ))}
            </div>
            <p className="text-[var(--muted)] text-xs mb-3">Updated: {currentInsight.timestamp ? new Date(currentInsight.timestamp).toLocaleString() : "—"} · Coverage: {currentInsight.coveragePercent ?? "—"}%</p>
            {currentInsight.error && <p className="text-amber-400 text-sm mb-3">{currentInsight.error}</p>}
            <ul className="list-disc list-inside text-[var(--text)] text-sm space-y-1">
              {(currentInsight.summaryBullets ?? []).map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
            <button type="button" onClick={handleShowExplain} className="mt-3 text-xs text-[var(--cyan)] hover:underline">
              Show in Explainability
            </button>
          </>
        )}
      </div>
    </div>
  );
}
