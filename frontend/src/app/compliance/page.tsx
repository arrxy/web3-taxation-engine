"use client";

import { useEffect, useState } from "react";
import { getComplianceReport, getTransactions, resolveComplianceFlag } from "@/api/client";
import type { ComplianceReport, RiskFlag, Transaction } from "@/types";
import AuditRiskScoreCard from "@/components/compliance/AuditRiskScoreCard";
import MissingPriceCard from "@/components/compliance/MissingPriceCard";
import UnclassifiedTxCard from "@/components/compliance/UnclassifiedTxCard";
import TransferAmbiguityCard from "@/components/compliance/TransferAmbiguityCard";
import RiskFlagsTable from "@/components/compliance/RiskFlagsTable";
import FixFlowDrawer from "@/components/compliance/FixFlowDrawer";
import AuditTrailViewer from "@/components/compliance/AuditTrailViewer";

export default function CompliancePage() {
  const [report, setReport] = useState<ComplianceReport | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [fixingFlag, setFixingFlag] = useState<RiskFlag | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [r, t] = await Promise.all([getComplianceReport(), getTransactions()]);
        setReport(r);
        setTransactions(t);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleResolve = async (flagId: string, resolution: "fixed" | "ignored") => {
    await resolveComplianceFlag(flagId, resolution);
    setReport((prev) =>
      prev
        ? {
            ...prev,
            flags: prev.flags.map((f) => (f.id === flagId ? { ...f, resolution } : f)),
          }
        : null
    );
    setFixingFlag(null);
  };

  const handleDownloadReport = () => {
    if (!report) return;
    const payload = {
      title: "Compliance Report",
      asOf: report.asOf,
      auditRiskScore: report.auditRiskScore,
      missingPriceCount: report.missingPriceCount,
      unclassifiedTxCount: report.unclassifiedTxCount,
      transferAmbiguityCount: report.transferAmbiguityCount,
      flags: report.flags,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `compliance-report-${new Date(report.asOf).toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="text-[var(--muted)]">Loading compliance…</div>;
  if (!report) return <div className="text-amber-400">Failed to load compliance report.</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)] font-[var(--font-orbitron)] uppercase tracking-[0.08em]">Compliance</h1>
          <p className="text-[var(--muted)] text-sm mt-1">Risk flags and audit trail</p>
        </div>
        <button
          type="button"
          onClick={handleDownloadReport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--cyan)]/20 text-[var(--cyan)] border border-[var(--borderCyan)] font-medium hover:bg-[var(--cyan)]/30 hover:shadow-[0_0_24px_var(--glowCyan)] transition-all duration-200"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Download compliance report
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <AuditRiskScoreCard score={report.auditRiskScore} />
        <MissingPriceCard count={report.missingPriceCount} />
        <UnclassifiedTxCard count={report.unclassifiedTxCount} />
        <TransferAmbiguityCard count={report.transferAmbiguityCount} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7">
          <RiskFlagsTable flags={report.flags} onFix={setFixingFlag} />
        </div>
        <div className="xl:col-span-5">
          <AuditTrailViewer transactions={transactions} />
        </div>
      </div>

      <FixFlowDrawer flag={fixingFlag} onClose={() => setFixingFlag(null)} onResolve={handleResolve} />
    </div>
  );
}
