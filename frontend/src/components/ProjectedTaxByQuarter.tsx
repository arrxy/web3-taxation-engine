"use client";

const SAMPLE_QUARTERS = [
  { quarter: "Q1", taxOwed: 28400, gains: 32000 },
  { quarter: "Q2", taxOwed: 31200, gains: 38500 },
  { quarter: "Q3", taxOwed: 29800, gains: 41000 },
  { quarter: "Q4", taxOwed: 36590, gains: 48000 },
];

type Props = {
  data?: { quarter: string; taxOwed: number; gains: number }[];
};

export default function ProjectedTaxByQuarter({ data = SAMPLE_QUARTERS }: Props) {
  return (
    <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4">
      <h3 className="text-base font-semibold text-slate-200 mb-3 flex items-center gap-2">
        <span className="text-amber-400">Projected tax by quarter</span>
        <span className="text-xs font-normal text-slate-500">(Hold longer scenario)</span>
      </h3>
      <div className="space-y-2">
        {data.map((row) => (
          <div
            key={row.quarter}
            className="flex items-center justify-between py-2 px-3 rounded-lg bg-slate-900/60 border border-slate-700/50"
          >
            <span className="font-medium text-slate-300">{row.quarter}</span>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-slate-400">Gains: <span className="text-emerald-400">${row.gains.toLocaleString()}</span></span>
              <span className="text-amber-400 font-medium">Tax: ${row.taxOwed.toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-500 mt-3">
        Long-term rates apply after 12 months; Q4 includes estimated year-end adjustment.
      </p>
    </div>
  );
}
