"use client";

import { useState } from "react";

export type ScenarioMode = "sellToday" | "holdLonger";

type Props = {
  asset?: string;
  assetValue?: string;
  quantity?: number;
  defaultLiquidateEntire?: boolean;
  /** When true, Hold Longer is selected on mount and onModeChange("holdLonger") is called */
  defaultHoldLonger?: boolean;
  onSellToday?: () => void;
  onHoldLonger?: () => void;
  onTaxLossHarvesting?: (enabled: boolean) => void;
  onLiquidateEntireChange?: (enabled: boolean) => void;
  onModeChange?: (mode: ScenarioMode) => void;
};

export default function ScenarioInputBox({
  asset = "SOL",
  assetValue = "$6,100",
  quantity = 500,
  defaultLiquidateEntire = false,
  defaultHoldLonger = false,
  onSellToday,
  onHoldLonger,
  onTaxLossHarvesting,
  onLiquidateEntireChange,
  onModeChange,
}: Props) {
  const [sellToday, setSellToday] = useState(!defaultHoldLonger);
  const [holdLonger, setHoldLonger] = useState(defaultHoldLonger);
  const [taxLossHarvesting, setTaxLossHarvesting] = useState(false);
  const [liquidateEntire, setLiquidateEntire] = useState(defaultLiquidateEntire);

  return (
    <div className="space-y-4 rounded-xl bg-slate-800/50 border border-slate-700/50 p-4">
      <h3 className="text-base font-semibold text-slate-300 uppercase tracking-wider">
        Input
      </h3>
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={liquidateEntire}
          onChange={(e) => {
            setLiquidateEntire(e.target.checked);
            onLiquidateEntireChange?.(e.target.checked);
          }}
          className="rounded border-slate-600 bg-slate-800 text-emerald-500"
        />
        <span className="text-sm text-slate-300 font-medium">Liquidate entire portfolio</span>
      </label>
      <div>
        <label className="text-xs text-slate-500 block mb-1">Crypto Asset</label>
        <div className="flex items-center gap-2 rounded-lg bg-slate-900/80 px-3 py-2 border border-slate-600">
          <span className="font-mono text-slate-200">{asset}</span>
          <span className="text-slate-400 text-sm">{assetValue}</span>
        </div>
      </div>
      <div>
        <label className="text-xs text-slate-500 block mb-1">Number of Assets</label>
        <input
          type="number"
          defaultValue={quantity}
          disabled={liquidateEntire}
          className="w-full rounded-lg bg-slate-900/80 px-3 py-2 border border-slate-600 text-slate-100 disabled:opacity-60"
        />
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setSellToday(true);
            setHoldLonger(false);
            onSellToday?.();
            onModeChange?.("sellToday");
          }}
          className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
            sellToday ? "bg-emerald-600 text-white" : "bg-slate-700 text-slate-300 hover:bg-slate-600"
          }`}
        >
          Sell Today
        </button>
        <button
          type="button"
          onClick={() => {
            setSellToday(false);
            setHoldLonger(true);
            onHoldLonger?.();
            onModeChange?.("holdLonger");
          }}
          className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
            holdLonger ? "bg-emerald-600 text-white" : "bg-slate-700 text-slate-300 hover:bg-slate-600"
          }`}
        >
          Hold Longer
        </button>
      </div>
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={taxLossHarvesting}
          onChange={(e) => {
            setTaxLossHarvesting(e.target.checked);
            onTaxLossHarvesting?.(e.target.checked);
          }}
          className="rounded border-slate-600 bg-slate-800 text-emerald-500"
        />
        <span className="text-sm text-slate-300">Apply Tax-Loss Harvesting</span>
      </label>
    </div>
  );
}
