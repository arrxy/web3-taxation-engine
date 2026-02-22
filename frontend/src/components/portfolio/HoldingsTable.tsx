"use client";

import { useState } from "react";
import type { Holding } from "@/types";
import { formatUsd, formatPercent, formatNumber } from "@/lib/format";
import HudCard from "@/components/ui/HudCard";
import { HudTable, HudTableHead, HudTableBody, HudTableRow, HudTableCell, HudTableTh } from "@/components/ui/HudTable";

type Props = { holdings: Holding[] };

export default function HoldingsTable({ holdings }: Props) {
  const [filter, setFilter] = useState("");
  const filtered = filter ? holdings.filter((h) => h.asset.toLowerCase().includes(filter.toLowerCase())) : holdings;

  return (
    <HudCard className="overflow-hidden">
      <div className="p-4 border-b border-[var(--borderSoft)] flex items-center justify-between">
        <h3 className="text-base font-semibold text-[var(--text)]">Holdings</h3>
        <input
          type="text"
          placeholder="Filter by asset..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded bg-[var(--panel2)] border border-[var(--borderSoft)] px-3 py-1.5 text-sm text-[var(--text)] placeholder-[var(--muted)] w-48"
        />
      </div>
      <div className="overflow-x-auto">
        <HudTable>
          <HudTableHead>
            <tr>
              <HudTableTh>Asset</HudTableTh>
              <HudTableTh>NUMBER OF TOKENS</HudTableTh>
              <HudTableTh>INVESTED VALUE</HudTableTh>
              <HudTableTh>CURRENT VALUE</HudTableTh>
              <HudTableTh>Gain / %</HudTableTh>
            </tr>
          </HudTableHead>
          <HudTableBody>
            {filtered.map((h, index) => (
              <HudTableRow key={h.id ?? `holding-${index}`}>
                <HudTableCell className="font-medium">{h.asset}</HudTableCell>
                <HudTableCell>{formatNumber(h.amount)}</HudTableCell>
                <HudTableCell>{formatUsd(h.costBasisUsd)}</HudTableCell>
                <HudTableCell>{formatUsd(h.amount * (h.currentPriceUsd ?? 0) || h.costBasisUsd + h.unrealizedGainUsd)}</HudTableCell>
                <HudTableCell className={h.unrealizedGainUsd >= 0 ? "text-green-500" : "text-red-400"}>
                  {formatUsd(h.unrealizedGainUsd)} ({formatPercent(h.unrealizedGainPercent)})
                </HudTableCell>
              </HudTableRow>
            ))}
          </HudTableBody>
        </HudTable>
      </div>
    </HudCard>
  );
}
