"use client";

import { useState } from "react";
import type { AiInsight } from "@/types";

const TABS = [
  { id: "claude", label: "Strategy" },
  { id: "nemotron", label: "Forecast" },
] as const;

type Props = {
  claude: AiInsight | null;
  nemotron: AiInsight | null;
  loading?: boolean;
};

export default function SponsorTabs({ claude, nemotron, loading = false }: Props) {
  const [active, setActive] = useState<(typeof TABS)[number]["id"]>("claude");
  const currentInsight = active === "claude" ? claude : active === "nemotron" ? nemotron : null;

  return (
    <div className="relative flex flex-col rounded-xl border border-[var(--cardBorder)] bg-[var(--panel)] backdrop-blur-md overflow-hidden shadow-[0_0_20px_rgba(52,204,219,0.25),0_0_40px_rgba(52,204,219,0.12)] hover:shadow-[0_0_28px_rgba(52,204,219,0.35),0_0_56px_rgba(52,204,219,0.18)] transition-shadow duration-300">
      <span className="absolute top-0 left-0 w-4 h-4 border-l-2 border-t-2 border-[var(--cyan)] opacity-80 rounded-tl" />
      <span className="absolute top-0 right-0 w-4 h-4 border-r-2 border-t-2 border-[var(--cyan)] opacity-80 rounded-tr" />
      <div className="flex shrink-0 border-b border-[var(--borderSoft)]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActive(t.id)}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-all duration-200 border-b-2 -mb-px text-center ${active === t.id ? "text-[var(--cyan)] border-[var(--cyan)] bg-[var(--cyan)]/5" : "text-[var(--muted)] border-transparent hover:text-[var(--text)] hover:bg-[var(--panel2)]"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="p-5 min-h-[100px]">
        {loading ? (
          <div className="min-h-[120px] flex items-center justify-center">
            <div className="text-[var(--muted)]">Loading AI insights…</div>
          </div>
        ) : currentInsight ? (
          <ul className="list-disc list-inside text-[var(--text)] text-sm space-y-1">
            {(currentInsight.summaryBullets ?? []).map((b, i) => (
              <li key={i} className="leading-snug">{b}</li>
            ))}
          </ul>
        ) : (
          <div className="min-h-[80px] text-[var(--muted)] text-sm">Run a scenario to see insights.</div>
        )}
      </div>
    </div>
  );
}
