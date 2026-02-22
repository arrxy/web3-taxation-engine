"use client";

import type { ScenarioInput, TimeRangeMonths } from "@/types";
import HudCard from "@/components/ui/HudCard";

const TIME_RANGE_OPTIONS: { value: TimeRangeMonths; label: string }[] = [
  { value: 3, label: "3 months" },
  { value: 6, label: "6 months" },
  { value: 9, label: "9 months" },
  { value: 12, label: "12 months" },
];

type Props = {
  input: ScenarioInput;
  onChange: (i: Partial<ScenarioInput>) => void;
  portfolioAssets: string[];
};

export default function ScenarioControls({ input, onChange, portfolioAssets }: Props) {
  const timeRangeMonths = input.timeRangeMonths ?? 12;
  const selectedAssets = input.selectedAssets ?? [];
  const isLiquidateNow = input.preset === "sell_all";

  const handleTimeRangeChange = (value: TimeRangeMonths) => {
    const horizonQuarters = (value / 3) as 1 | 2 | 3 | 4;
    onChange({
      timeRangeMonths: value,
      horizonQuarters,
      startDate: new Date().toISOString().slice(0, 10),
    });
  };

  const handleAssetToggle = (asset: string) => {
    const next = selectedAssets.includes(asset)
      ? selectedAssets.filter((a) => a !== asset)
      : [...selectedAssets, asset];
    onChange({
      selectedAssets: next,
      assetFilter: next.length > 0 ? "selected" : "all",
    });
  };

  const handleSelectAllAssets = () => {
    if (selectedAssets.length === portfolioAssets.length) {
      onChange({ selectedAssets: [], assetFilter: "all" });
    } else {
      onChange({ selectedAssets: [...portfolioAssets], assetFilter: "selected" });
    }
  };

  return (
    <HudCard className="p-5 space-y-4">
      <h3 className="text-sm font-semibold text-[var(--text)]">Scenario controls</h3>

      {!isLiquidateNow ? (
        <div>
          <label className="text-xs text-[var(--muted)] block mb-1">Time range</label>
          <select
            value={timeRangeMonths}
            onChange={(e) => handleTimeRangeChange(Number(e.target.value) as TimeRangeMonths)}
            className="w-full rounded bg-[var(--panel2)] border border-[var(--borderSoft)] px-3.5 py-2.5 text-[var(--text)] text-sm"
          >
            {TIME_RANGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div>
          <label className="text-xs text-[var(--muted)] block mb-1">Execution window</label>
          <div className="w-full rounded bg-[var(--panel2)] border border-[var(--borderSoft)] px-3.5 py-2.5 text-[var(--muted)] text-sm">
            Immediate liquidation (single simulation quarter)
          </div>
        </div>
      )}

      <div>
        <label className="text-xs text-[var(--muted)] block mb-1">Asset filter</label>
        <div className="rounded bg-[var(--panel2)] border border-[var(--borderSoft)] p-2 max-h-48 overflow-y-auto">
          {portfolioAssets.length === 0 ? (
            <p className="text-[var(--muted)] text-xs py-2">No portfolio holdings. Load a wallet on Portfolio first.</p>
          ) : (
            <>
              <button
                type="button"
                onClick={handleSelectAllAssets}
                className="text-xs text-[var(--cyan)] hover:underline mb-2 block"
              >
                {selectedAssets.length === portfolioAssets.length ? "Deselect all" : "Select all"}
              </button>
              <div className="space-y-1.5">
                {portfolioAssets.map((asset) => (
                  <label key={asset} className="flex items-center gap-2 cursor-pointer text-sm text-[var(--text)]">
                    <input
                      type="checkbox"
                      checked={selectedAssets.includes(asset)}
                      onChange={() => handleAssetToggle(asset)}
                      className="rounded border-[var(--borderSoft)] bg-[var(--panel)] text-[var(--cyan)] focus:ring-[var(--cyan)]"
                    />
                    <span>{asset}</span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>
        {selectedAssets.length > 0 && (
          <p className="text-[var(--muted)] text-xs mt-1">
            {selectedAssets.length} of {portfolioAssets.length} selected
          </p>
        )}
      </div>
    </HudCard>
  );
}
