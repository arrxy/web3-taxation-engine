"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { downloadCompliancePdf, getComplianceDetails } from "@/api/client";
import { useAppState } from "@/state/AppState";
import type { ComplianceReport } from "@/types";
import AuditRiskScoreCard from "@/components/compliance/AuditRiskScoreCard";
import ComplianceScoreCard from "@/components/compliance/ComplianceScoreCard";
import MissingPriceCard from "@/components/compliance/MissingPriceCard";
import UnclassifiedTxCard from "@/components/compliance/UnclassifiedTxCard";
import TransferAmbiguityCard from "@/components/compliance/TransferAmbiguityCard";
import RiskFlagsTable from "@/components/compliance/RiskFlagsTable";
import HudCard from "@/components/ui/HudCard";

function fyLabel(fyStartYear: number): string {
  return `${fyStartYear}-${String(fyStartYear + 1).slice(-2)}`;
}

/** Parse financial year string "2026-27" or "2025-26" to start year number. */
function parseFyStartYear(financialYear: string): number {
  const part = String(financialYear ?? "").split("-")[0];
  const y = parseInt(part, 10);
  return Number.isFinite(y) ? y : new Date().getUTCFullYear();
}

export default function CompliancePage() {
  const [report, setReport] = useState<ComplianceReport | null>(null);
  const [financialYear, setFinancialYear] = useState<string>("Current FY");
  const [insightBullets, setInsightBullets] = useState<string[]>([]);
  const [availableFinancialYears, setAvailableFinancialYears] = useState<number[]>([]);
  const [selectedFyStartYear, setSelectedFyStartYear] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fyDropdownOpen, setFyDropdownOpen] = useState(false);
  const [fyDropdownPosition, setFyDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const fyTriggerRef = useRef<HTMLButtonElement>(null);
  const fyDropdownRef = useRef<HTMLDivElement>(null);
  const { walletData, walletAddress } = useAppState();
  const resolvedWalletAddress =
    (walletAddress ?? "").trim() ||
    (walletData?.accountDetails?.walletAddress ?? "").trim() ||
    (walletData?.accountDetails?.address ?? "").trim() ||
    null;

  const fetchCompliance = useCallback(
    async (fyStartYear: number | undefined) => {
      if (!walletData) return;
      setError(null);
      const details = await getComplianceDetails(walletData, fyStartYear, resolvedWalletAddress);
      setReport(details.report);
      setFinancialYear(details.financialYear);
      setInsightBullets(details.insightBullets);
      if (details.availableFinancialYears?.length) setAvailableFinancialYears(details.availableFinancialYears);
      setSelectedFyStartYear(parseFyStartYear(details.financialYear));
      return details;
    },
    [walletData, resolvedWalletAddress]
  );

  useEffect(() => {
    if (!walletData) {
      setLoading(false);
      setReport(null);
      setAvailableFinancialYears([]);
      setSelectedFyStartYear(null);
      setError("Connect and ingest a wallet first to generate compliance details.");
      return;
    }
    (async () => {
      try {
        setLoading(true);
        await fetchCompliance(undefined);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load compliance report.";
        setError(message);
      } finally {
        setLoading(false);
      }
    })();
  }, [walletData, walletAddress, resolvedWalletAddress]);

  const handleFyChange = async (fyStartYear: number) => {
    setSelectedFyStartYear(fyStartYear);
    try {
      setLoading(true);
      await fetchCompliance(fyStartYear);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load compliance report.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadReport = async () => {
    if (!walletData) return;
    const fy = selectedFyStartYear ?? new Date().getUTCFullYear();
    const blob = await downloadCompliancePdf(walletData, fy, resolvedWalletAddress);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `compliance-report-${fy}-${String(fy + 1).slice(-2)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fyOptions = (() => {
    const currentYear = new Date().getUTCFullYear();
    const options = [...new Set([currentYear, ...availableFinancialYears])].sort((a, b) => b - a);
    return options.length ? options : [currentYear];
  })();

  const updateFyDropdownPosition = useCallback(() => {
    if (fyTriggerRef.current) {
      const rect = fyTriggerRef.current.getBoundingClientRect();
      setFyDropdownPosition({ top: rect.bottom + 6, left: rect.left, width: rect.width });
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        fyDropdownOpen &&
        fyTriggerRef.current &&
        !fyTriggerRef.current.contains(target) &&
        fyDropdownRef.current &&
        !fyDropdownRef.current.contains(target)
      ) {
        setFyDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [fyDropdownOpen]);

  useEffect(() => {
    if (fyDropdownOpen && fyTriggerRef.current) updateFyDropdownPosition();
  }, [fyDropdownOpen, updateFyDropdownPosition]);

  useEffect(() => {
    if (!fyDropdownOpen) return;
    window.addEventListener("scroll", updateFyDropdownPosition, true);
    window.addEventListener("resize", updateFyDropdownPosition);
    return () => {
      window.removeEventListener("scroll", updateFyDropdownPosition, true);
      window.removeEventListener("resize", updateFyDropdownPosition);
    };
  }, [fyDropdownOpen, updateFyDropdownPosition]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="rounded-xl border border-[var(--borderCyan)] bg-[var(--panel2)]/80 backdrop-blur-xl px-6 py-4 text-[var(--muted)] font-[var(--font-orbitron)] text-sm">
          Loading compliance…
        </div>
      </div>
    );
  }
  if (!report) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-6 py-4 text-amber-400 font-[var(--font-orbitron)] text-sm">
          {error ?? "Failed to load compliance report."}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="space-y-3">
          <h1 className="text-2xl font-bold text-[var(--text)] font-[var(--font-orbitron)] uppercase tracking-[0.08em]">
            Compliance
          </h1>
          <p className="text-sm text-[var(--muted)] font-[var(--font-orbitron)]">Risk flags and compliance metrics</p>
          <div className="rounded-lg border border-[var(--borderSoft)] bg-[var(--panel2)]/60 px-4 py-3 inline-block">
            <p className="text-xs text-[var(--muted)] font-[var(--font-orbitron)] uppercase tracking-wider">Wallet</p>
            <p className="text-sm text-[var(--text)] font-mono mt-0.5 break-all">{resolvedWalletAddress ?? "Not available"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="text-xs text-[var(--muted)] font-[var(--font-orbitron)] uppercase tracking-wider">Financial year</label>
            <div className="relative">
              <button
                ref={fyTriggerRef}
                type="button"
                onClick={() => setFyDropdownOpen((o) => !o)}
                className="rounded-lg bg-[var(--panel2)]/80 backdrop-blur-xl border border-[var(--borderCyan)] px-3 py-2 text-sm text-[var(--text)] font-[var(--font-orbitron)] flex items-center gap-2 min-w-[7rem] justify-between hover:bg-[var(--panel2)] hover:border-[var(--cyan)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--cyan)]/30 focus:border-[var(--cyan)]/60 transition-colors"
              >
                <span>{selectedFyStartYear != null ? fyLabel(selectedFyStartYear) : financialYear}</span>
                <svg
                  className={`w-4 h-4 text-[var(--muted)] shrink-0 transition-transform ${fyDropdownOpen ? "rotate-180" : ""}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {fyDropdownOpen &&
                typeof document !== "undefined" &&
                createPortal(
                  <div
                    ref={fyDropdownRef}
                    className="fixed z-[100] min-w-[7rem] rounded-lg border border-[var(--borderCyan)] bg-[var(--panel)]/95 backdrop-blur-xl shadow-[0_0_24px_var(--glowCyan),0_8px_32px_rgba(0,0,0,0.4)] overflow-hidden py-2"
                    style={{
                      top: fyDropdownPosition.top,
                      left: fyDropdownPosition.left,
                      width: Math.max(fyDropdownPosition.width || 120, 120),
                    }}
                  >
                    {fyOptions.map((y) => {
                      const selected = (selectedFyStartYear ?? parseFyStartYear(financialYear)) === y;
                      return (
                        <button
                          key={y}
                          type="button"
                          onClick={() => {
                            handleFyChange(y);
                            setFyDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 flex items-center gap-2 text-sm font-[var(--font-orbitron)] transition-colors ${
                            selected
                              ? "bg-[var(--cyan)]/10 border-l-2 border-[var(--cyan)] text-[var(--cyan)]"
                              : "border-l-2 border-transparent hover:bg-[var(--panel2)]/80 text-[var(--text)]"
                          }`}
                        >
                          <span className="w-4 h-4 shrink-0 flex items-center justify-center">
                            {selected && (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </span>
                          <span>{fyLabel(y)}</span>
                        </button>
                      );
                    })}
                  </div>,
                  document.body
                )}
            </div>
            <span className="text-xs text-[var(--muted)]">
              Report: {selectedFyStartYear != null ? fyLabel(selectedFyStartYear) : financialYear}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDownloadReport}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--cyan)]/20 text-[var(--cyan)] border border-[var(--borderCyan)] font-[var(--font-orbitron)] font-medium text-sm uppercase tracking-wider hover:bg-[var(--cyan)]/30 hover:shadow-[0_0_24px_var(--glowCyan)] hover:border-[var(--cyan)]/60 transition-all duration-200"
        >
          <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Download report
        </button>
      </div>

      <div>
        <h2 className="text-sm font-[var(--font-orbitron)] uppercase tracking-[0.12em] text-[var(--muted)] mb-3">Metrics</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <ComplianceScoreCard score={report.complianceScore ?? Math.max(0, 100 - report.auditRiskScore)} />
        <AuditRiskScoreCard score={report.auditRiskScore} />
        <MissingPriceCard count={report.missingPriceCount} />
        <UnclassifiedTxCard count={report.unclassifiedTxCount} />
        <TransferAmbiguityCard count={report.transferAmbiguityCount} />
        </div>
      </div>

      <div>
        <h2 className="text-sm font-[var(--font-orbitron)] uppercase tracking-[0.12em] text-[var(--muted)] mb-3">Insights</h2>
        <HudCard className="p-5">
          <h3 className="text-base font-semibold text-[var(--cyan)] font-[var(--font-orbitron)] mb-3">Compliance insights</h3>
          {insightBullets.length > 0 ? (
            <ul className="list-disc list-inside text-sm text-[var(--text)]/90 space-y-2">
              {insightBullets.slice(0, 8).map((b, i) => (
                <li key={`${i}-${b.slice(0, 20)}`} className="pl-1">{b}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--muted)]">No additional AI compliance insights for this period.</p>
          )}
        </HudCard>
      </div>

      <RiskFlagsTable flags={report.flags} />
    </div>
  );
}
