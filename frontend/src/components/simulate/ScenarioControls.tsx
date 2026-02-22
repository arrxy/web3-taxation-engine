"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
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
  const [assetDropdownOpen, setAssetDropdownOpen] = useState(false);
  const [timeRangeDropdownOpen, setTimeRangeDropdownOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const [timeRangeDropdownPosition, setTimeRangeDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const assetTriggerRef = useRef<HTMLButtonElement>(null);
  const assetDropdownRef = useRef<HTMLDivElement>(null);
  const timeRangeTriggerRef = useRef<HTMLButtonElement>(null);
  const timeRangeDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        assetDropdownOpen &&
        assetTriggerRef.current &&
        !assetTriggerRef.current.contains(target) &&
        assetDropdownRef.current &&
        !assetDropdownRef.current.contains(target)
      ) {
        setAssetDropdownOpen(false);
      }
      if (
        timeRangeDropdownOpen &&
        timeRangeTriggerRef.current &&
        !timeRangeTriggerRef.current.contains(target) &&
        timeRangeDropdownRef.current &&
        !timeRangeDropdownRef.current.contains(target)
      ) {
        setTimeRangeDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [assetDropdownOpen, timeRangeDropdownOpen]);

  const updateDropdownPosition = () => {
    if (assetTriggerRef.current) {
      const rect = assetTriggerRef.current.getBoundingClientRect();
      setDropdownPosition({ top: rect.bottom + 6, left: rect.left, width: rect.width });
    }
    if (timeRangeTriggerRef.current) {
      const rect = timeRangeTriggerRef.current.getBoundingClientRect();
      setTimeRangeDropdownPosition({ top: rect.bottom + 6, left: rect.left, width: rect.width });
    }
  };

  useEffect(() => {
    if (assetDropdownOpen && assetTriggerRef.current) updateDropdownPosition();
    if (timeRangeDropdownOpen && timeRangeTriggerRef.current) updateDropdownPosition();
  }, [assetDropdownOpen, timeRangeDropdownOpen]);

  useEffect(() => {
    if (!assetDropdownOpen && !timeRangeDropdownOpen) return;
    window.addEventListener("scroll", updateDropdownPosition, true);
    window.addEventListener("resize", updateDropdownPosition);
    return () => {
      window.removeEventListener("scroll", updateDropdownPosition, true);
      window.removeEventListener("resize", updateDropdownPosition);
    };
  }, [assetDropdownOpen, timeRangeDropdownOpen]);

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

  const labelClass = "text-xs text-[var(--muted)] font-[var(--font-orbitron)] uppercase tracking-[0.08em] block mb-2";
  const fieldClass = "text-sm text-[var(--text)] font-[var(--font-orbitron)]";

  return (
    <HudCard className="p-5 space-y-6">
      <h3 className="text-base font-semibold text-[var(--text)] font-[var(--font-orbitron)] mb-3">Scenario controls</h3>

      {!isLiquidateNow ? (
        <div>
          <label className={labelClass}>Time range</label>
          <div className="relative">
            <button
              ref={timeRangeTriggerRef}
              type="button"
              onClick={() => setTimeRangeDropdownOpen((o) => !o)}
              className={`w-full rounded-lg border px-4 py-3 text-left flex items-center justify-between gap-2 transition-all duration-200 ${fieldClass} bg-[var(--panel2)]/80 backdrop-blur-xl border-[var(--borderCyan)] text-[var(--text)] hover:bg-[var(--panel2)] hover:border-[var(--cyan)]/60 hover:shadow-[0_0_16px_var(--glowCyan)] focus:outline-none focus:ring-2 focus:ring-[var(--cyan)]/30`}
            >
              <span>{TIME_RANGE_OPTIONS.find((o) => o.value === timeRangeMonths)?.label ?? "12 months"}</span>
              <svg
                className={`w-4 h-4 text-[var(--muted)] shrink-0 transition-transform ${timeRangeDropdownOpen ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {timeRangeDropdownOpen &&
              typeof document !== "undefined" &&
              createPortal(
                <div
                  ref={timeRangeDropdownRef}
                  className="fixed z-[100] min-w-[220px] rounded-lg border border-[var(--borderCyan)] bg-[var(--panel)]/95 backdrop-blur-xl shadow-[0_0_24px_var(--glowCyan),0_8px_32px_rgba(0,0,0,0.4)] overflow-hidden py-2"
                  style={{
                    top: timeRangeDropdownPosition.top,
                    left: timeRangeDropdownPosition.left,
                    width: timeRangeDropdownPosition.width || 220,
                  }}
                >
                  {TIME_RANGE_OPTIONS.map((opt) => {
                    const selected = opt.value === timeRangeMonths;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          handleTimeRangeChange(opt.value);
                          setTimeRangeDropdownOpen(false);
                        }}
                        className={`w-full text-left px-4 py-2.5 flex items-center gap-2 transition-colors ${fieldClass} ${
                          selected
                            ? "bg-[var(--cyan)]/10 border-l-2 border-[var(--cyan)] text-[var(--cyan)]"
                            : "border-l-2 border-transparent hover:bg-[var(--panel2)]/80 text-[var(--text)]"
                        }`}
                      >
                        <span className="w-4 h-4 shrink-0 flex items-center justify-center">
                          {selected && (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>,
                document.body
              )}
          </div>
        </div>
      ) : (
        <div>
          <label className={labelClass}>Execution window</label>
          <div className={`w-full rounded-lg border border-[var(--borderCyan)] px-4 py-3 ${fieldClass} text-[var(--muted)] bg-[var(--panel2)]/80 backdrop-blur-xl`}>
            Immediate liquidation (single simulation quarter)
          </div>
        </div>
      )}

      <div className="pt-2">
        <label className={labelClass}>Asset filter</label>
        <div className="relative">
          <button
            ref={assetTriggerRef}
            type="button"
            onClick={() => portfolioAssets.length > 0 && setAssetDropdownOpen((o) => !o)}
            disabled={portfolioAssets.length === 0}
            className={`w-full rounded-lg border px-4 py-3 text-left flex items-center justify-between gap-2 transition-all duration-200 ${fieldClass} ${
              portfolioAssets.length === 0
                ? "bg-[var(--panel2)]/60 border-[var(--borderSoft)] text-[var(--muted)] cursor-not-allowed"
                : "bg-[var(--panel2)]/80 backdrop-blur-xl border-[var(--borderCyan)] text-[var(--text)] hover:bg-[var(--panel2)] hover:border-[var(--cyan)]/60 hover:shadow-[0_0_16px_var(--glowCyan)] focus:outline-none focus:ring-2 focus:ring-[var(--cyan)]/30"
            }`}
          >
            <span>
              {portfolioAssets.length === 0
                ? "No portfolio holdings"
                : selectedAssets.length === 0 || selectedAssets.length === portfolioAssets.length
                  ? "All assets"
                  : `${selectedAssets.length} of ${portfolioAssets.length} selected`}
            </span>
            {portfolioAssets.length > 0 && (
              <svg
                className={`w-4 h-4 text-[var(--muted)] shrink-0 transition-transform ${assetDropdownOpen ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            )}
          </button>

          {assetDropdownOpen &&
          portfolioAssets.length > 0 &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              ref={assetDropdownRef}
              className="fixed z-[100] w-[220px] rounded-lg border border-[var(--borderCyan)] bg-[var(--panel)]/95 backdrop-blur-xl shadow-[0_0_24px_var(--glowCyan),0_8px_32px_rgba(0,0,0,0.4)] overflow-hidden"
              style={{
                top: dropdownPosition.top,
                left: dropdownPosition.left,
              }}
            >
              <div className="px-2 pt-2 pb-1.5 border-b border-[var(--borderSoft)]">
                <button
                  type="button"
                  onClick={handleSelectAllAssets}
                  className={`w-full text-left text-xs font-medium text-[var(--cyan)] hover:text-[var(--text)] hover:bg-[var(--cyan)]/10 rounded px-2 py-1.5 transition-colors ${fieldClass}`}
                >
                  {selectedAssets.length === portfolioAssets.length ? "Deselect all" : "Select all"}
                </button>
              </div>
              <div className="max-h-52 overflow-y-auto px-2 py-1.5 space-y-0.5">
                {portfolioAssets.map((asset) => {
                  const checked = selectedAssets.includes(asset);
                  return (
                    <label
                      key={asset}
                      className={`flex items-center gap-2 cursor-pointer rounded px-2 py-1.5 transition-colors border ${fieldClass} ${
                        checked
                          ? "bg-[var(--cyan)]/10 border-[var(--borderCyan)] text-[var(--cyan)]"
                          : "border-transparent hover:bg-[var(--panel2)]/80 text-[var(--text)]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleAssetToggle(asset)}
                        className="rounded border-2 border-[var(--borderCyan)] bg-[var(--panel)] text-[var(--cyan)] focus:ring-2 focus:ring-[var(--cyan)]/50 accent-[var(--cyan)]"
                      />
                      <span>{asset}</span>
                    </label>
                  );
                })}
              </div>
            </div>,
            document.body
          )}
        </div>
      </div>
    </HudCard>
  );
}
