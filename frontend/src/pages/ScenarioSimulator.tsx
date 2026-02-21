"use client";

import ScenarioInputBox from "@/components/ScenarioInputBox";
import TaxImpactChart from "@/charts/TaxImpactChart";
import AIInsightsPanel from "@/components/AIInsightsPanel";
import Link from "next/link";

export default function ScenarioSimulator() {
  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3">
          <ScenarioInputBox asset="SOL" assetValue="$6,100" quantity={500} />
        </div>
        <div className="lg:col-span-5">
          <TaxImpactChart />
        </div>
        <div className="lg:col-span-4">
          <AIInsightsPanel
            claudeExplanation="Holding SOL 32 more days converts gains to long-term, reducing estimated tax by 18%."
            augustRisk="HIGH AUDIT RISK! High audit risk due to 92 DeFi swaps. Missing 3 missing price data points."
          />
        </div>
      </div>
      <div className="mt-6 flex justify-center">
        <Link
          href="/complete"
          className="px-8 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
        >
          Finish & View Report
        </Link>
      </div>
    </>
  );
}
