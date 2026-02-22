"use client";

import type { Transaction } from "@/types";
import { formatDate } from "@/lib/format";

type Props = {
  rows: Transaction[];
  maxRows?: number;
};

export default function PreviewTable({ rows, maxRows = 25 }: Props) {
  const show = rows.slice(0, maxRows);
  return (
    <div className="glass-card overflow-hidden">
      <h3 className="text-base font-semibold text-slate-200 p-4 border-b border-white/5">Preview (first {maxRows} normalized)</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-white/5 text-slate-400 text-left">
              <th className="px-4 py-2 font-medium">Date</th>
              <th className="px-4 py-2 font-medium">Type</th>
              <th className="px-4 py-2 font-medium">Asset In → Out</th>
              <th className="px-4 py-2 font-medium">Amount</th>
              <th className="px-4 py-2 font-medium">Source</th>
            </tr>
          </thead>
          <tbody>
            {show.map((tx) => (
              <tr key={tx.id} className="border-t border-white/5 hover:bg-white/5">
                <td className="px-4 py-2 text-slate-300">{formatDate(tx.timestamp)}</td>
                <td className="px-4 py-2 text-slate-300">{tx.txType}</td>
                <td className="px-4 py-2 text-slate-300">{tx.assetIn} → {tx.assetOut}</td>
                <td className="px-4 py-2 text-slate-300">{tx.amountOut} {tx.assetOut}</td>
                <td className="px-4 py-2 text-slate-400">{tx.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
