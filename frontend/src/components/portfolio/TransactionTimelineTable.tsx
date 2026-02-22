"use client";

import { useState, Fragment, useMemo } from "react";
import type { Transaction } from "@/types";
import { formatDate, formatUsd } from "@/lib/format";
import HudCard from "@/components/ui/HudCard";
import { HudTable, HudTableHead, HudTableBody, HudTableRow, HudTableCell, HudTableTh } from "@/components/ui/HudTable";

const PAGE_SIZE = 10;
const currentYear = new Date().getFullYear();
const currentYearStart = new Date(currentYear, 0, 1).getTime();
const currentYearEnd = new Date(currentYear, 11, 31, 23, 59, 59, 999).getTime();

type TxTypeFilter = "all" | "buy" | "sell" | "swap";

function isInCurrentFinancialYear(isoTimestamp: string): boolean {
  const t = new Date(isoTimestamp).getTime();
  return t >= currentYearStart && t <= currentYearEnd;
}

type Props = { transactions: Transaction[] };

export default function TransactionTimelineTable({ transactions }: Props) {
  const [txTypeFilter, setTxTypeFilter] = useState<TxTypeFilter>("all");
  const [page, setPage] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const currentYearTxns = useMemo(
    () => transactions.filter((t) => isInCurrentFinancialYear(t.timestamp)),
    [transactions]
  );

  const filtered = useMemo(() => {
    if (txTypeFilter === "all") return currentYearTxns;
    return currentYearTxns.filter((t) => t.txType === txTypeFilter);
  }, [currentYearTxns, txTypeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages - 1);
  const paginated = useMemo(
    () => filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE),
    [filtered, currentPage]
  );

  const goNext = () => setPage((p) => Math.min(p + 1, totalPages - 1));
  const goPrev = () => setPage((p) => Math.max(p - 1, 0));

  return (
    <HudCard className="overflow-hidden">
      <div className="p-4 border-b border-[var(--borderSoft)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[var(--text)]">Transaction timeline</h3>
          <p className="text-xs text-[var(--muted)] mt-0.5">Current fiscal year</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--muted)] uppercase tracking-wider">Filter by</span>
          <select
            value={txTypeFilter}
            onChange={(e) => {
              setTxTypeFilter(e.target.value as TxTypeFilter);
              setPage(0);
            }}
            className="rounded bg-[var(--panel2)] border border-[var(--borderSoft)] px-3 py-1.5 text-sm text-[var(--text)]"
          >
            <option value="all">All</option>
            <option value="buy">Buy</option>
            <option value="sell">Sell</option>
            <option value="swap">Swap</option>
          </select>
        </div>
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
            </tr>
          </HudTableHead>
          <HudTableBody>
            {paginated.map((tx) => (
              <Fragment key={tx.id}>
                <HudTableRow
                  className="cursor-pointer"
                  onClick={() => setExpandedId(expandedId === tx.id ? null : tx.id)}
                >
                  <HudTableCell className="text-[var(--muted)]">{expandedId === tx.id ? "▼" : "▶"}</HudTableCell>
                  <HudTableCell>{formatDate(tx.timestamp)}</HudTableCell>
                  <HudTableCell>{tx.txType}</HudTableCell>
                  <HudTableCell>{tx.assetIn} → {tx.assetOut}</HudTableCell>
                  <HudTableCell>
                    {tx.txType === "buy" && (tx.amountInvestedUsd != null ? formatUsd(tx.amountInvestedUsd) : "—")}
                    {tx.txType === "sell" && (tx.amountReceivedUsd != null ? formatUsd(tx.amountReceivedUsd) : "—")}
                    {tx.txType === "swap" && (
                      <>
                        {tx.amountInvestedUsd != null && <>Invested: {formatUsd(tx.amountInvestedUsd)}</>}
                        {tx.amountInvestedUsd != null && tx.amountReceivedUsd != null && " · "}
                        {tx.amountReceivedUsd != null && <>Received: {formatUsd(tx.amountReceivedUsd)}</>}
                        {tx.amountInvestedUsd == null && tx.amountReceivedUsd == null && "—"}
                      </>
                    )}
                    {!["buy", "sell", "swap"].includes(tx.txType) && (tx.amountInvestedUsd != null ? formatUsd(tx.amountInvestedUsd) : tx.amountReceivedUsd != null ? formatUsd(tx.amountReceivedUsd) : "—")}
                  </HudTableCell>
                </HudTableRow>
                {expandedId === tx.id && (
                  <tr className="border-t border-[var(--borderSoft)] bg-[var(--panel2)]">
                    <td colSpan={5} className="px-4 py-3 text-sm break-all">
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[var(--muted)]">
                        {tx.txHash != null ? (
                          <span><span className="font-bold text-[var(--text)]">Tx hash:</span> <span className="text-[var(--text)]/90">{tx.txHash}</span></span>
                        ) : (
                          <span><span className="font-bold text-[var(--text)]">ID:</span> <span className="text-[var(--text)]/90">{tx.id}</span></span>
                        )}
                        {tx.priceBoughtPerUnit != null && tx.priceBoughtPerUnit > 0 && (
                          <span><span className="font-bold text-[var(--text)]">Price (bought):</span> <span className="text-[var(--text)]/90">{formatUsd(tx.priceBoughtPerUnit)} per unit {tx.assetOut}</span></span>
                        )}
                        {tx.priceBoughtPerUnit == null && tx.priceUsd != null && tx.priceUsd > 0 && (
                          <span><span className="font-bold text-[var(--text)]">Price:</span> <span className="text-[var(--text)]/90">{formatUsd(tx.priceUsd)}</span></span>
                        )}
                        {(tx.priceBoughtPerUnit == null || tx.priceBoughtPerUnit <= 0) && (tx.priceUsd == null || tx.priceUsd <= 0) && (
                          <span><span className="font-bold text-[var(--text)]">Price:</span> <span className="text-[var(--text)]/90">Unavailable</span></span>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </HudTableBody>
        </HudTable>
      </div>
      <div className="p-4 border-t border-[var(--borderSoft)] flex items-center justify-between">
        <p className="text-xs text-[var(--muted)]">
          {filtered.length === 0
            ? "No transactions"
            : `Showing ${currentPage * PAGE_SIZE + 1}–${Math.min((currentPage + 1) * PAGE_SIZE, filtered.length)} of ${filtered.length}`}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={goPrev}
            disabled={currentPage === 0}
            className="rounded bg-[var(--panel2)] border border-[var(--borderSoft)] px-3 py-1.5 text-sm text-[var(--text)] disabled:opacity-50 disabled:cursor-not-allowed hover:border-[var(--cyan)]/50 transition-colors"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={goNext}
            disabled={currentPage >= totalPages - 1}
            className="rounded bg-[var(--panel2)] border border-[var(--borderSoft)] px-3 py-1.5 text-sm text-[var(--text)] disabled:opacity-50 disabled:cursor-not-allowed hover:border-[var(--cyan)]/50 transition-colors"
          >
            Next
          </button>
        </div>
      </div>
    </HudCard>
  );
}
