"use client";

import { useRouter } from "next/navigation";
import TaxBreakdownCard from "@/components/TaxBreakdownCard";
import GainsChart from "@/charts/GainsChart";

const SAMPLE_TXS = [
  { transaction: "BNB Deposit", type: "Deposit", date: "2024-01-15", asset: "BNB", amount: "0.5", costBasis: "$150", price: "$300", gainLoss: "—" },
  { transaction: "Long-Term Gain", type: "Sell", date: "2024-02-20", asset: "SOL", amount: "32", costBasis: "$1,200", price: "$6,100", gainLoss: "+$1,200" },
  { transaction: "SOL Sell", type: "Sell", date: "2024-03-10", asset: "SOL", amount: "10", costBasis: "$580", price: "$6,100", gainLoss: "+$82" },
  { transaction: "THAD Trading", type: "Swap", date: "2024-03-12", asset: "THAD", amount: "1,000", costBasis: "$50", price: "$0.05", gainLoss: "—" },
  { transaction: "Wrapped SOL", type: "Swap", date: "2024-03-14", asset: "WSOL", amount: "5", costBasis: "$305", price: "$61", gainLoss: "—" },
];

export default function Dashboard() {
  const router = useRouter();

  return (
    <>
      <section className="mb-6">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <button
            type="button"
            onClick={() => router.push("/scenario-simulator")}
            className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
          >
            Simulate Selling Today
          </button>
          <button
            type="button"
            className="px-5 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 font-medium border border-slate-600"
          >
            Explore Held Economies
          </button>
        </div>
        <div className="flex flex-wrap gap-4 mb-6">
          <TaxBreakdownCard label="Tax Owed (Est.)" value="$125,990" />
          <TaxBreakdownCard label="Direct Portion" value="$14,200" sublabel="Short Term Gain (est)" />
          <TaxBreakdownCard label="Short-term Gains" value="$82.00" sublabel="long-term" variant="positive" />
          <TaxBreakdownCard label="Net Proceeds" value="$10,800" variant="positive" />
        </div>
      </section>
      <section className="mb-6">
        <h2 className="text-base font-semibold text-slate-300 uppercase tracking-wider mb-3">
          Transaction History
        </h2>
        <div className="rounded-xl border border-slate-700/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-800/80 text-slate-400 text-left">
                  <th className="px-4 py-3 font-medium">Transaction</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Asset</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Cost Basis</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Gain/Loss</th>
                </tr>
              </thead>
              <tbody>
                {SAMPLE_TXS.map((row, i) => (
                  <tr key={i} className="border-t border-slate-700/50 hover:bg-slate-800/30">
                    <td className="px-4 py-3 text-slate-200">{row.transaction}</td>
                    <td className="px-4 py-3 text-slate-400">{row.type}</td>
                    <td className="px-4 py-3 text-slate-400">{row.date}</td>
                    <td className="px-4 py-3 text-slate-200">{row.asset}</td>
                    <td className="px-4 py-3 text-slate-200">{row.amount}</td>
                    <td className="px-4 py-3 text-slate-400">{row.costBasis}</td>
                    <td className="px-4 py-3 text-slate-400">{row.price}</td>
                    <td className="px-4 py-3 text-emerald-400">{row.gainLoss}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      <section>
        <GainsChart />
      </section>
    </>
  );
}
