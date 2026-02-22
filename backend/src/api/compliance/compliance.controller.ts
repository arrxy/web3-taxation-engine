import { Body, Controller, Post, Res } from "@nestjs/common";
import type { Response } from "express";
import { analyzeCompliance } from "../../compliance/utils/analyzeCompliance";
import { filterTransactionsByFY } from "../../compliance/utils/filterTransactionsByFY";
import { buildClaudeCompliancePrompt } from "../../compliance/ai/buildClaudeCompliancePrompt";
import { fetchClaudeComplianceInsights } from "../../compliance/ai/claudeClient";
import { generateCompliancePDF } from "../../compliance/pdf/generateCompliancePDF";


@Controller("compliance")
export class ComplianceController {

  @Post()
  async compliance(@Body() body: any) {
    const { wallet } = body;

    const fyTransactions = filterTransactionsByFY(
      wallet.transactions,
      2025
    );

    const complianceSummary = analyzeCompliance(fyTransactions);

    const prompt = buildClaudeCompliancePrompt(
    "2025-2026",
    complianceSummary
    );

   const complianceInsights = await fetchClaudeComplianceInsights(
    buildClaudeCompliancePrompt("2025-2026", complianceSummary)
    );

    return {
      financialYear: "2025-2026",
      complianceSummary,
      complianceInsights: complianceInsights
    };
  }
  @Post("download")
  async downloadCompliance(
    @Body() body: any,
    @Res() res: Response
  ) {
    const { wallet } = body;

    const fyTransactions = filterTransactionsByFY(
      wallet.transactions,
      2025
    );

    const complianceSummary = analyzeCompliance(fyTransactions);

    const pdfDoc = generateCompliancePDF({
      financialYear: "2025-2026",
      complianceSummary,
      transactions: fyTransactions
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=compliance-report-2025-2026.pdf"
    );

    pdfDoc.pipe(res);
  }
}