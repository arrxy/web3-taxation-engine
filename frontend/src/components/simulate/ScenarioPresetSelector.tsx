"use client";

import type { ScenarioPreset } from "@/types";
import HudCard from "@/components/ui/HudCard";

const PRESETS: { id: ScenarioPreset; label: string }[] = [
  { id: "sell_all", label: "Liquidate now" },
  { id: "sell_over_time", label: "Sell over time" },
  { id: "hold_longer", label: "Hold longer" },
];

type Props = {
  value: ScenarioPreset;
  onChange: (p: ScenarioPreset) => void;
};

export default function ScenarioPresetSelector({ value, onChange }: Props) {
  return (
    <HudCard className="p-5">
      <h3 className="text-base font-semibold text-[var(--text)] mb-4">Preset</h3>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onChange(p.id)}
            className={`px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
              value === p.id ? "bg-[var(--cyan)]/20 text-[var(--cyan)] border border-[var(--borderCyan)] shadow-[0_0_12px_var(--glowCyan)]" : "bg-[var(--panel2)] text-[var(--muted)] border border-[var(--borderSoft)] hover:bg-[var(--cyan)]/10 hover:text-[var(--text)] hover:border-[var(--borderCyan)]"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
    </HudCard>
  );
}
