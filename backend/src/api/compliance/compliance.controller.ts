import { Body, Controller, Post, Res } from "@nestjs/common";
import type { Response } from "express";
import { analyzeCompliance } from "../../compliance/utils/analyzeCompliance";
import { filterTransactionsByFY, getAvailableFinancialYears } from "../../compliance/utils/filterTransactionsByFY";
import { buildClaudeCompliancePrompt } from "../../compliance/ai/buildClaudeCompliancePrompt";
import { fetchClaudeComplianceInsights } from "../../compliance/ai/claudeClient";
import { generateCompliancePDF } from "../../compliance/pdf/generateCompliancePDF";

function buildDeterministicComplianceInsights(summary: any) {
  const totalTx = Number(summary?.totalTransactions ?? 0);
  const sellCount = Number(summary?.sellCount ?? 0);
  const swapCount = Number(summary?.swapCount ?? 0);
  const suspiciousCount = Number(summary?.suspiciousCount ?? 0);
  const missingIdentityTrailCount = Number(summary?.missingIdentityTrailCount ?? 0);
  const missingValueTrailCount = Number(summary?.missingValueTrailCount ?? 0);
  const totalBuyUSD = Number(summary?.totalBuyUSD ?? 0);
  const totalSellUSD = Number(summary?.totalSellUSD ?? 0);
  const hasTaxableEvents = Boolean(summary?.hasTaxableEvents ?? (sellCount + swapCount > 0));
  const highFrequencyTrader = Boolean(summary?.highFrequencyTrader ?? false);
  const auditScore = Number(summary?.auditScore ?? 0);
  const complianceScore = Number(summary?.complianceScore ?? Math.max(0, 100 - auditScore));

  return {
    walletAddress: "",
    complianceScore,
    auditScore,
    auditorOpinion:
      auditScore >= 70
        ? "Elevated audit exposure due to material trail gaps and taxable activity."
        : auditScore >= 40
          ? "Moderate compliance risk. Record quality improvements are recommended before filing."
          : "Low-to-moderate compliance risk with manageable remediation actions.",
    suspiciousActivityFindings: [
      `Suspicious transactions flagged: ${suspiciousCount}`,
      `Missing identity trail records: ${missingIdentityTrailCount}`,
      `Missing USD value trail records: ${missingValueTrailCount}`,
    ],
    complianceOverview: [
      `Reviewed ${totalTx} transaction(s) for the selected financial year.`,
      hasTaxableEvents
        ? "Taxable activity detected from sell and/or crypto-to-crypto swap events."
        : "No taxable sell/swap events detected in the selected financial year.",
    ],
    taxableEventsDetected: [
      `Sell transactions: ${sellCount}`,
      `Crypto-to-crypto swaps: ${swapCount}`,
      `Total buys (USD): ${Math.round(totalBuyUSD * 100) / 100}`,
      `Total sells (USD): ${Math.round(totalSellUSD * 100) / 100}`,
    ],
    complianceRiskFlags: [
      ...(hasTaxableEvents ? ["Reportable taxable events present and must be included in filings."] : []),
      ...(highFrequencyTrader ? ["High transaction frequency may increase scrutiny and documentation burden."] : []),
      ...(!hasTaxableEvents ? ["Low event risk profile for the selected financial year."] : []),
    ],
    requiredActions: [
      "Retain transaction-level evidence for proceeds and cost basis.",
      "Reconcile sell and swap records before filing.",
      ...(hasTaxableEvents ? ["Include all taxable disposals in annual tax reporting."] : []),
    ],
    usLawReferences: Array.isArray(summary?.usLawBasis) ? summary.usLawBasis : [],
  };
}


@Controller("compliance")
export class ComplianceController {
  private pickWalletAddress(...candidates: Array<any>): string {
    for (const c of candidates) {
      const v = String(c ?? "").trim();
      if (!v) continue;
      if (v === "WALLET_NOT_PROVIDED") continue;
      if (v.toLowerCase() === "not provided") continue;
      return v;
    }
    return "";
  }

