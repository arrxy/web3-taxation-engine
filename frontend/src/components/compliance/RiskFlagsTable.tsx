"use client";

import type { RiskFlag } from "@/types";
import { formatUsd } from "@/lib/format";
import HudCard from "@/components/ui/HudCard";
import { HudTable, HudTableHead, HudTableBody, HudTableRow, HudTableCell, HudTableTh } from "@/components/ui/HudTable";

type Props = {
  flags: RiskFlag[];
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

export default function RiskFlagsTable({ flags }: Props) {
  return (
    <HudCard className="overflow-hidden">
      <div className="p-4 border-b border-[var(--borderSoft)]">
        <h3 className="text-base font-semibold text-[var(--cyan)] font-[var(--font-orbitron)]">Risk flags</h3>
        <p className="text-sm text-[var(--muted)] mt-0.5">Severity, category, and impact by transaction</p>
      </div>
      <div className="overflow-x-auto">
        <HudTable>
          <HudTableHead>
            <tr>
              <HudTableTh>Severity</HudTableTh>
              <HudTableTh>Category</HudTableTh>
              <HudTableTh>Title</HudTableTh>
              <HudTableTh>Impact range</HudTableTh>
              <HudTableTh>Transaction IDs</HudTableTh>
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
                    : "Not available"}
                </HudTableCell>
                <HudTableCell className="text-[var(--muted)] max-w-[14rem]">
                  {Array.isArray(f.txIds) && f.txIds.length > 0 ? (
                    <div className="truncate" title={f.txIds.join(", ")}>
                      {f.txIds.join(", ")}
                    </div>
                  ) : (
                    "Not available"
                  )}
                </HudTableCell>
              </HudTableRow>
            ))}
          </HudTableBody>
        </HudTable>
      </div>
    </HudCard>
  );
}
