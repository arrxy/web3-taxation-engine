"use client";

type NemotronItem = {
  title: string;
  description?: string;
};

type Props = {
  nemotronItems?: NemotronItem[];
  claudeExplanation?: string;
  augustRisk?: string;
  augustLevel?: "high" | "medium" | "low";
};

const DEFAULT_NEMOTRON: NemotronItem[] = [
  { title: "Taxable Summary" },
  { title: "Behavioral Insights" },
  { title: "Exposure Analysis" },
];

export default function AIInsightsPanel({
  nemotronItems = DEFAULT_NEMOTRON,
  claudeExplanation = "Holding SOL 32 more days converts gains to long-term, reducing estimated tax by 18%.",
  augustRisk = "HIGH AUDIT RISK! High audit risk due to 92 DeFi swaps. Missing 3 missing price data points.",
  augustLevel = "high",
}: Props) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4">
        <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2 mb-3">
          <span>AI Portfolio Intelligence (NVIDIA Nemotron)</span>
        </h3>
        <ul className="space-y-2 text-sm text-slate-400">
          {nemotronItems.map((item, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-emerald-500 mt-0.5">•</span>
              <span>{item.title}{item.description ? ` — ${item.description}` : ""}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl bg-slate-800/50 border border-slate-700/50 p-4">
        <h3 className="text-sm font-semibold text-slate-200 mb-2">Strategy Explanation (Claude)</h3>
        <p className="text-sm text-slate-400 leading-relaxed">{claudeExplanation}</p>
      </div>

      <div className="rounded-xl bg-slate-800/50 border border-amber-500/50 p-4">
        <h3 className="text-sm font-semibold text-amber-400 flex items-center gap-2 mb-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          Compliance Risk (August)
        </h3>
        <p className="text-sm text-amber-200/90">{augustRisk}</p>
      </div>
    </div>
  );
}