  @Post()
  async compliance(@Body() body: any) {
    const { wallet, fyStartYear, walletAddress: walletAddressFromBody } = body;
    const now = new Date();
    const defaultFyStartYear = now.getUTCFullYear();
    const fiscalYearStart = typeof fyStartYear === "number" ? fyStartYear : defaultFyStartYear;
    const financialYear = `${fiscalYearStart}-${String(fiscalYearStart + 1).slice(-2)}`;

    const fyTransactions = filterTransactionsByFY(
      wallet.transactions,
      fiscalYearStart
    );

    const complianceSummary = analyzeCompliance(fyTransactions);
    const walletAddress = this.pickWalletAddress(
      walletAddressFromBody,
      body?.address,
      wallet?.address,
      wallet?.walletAddress,
      wallet?.accountDetails?.walletAddress,
      wallet?.accountDetails?.address
    );

    let complianceInsights: any;
    try {
      const aiText = await fetchClaudeComplianceInsights(
        buildClaudeCompliancePrompt(financialYear, complianceSummary, { walletAddress })
      );
      const t = typeof aiText === "string" ? aiText.trim() : "";
      if (t.startsWith("{")) {
        try {
          complianceInsights = JSON.parse(t);
        } catch {
          complianceInsights = aiText;
        }
      } else {
        complianceInsights = aiText;
      }
    } catch {
      complianceInsights = buildDeterministicComplianceInsights(complianceSummary);
    }
    if (complianceInsights && typeof complianceInsights === "object") {
      complianceInsights.walletAddress = walletAddress || complianceInsights.walletAddress || "";
    }

    const availableFinancialYears = getAvailableFinancialYears(wallet?.transactions ?? [], 3);

    return {
      financialYear,
      walletAddress,
      complianceSummary,
      complianceInsights: complianceInsights,
      availableFinancialYears,
    };
  }
  @Post("download")
  async downloadCompliance(
    @Body() body: any,
    @Res() res: Response
  ) {
    const { wallet, fyStartYear, walletAddress: walletAddressFromBody } = body;
    const now = new Date();
    const defaultFyStartYear = now.getUTCFullYear();
    const fiscalYearStart = typeof fyStartYear === "number" ? fyStartYear : defaultFyStartYear;
    const financialYear = `${fiscalYearStart}-${String(fiscalYearStart + 1).slice(-2)}`;

    const fyTransactions = filterTransactionsByFY(
      wallet.transactions,
      fiscalYearStart
    );

    const complianceSummary = analyzeCompliance(fyTransactions);
    const walletAddress = this.pickWalletAddress(
      walletAddressFromBody,
      body?.address,
      wallet?.address,
      wallet?.walletAddress,
      wallet?.accountDetails?.walletAddress,
      wallet?.accountDetails?.address
    );

    let complianceInsights: any;
    try {
      const aiText = await fetchClaudeComplianceInsights(
        buildClaudeCompliancePrompt(financialYear, complianceSummary, { walletAddress })
      );
      const t = typeof aiText === "string" ? aiText.trim() : "";
      if (t.startsWith("{")) {
        try {
          complianceInsights = JSON.parse(t);
        } catch {
          complianceInsights = aiText;
        }
      } else {
        complianceInsights = aiText;
      }
    } catch {
      complianceInsights = buildDeterministicComplianceInsights(complianceSummary);
    }
    if (complianceInsights && typeof complianceInsights === "object") {
      complianceInsights.walletAddress = walletAddress || complianceInsights.walletAddress || "";
    }

    const pdfDoc = generateCompliancePDF({
      financialYear,
      complianceSummary,
      complianceInsights,
      walletAddress,
      transactions: fyTransactions
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=compliance-report-${financialYear}.pdf`
    );

    pdfDoc.pipe(res);
  }
}
