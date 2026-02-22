"use client";

import { useState } from "react";
import type { Holding } from "@/types";
import { formatUsd, formatPercent } from "@/lib/format";
import HudCard from "@/components/ui/HudCard";
import { HudTable, HudTableHead, HudTableBody, HudTableRow, HudTableCell, HudTableTh } from "@/components/ui/HudTable";

type Props = { holdings: Holding[] };

export default function HoldingsTable({ holdings }: Props) {
  const [filter, setFilter] = useState("");
  const filtered = filter ? holdings.filter((h) => h.asset.toLowerCase().includes(filter.toLowerCase())) : holdings;

  return (
    <HudCard className="overflow-hidden">
      <div className="p-4 border-b border-[var(--borderSoft)] flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[var(--text)]">Holdings</h3>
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
              <HudTableTh>Amount</HudTableTh>
              <HudTableTh>Cost basis</HudTableTh>
              <HudTableTh>Value</HudTableTh>
              <HudTableTh>Gain / %</HudTableTh>
            </tr>
          </HudTableHead>
          <HudTableBody>
            {filtered.map((h) => (
              <HudTableRow key={h.asset}>
                <HudTableCell className="font-medium">{h.asset}</HudTableCell>
                <HudTableCell>{h.amount}</HudTableCell>
                <HudTableCell>{formatUsd(h.costBasisUsd)}</HudTableCell>
                <HudTableCell>{formatUsd(h.amount * (h.currentPriceUsd ?? h.costBasisPerUnit))}</HudTableCell>
                <HudTableCell className="text-[var(--teal)]">{formatUsd(h.unrealizedGainUsd)} ({formatPercent(h.unrealizedGainPercent)})</HudTableCell>
              </HudTableRow>
            ))}
          </HudTableBody>
        </HudTable>
      </div>
    </HudCard>
  );
}
