"use client";

import { useState } from "react";
import type { Transaction } from "@/types";
import { formatDateTime } from "@/lib/format";
import HudCard from "@/components/ui/HudCard";

type Props = { transactions: Transaction[] };

export default function AuditTrailViewer({ transactions }: Props) {
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [view, setView] = useState<"raw" | "normalized" | "confidence">("raw");

  return (
    <HudCard className="overflow-hidden">
      <h3 className="text-base font-semibold text-[var(--text)] p-4 border-b border-[var(--borderSoft)]">Audit trail</h3>
      <div className="flex gap-2 p-2 border-b border-[var(--borderSoft)]">
        {(["raw", "normalized", "confidence"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`px-3 py-1.5 rounded text-xs font-medium capitalize transition-all duration-200 border ${view === v ? "bg-[var(--cyan)]/20 text-[var(--cyan)] border-[var(--borderCyan)]" : "text-[var(--muted)] border-transparent hover:text-[var(--text)] hover:bg-[var(--panel2)]"}`}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
        <div className="overflow-y-auto max-h-80">
          {transactions.slice(0, 15).map((tx) => (
            <div
              key={tx.id}
              onClick={() => setSelected(tx)}
              className={`px-4 py-2 border-b border-[var(--borderSoft)] cursor-pointer text-sm transition-colors ${selected?.id === tx.id ? "bg-[var(--cyan)]/10 text-[var(--cyan)]" : "text-[var(--muted)] hover:bg-[var(--cyan)]/5"}`}
            >
              {tx.id} · {tx.txType} · {formatDateTime(tx.timestamp)}
            </div>
          ))}
        </div>
        <div className="p-4 bg-[var(--panel2)] text-xs font-mono text-[var(--muted)] overflow-x-auto border-l border-[var(--borderSoft)] min-h-[120px]">
          {selected ? (
            view === "raw" ? (
              <pre>{JSON.stringify(selected.rawRow ?? { id: selected.id, timestamp: selected.timestamp, assetIn: selected.assetIn, assetOut: selected.assetOut }, null, 2)}</pre>
            ) : view === "normalized" ? (
              <pre>{JSON.stringify(selected.normalizedRow ?? { id: selected.id, timestamp: selected.timestamp, txType: selected.txType, amountOut: selected.amountOut }, null, 2)}</pre>
            ) : (
              <div>
                <p>Classification confidence: {selected.classificationConfidence != null ? `${(selected.classificationConfidence * 100).toFixed(0)}%` : "—"}</p>
                <p>Price source: {selected.priceSource ?? "—"}</p>
                <p>Price timestamp: {selected.priceSourceTimestamp ?? "—"}</p>
                <p>Tax lot match: {selected.taxLotMatchExplanation ?? "—"}</p>
              </div>
            )
          ) : (
            <p className="opacity-60">Select a row</p>
          )}
        </div>
      </div>
    </HudCard>
  );
}
