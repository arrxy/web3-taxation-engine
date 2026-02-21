"use client";

import type { RiskFlag } from "@/types";
import { formatUsd } from "@/lib/format";
import HudCard from "@/components/ui/HudCard";
import { HudTable, HudTableHead, HudTableBody, HudTableRow, HudTableCell, HudTableTh } from "@/components/ui/HudTable";

type Props = {
  flags: RiskFlag[];
  onFix: (flag: RiskFlag) => void;
};

function SeverityTag({ severity }: { severity: string }) {
  const isHigh = severity === "high";
  const isMedium = severity === "medium";
  const className = isHigh
    ? "px-2 py-0.5 rounded text-xs font-medium border border-red-500/50 text-red-400 bg-red-500/10 shadow-[0_0_8px_var(--glowMagenta)]"
    : isMedium
      ? "px-2 py-0.5 rounded text-xs font-medium border border-amber-500/40 text-amber-400 bg-amber-500/10"
      : "px-2 py-0.5 rounded text-xs font-medium border border-[var(--borderCyan)] text-[var(--cyan)] bg-[var(--cyan)]/10";
  return <span className={className}>{severity}</span>;
}

export default function RiskFlagsTable({ flags, onFix }: Props) {
  return (
    <HudCard className="overflow-hidden">
      <h3 className="text-sm font-semibold text-[var(--text)] p-4 border-b border-[var(--borderSoft)]">Risk flags</h3>
      <div className="overflow-x-auto">
        <HudTable>
          <HudTableHead>
            <tr>
              <HudTableTh>Severity</HudTableTh>
              <HudTableTh>Category</HudTableTh>
              <HudTableTh>Title</HudTableTh>
              <HudTableTh>Impact range</HudTableTh>
              <HudTableTh className="w-24" />
            </tr>
          </HudTableHead>
          <HudTableBody>
            {flags.map((f) => (
              <HudTableRow key={f.id}>
                <HudTableCell><SeverityTag severity={f.severity} /></HudTableCell>
                <HudTableCell className="text-[var(--muted)]">{f.category.replace("_", " ")}</HudTableCell>
                <HudTableCell>{f.title}</HudTableCell>
                <HudTableCell className="text-[var(--muted)]">
                  {f.impactedEstimateMinUsd != null && f.impactedEstimateMaxUsd != null
                    ? `${formatUsd(f.impactedEstimateMinUsd)} – ${formatUsd(f.impactedEstimateMaxUsd)}`
                    : "—"}
                </HudTableCell>
                <HudTableCell>
                  <button
                    type="button"
                    onClick={() => onFix(f)}
                    className="text-[var(--cyan)] hover:underline text-xs font-medium"
                  >
                    Fix now
                  </button>
                </HudTableCell>
              </HudTableRow>
            ))}
          </HudTableBody>
        </HudTable>
      </div>
    </HudCard>
  );
}
