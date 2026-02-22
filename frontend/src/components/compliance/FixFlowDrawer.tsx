"use client";

import type { RiskFlag } from "@/types";

type Props = {
  flag: RiskFlag | null;
  onClose: () => void;
  onResolve: (flagId: string, resolution: "fixed" | "ignored") => void;
};

export default function FixFlowDrawer({ flag, onClose, onResolve }: Props) {
  if (!flag) return null;
  const isMissingPrice = flag.category === "missing_price";
  const isUnclassified = flag.category === "unclassified_tx";
  const isDuplicate = flag.category === "duplicate";

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md glass-card border-l border-white/10 shadow-xl flex flex-col">
      <div className="p-4 border-b border-white/5 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-slate-200">Fix: {flag.title}</h3>
        <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-300">✕</button>
      </div>
      <div className="p-4 flex-1 overflow-y-auto text-sm text-slate-400">
        <p className="mb-4">{flag.description}</p>
        {isMissingPrice && (
          <div className="space-y-3">
            <p className="text-slate-300">Resolve missing price:</p>
            <button type="button" className="block w-full py-2 rounded-lg bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-sm font-medium">
              Fetch from TrueMarkets
            </button>
            <button type="button" className="block w-full py-2 rounded-lg bg-white/10 text-slate-300 border border-white/10 text-sm">
              Manual override
            </button>
          </div>
        )}
        {isUnclassified && (
          <div className="space-y-2">
            <p className="text-slate-300">Choose classification:</p>
            <select className="w-full rounded-lg bg-white/5 border border-white/10 px-3 py-2 text-slate-200">
              <option value="swap">Swap</option>
              <option value="transfer_in">Transfer in</option>
              <option value="transfer_out">Transfer out</option>
              <option value="buy">Buy</option>
              <option value="sell">Sell</option>
            </select>
          </div>
        )}
        {isDuplicate && (
          <div className="space-y-2">
            <button type="button" className="block w-full py-2 rounded-lg bg-white/10 text-slate-300 border border-white/10 text-sm">
              Merge
            </button>
            <button type="button" className="block w-full py-2 rounded-lg bg-white/10 text-slate-300 border border-white/10 text-sm">
              Ignore duplicate
            </button>
          </div>
        )}
      </div>
      <div className="p-4 border-t border-white/5 flex gap-2">
        <button type="button" onClick={() => onResolve(flag.id, "fixed")} className="flex-1 py-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-medium">
          Mark fixed
        </button>
        <button type="button" onClick={() => onResolve(flag.id, "ignored")} className="flex-1 py-2 rounded-lg bg-white/10 text-slate-300 border border-white/10">
          Ignore
        </button>
      </div>
    </div>
  );
}
