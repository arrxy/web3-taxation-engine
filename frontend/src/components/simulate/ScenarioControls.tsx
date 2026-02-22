"use client";

import type { ScenarioInput } from "@/types";
import HudCard from "@/components/ui/HudCard";

type Props = {
  input: ScenarioInput;
  onChange: (i: Partial<ScenarioInput>) => void;
};

export default function ScenarioControls({ input, onChange }: Props) {
  return (
    <HudCard className="p-5 space-y-4">
      <h3 className="text-sm font-semibold text-[var(--text)]">Scenario controls</h3>
      <div>
        <label className="text-xs text-[var(--muted)] block mb-1">Start date</label>
        <input
          type="date"
          value={input.startDate.slice(0, 10)}
          onChange={(e) => onChange({ startDate: e.target.value })}
          className="w-full rounded bg-[var(--panel2)] border border-[var(--borderSoft)] px-3.5 py-2.5 text-[var(--text)] text-sm"
        />
      </div>
      <div>
        <label className="text-xs text-[var(--muted)] block mb-1">Horizon (quarters)</label>
        <select
          value={input.horizonQuarters}
          onChange={(e) => onChange({ horizonQuarters: Number(e.target.value) as 1 | 2 | 3 | 4 })}
          className="w-full rounded bg-[var(--panel2)] border border-[var(--borderSoft)] px-3.5 py-2.5 text-[var(--text)] text-sm"
        >
          {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>{n} quarter{n > 1 ? "s" : ""}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs text-[var(--muted)] block mb-1">Asset filter</label>
        <select
          value={input.assetFilter}
          onChange={(e) => onChange({ assetFilter: e.target.value as "all" | "selected" })}
          className="w-full rounded bg-[var(--panel2)] border border-[var(--borderSoft)] px-3.5 py-2.5 text-[var(--text)] text-sm"
        >
          <option value="all">All assets</option>
          <option value="selected">Selected only</option>
        </select>
      </div>
      <div>
        <label className="text-xs text-[var(--muted)] block mb-1">Bracket % (optional)</label>
        <input
          type="number"
          min={0}
          max={100}
          value={input.bracketPercent ?? ""}
          onChange={(e) => onChange({ bracketPercent: e.target.value ? Number(e.target.value) : undefined })}
          placeholder="e.g. 22"
          className="w-full rounded bg-[var(--panel2)] border border-[var(--borderSoft)] px-3.5 py-2.5 text-[var(--text)] text-sm placeholder-[var(--muted)]"
        />
      </div>
    </HudCard>
  );
}
