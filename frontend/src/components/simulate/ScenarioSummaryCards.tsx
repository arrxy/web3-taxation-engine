"use client";

import type { ScenarioResult } from "@/types";
import { formatUsd, formatPercent } from "@/lib/format";
import HudCard from "@/components/ui/HudCard";

type Props = { result: ScenarioResult };

const cardInner =
  "flex flex-col items-center justify-center text-center px-5 py-4 min-h-[5.5rem]";
const labelClass = "text-[var(--muted)] text-xs uppercase leading-tight min-h-[2.25rem]";
const valueClass = "text-xl font-bold mt-2";

export default function ScenarioSummaryCards({ result }: Props) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      <HudCard>
        <div className={cardInner}>
          <p className={labelClass}>Projected net cash</p>
          <p className={`${valueClass} text-[var(--teal)]`}>{formatUsd(result.netProceedsUsd)}</p>
        </div>
      </HudCard>
      <HudCard>
        <div className={cardInner}>
          <p className={labelClass}>Tax liability delta</p>
          <p className={`${valueClass} text-amber-400`}>{formatUsd(result.totalTaxUsd)}</p>
        </div>
      </HudCard>
      <HudCard>
        <div className={cardInner}>
          <p className={labelClass}>Scenario realized gains</p>
          <p className={`${valueClass} text-[var(--text)]`}>{formatUsd(result.realizedGainsUsd)}</p>
        </div>
      </HudCard>
      <HudCard>
        <div className={cardInner}>
          <p className={labelClass}>Effective tax rate</p>
          <p className={`${valueClass} text-[var(--text)]`}>{formatPercent(result.effectiveRatePercent)}</p>
        </div>
      </HudCard>
      <HudCard>
        <div className={cardInner}>
          <p className={labelClass}>Execution risk index</p>
          <p className={`${valueClass} ${result.riskScore <= 33 ? "text-[var(--teal)]" : result.riskScore <= 66 ? "text-amber-400" : "text-red-400"}`}>{result.riskScore}</p>
        </div>
      </HudCard>
    </div>
  );
}
