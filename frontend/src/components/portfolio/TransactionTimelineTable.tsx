"use client";

import { useState, Fragment } from "react";
import type { Transaction } from "@/types";
import { formatDate } from "@/lib/format";
import HudCard from "@/components/ui/HudCard";
import { HudTable, HudTableHead, HudTableBody, HudTableRow, HudTableCell, HudTableTh } from "@/components/ui/HudTable";

type Props = { transactions: Transaction[] };

export default function TransactionTimelineTable({ transactions }: Props) {
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const filtered = search
    ? transactions.filter(
        (t) =>
          t.assetIn.toLowerCase().includes(search.toLowerCase()) ||
          t.assetOut.toLowerCase().includes(search.toLowerCase()) ||
          t.txType.toLowerCase().includes(search.toLowerCase())
      )
    : transactions;

  return (
    <HudCard className="overflow-hidden">
      <div className="p-4 border-b border-[var(--borderSoft)] flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[var(--text)]">Transaction timeline</h3>
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded bg-[var(--panel2)] border border-[var(--borderSoft)] px-3 py-1.5 text-sm text-[var(--text)] placeholder-[var(--muted)] w-40"
        />
      </div>
      <div className="overflow-x-auto">
        <HudTable>
          <HudTableHead>
            <tr>
              <HudTableTh className="w-8" />
              <HudTableTh>Date</HudTableTh>
              <HudTableTh>Type</HudTableTh>
              <HudTableTh>In → Out</HudTableTh>
              <HudTableTh>Amount</HudTableTh>
              <HudTableTh>Source</HudTableTh>
            </tr>
          </HudTableHead>
          <HudTableBody>
            {filtered.map((tx) => (
              <Fragment key={tx.id}>
                <HudTableRow
                  className="cursor-pointer"
                  onClick={() => setExpandedId(expandedId === tx.id ? null : tx.id)}
                >
                  <HudTableCell className="text-[var(--muted)]">{expandedId === tx.id ? "▼" : "▶"}</HudTableCell>
                  <HudTableCell>{formatDate(tx.timestamp)}</HudTableCell>
                  <HudTableCell>{tx.txType}</HudTableCell>
                  <HudTableCell>{tx.assetIn} → {tx.assetOut}</HudTableCell>
                  <HudTableCell>{tx.amountOut} {tx.assetOut}</HudTableCell>
                  <HudTableCell className="text-[var(--muted)]">{tx.source}</HudTableCell>
                </HudTableRow>
                {expandedId === tx.id && (
                  <tr className="border-t border-[var(--borderSoft)] bg-[var(--panel2)]">
                    <td colSpan={6} className="px-4 py-3 text-xs text-[var(--muted)]">
                      ID: {tx.id} · Confidence: {tx.classificationConfidence != null ? `${(tx.classificationConfidence * 100).toFixed(0)}%` : "—"} · Price: {tx.priceUsd != null ? `$${tx.priceUsd}` : "—"}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </HudTableBody>
        </HudTable>
      </div>
    </HudCard>
  );
}
