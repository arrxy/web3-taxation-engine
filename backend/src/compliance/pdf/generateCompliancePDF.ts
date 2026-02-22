import PDFDocument from "pdfkit";

type ReportInput = {
  financialYear: string;
  complianceSummary: any;
  complianceInsights?: any;
  walletAddress?: string;
  transactions: any[];
};

type InsightsObject = Record<string, any>;

const COLORS = {
  bgHeader: "#0b1b3b",
  title: "#e2e8f0",
  subtitle: "#a9b8d0",
  text: "#0f172a",
  muted: "#475569",
  border: "#cbd5e1",
  panel: "#f1f5f9",
  white: "#ffffff",
  success: "#15803d",
  warning: "#b45309",
  danger: "#b91c1c",
};

const LAYOUT = {
  contentPadding: 16,
  sectionSpacing: 6,
  cardPadding: 14,
  tableCellPadding: 10,
  bulletIndent: 14,
  lineGap: 3,
};

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toCurrency(value: unknown): string {
  const n = toNumber(value, 0);
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

function sanitizeText(value: unknown, fallback = "Not available"): string {
  const s = String(value ?? "").trim();
  return s ? s : fallback;
}

function normalizeInsights(input: unknown): InsightsObject {
  if (input && typeof input === "object" && !Array.isArray(input)) return input as InsightsObject;
  if (typeof input === "string") {
    try {
      const parsed = JSON.parse(input);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as InsightsObject;
    } catch {
      return { auditorOpinion: input };
    }
  }
  return {};
}

function normalizeList(value: unknown, fallback: string): string[] {
  if (!Array.isArray(value)) return [fallback];
  const rows = value
    .map((v) => sanitizeText(v, ""))
    .filter(Boolean)
    .slice(0, 10);
  return rows.length > 0 ? rows : [fallback];
}

function scoreColor(score: number, highIsGood: boolean): string {
  if (highIsGood) {
    if (score >= 70) return COLORS.success;
    if (score >= 40) return COLORS.warning;
    return COLORS.danger;
  }
  if (score >= 70) return COLORS.danger;
  if (score >= 40) return COLORS.warning;
  return COLORS.success;
}

export function generateCompliancePDF(data: ReportInput) {
  const doc = new PDFDocument({ margin: 44, size: "A4" });

  const left = doc.page.margins.left;
  const top = doc.page.margins.top;
  const width = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const bottom = doc.page.height - doc.page.margins.bottom;

  const summary = data.complianceSummary ?? {};
  const insights = normalizeInsights(data.complianceInsights);

  const walletAddress = sanitizeText(
    data.walletAddress || insights.walletAddress || summary.walletAddress,
    "Not Provided"
  );

  const complianceScore = toNumber(insights.complianceScore ?? summary.complianceScore ?? 0, 0);
  const auditScore = toNumber(insights.auditScore ?? summary.auditScore ?? 0, 0);
  const generatedAt = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";

  const ensureSpace = (required: number) => {
    if (doc.y + required <= bottom) return;
    doc.addPage();
    drawSubHeader();
  };

  const drawSubHeader = () => {
    const y = top - 18;
    const halfW = width / 2;
    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(COLORS.muted)
      .text("Crypto Compliance Audit Report", left, y, { width: halfW, align: "left" });
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(COLORS.muted)
      .text(`FY ${data.financialYear}`, left + halfW, y, { width: halfW, align: "right" });
    doc.y = top;
  };

  const drawSectionTitle = (title: string) => {
    ensureSpace(28);
    doc.moveDown(0.2);
    doc.font("Helvetica-Bold").fontSize(12).fillColor(COLORS.text).text(title, left, doc.y, { width, align: "left" });
    const titleY = doc.y;
    doc.moveTo(left, titleY + 4).lineTo(left + width, titleY + 4).lineWidth(0.8).strokeColor(COLORS.border).stroke();
    doc.y = titleY + 8;
    doc.moveDown(0.35);
  };

  const drawParagraph = (text: string) => {
    const safe = sanitizeText(text);
    const paragraphWidth = width;
    const h = doc.heightOfString(safe, { width: paragraphWidth, lineGap: LAYOUT.lineGap });
    ensureSpace(h + 10);
    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(COLORS.text)
      .text(safe, left, doc.y, { width: paragraphWidth, align: "left", lineGap: LAYOUT.lineGap });
    doc.moveDown(0.4);
  };

  const drawBullets = (items: string[]) => {
    const listWidth = width;
    for (const item of items) {
      const line = `• ${sanitizeText(item)}`;
      const h = doc.heightOfString(line, { width: listWidth, lineGap: LAYOUT.lineGap });
      ensureSpace(h + 5);
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(COLORS.text)
        .text(line, left, doc.y, { width: listWidth, align: "left", lineGap: LAYOUT.lineGap });
      doc.moveDown(0.15);
    }
    doc.moveDown(0.2);
  };

  const drawHeaderBanner = () => {
    const bannerHeight = 108;
    doc.rect(0, 0, doc.page.width, bannerHeight).fill(COLORS.bgHeader);
    doc
      .font("Helvetica-Bold")
      .fontSize(26)
      .fillColor(COLORS.title)
      .text("CRYPTO COMPLIANCE AUDIT REPORT", 0, 32, { width: doc.page.width, align: "center" });
    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor(COLORS.subtitle)
      .text("Prepared for U.S. fiscal-year tax compliance review", 0, 68, { width: doc.page.width, align: "center" });

    doc.y = bannerHeight + 18;
    const metaHeight = 88;
    const pad = LAYOUT.contentPadding;
    const rowGap = 4;
    const labelY1 = 14;
    const valueY1 = labelY1 + 14;
    const labelY2 = valueY1 + 14 + rowGap;
    const valueY2 = labelY2 + 14;
    const generatedY = valueY2 + 14 + rowGap;
    ensureSpace(metaHeight + 10);
    const y = doc.y;
    doc.rect(left, y, width, metaHeight).fillAndStroke(COLORS.panel, COLORS.border);

    doc.font("Helvetica-Bold").fontSize(10).fillColor(COLORS.muted).text("Wallet Address", left + pad, y + labelY1, { width: width - pad * 2 });
    doc.font("Helvetica").fontSize(10).fillColor(COLORS.text).text(walletAddress, left + pad, y + valueY1, { width: width - pad * 2 });
    doc.font("Helvetica-Bold").fontSize(10).fillColor(COLORS.muted).text("Financial Year", left + pad, y + labelY2, { width: width - pad * 2 });
    doc.font("Helvetica").fontSize(10).fillColor(COLORS.text).text(data.financialYear, left + pad, y + valueY2, { width: width - pad * 2 });
    doc.font("Helvetica").fontSize(9).fillColor(COLORS.muted).text(`Report generated: ${generatedAt}`, left + pad, y + generatedY, { width: width - pad * 2 });

    doc.y = y + metaHeight + 12;
  };

  const drawScoreCards = () => {
    const gap = 14;
    const cardW = (width - gap) / 2;
    const cardH = 82;
    const pad = LAYOUT.cardPadding;
    ensureSpace(cardH + 10);
    const y = doc.y;

    const cards = [
      {
        x: left,
        title: "Compliance Score",
        score: complianceScore,
        color: scoreColor(complianceScore, true),
      },
      {
        x: left + cardW + gap,
        title: "Audit Exposure Score",
        score: auditScore,
        color: scoreColor(auditScore, false),
      },
    ];

    for (const card of cards) {
      doc.rect(card.x, y, cardW, cardH).fillAndStroke(COLORS.white, COLORS.border);
      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor(COLORS.muted)
        .text(card.title.toUpperCase(), card.x + pad, y + pad, { width: cardW - pad * 2, align: "center" });
      doc
        .font("Helvetica-Bold")
        .fontSize(28)
        .fillColor(card.color)
        .text(String(Math.round(card.score)), card.x + pad, y + 36, { width: cardW - pad * 2, align: "center" });
      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor(COLORS.muted)
        .text("0–100 scale", card.x + pad, y + cardH - pad - 10, { width: cardW - pad * 2, align: "center" });
    }

    doc.y = y + cardH + 12;
  };

  const drawMetricTable = () => {
    const rows: Array<[string, string]> = [
      ["Total transactions reviewed", String(toNumber(summary.totalTransactions, 0))],
      ["Total buy value (USD)", toCurrency(summary.totalBuyUSD)],
      ["Total sell value (USD)", toCurrency(summary.totalSellUSD)],
      ["Sell count", String(toNumber(summary.sellCount, 0))],
      ["Swap count", String(toNumber(summary.swapCount, 0))],
      ["Transfer count", String(toNumber(summary.transferCount, 0))],
      ["Suspicious activity count", String(toNumber(summary.suspiciousCount, 0))],
      ["Missing identity trail count", String(toNumber(summary.missingIdentityTrailCount, 0))],
      ["Missing value trail count", String(toNumber(summary.missingValueTrailCount, 0))],
      ["Unknown type count", String(toNumber(summary.unknownTypeCount, 0))],
    ];

    const pad = LAYOUT.tableCellPadding;
    const rowHeight = 24;
    const keyW = Math.floor(width * 0.62);
    const valW = width - keyW;

    for (const [key, value] of rows) {
      ensureSpace(rowHeight + 2);
      const y = doc.y;
      doc.rect(left, y, width, rowHeight).fillAndStroke(COLORS.white, COLORS.border);
      doc.font("Helvetica").fontSize(9).fillColor(COLORS.muted).text(key, left + pad, y + (rowHeight - 10) / 2 + 2, { width: keyW - pad * 2 });
      doc.font("Helvetica-Bold").fontSize(9).fillColor(COLORS.text).text(value, left + keyW + pad, y + (rowHeight - 10) / 2 + 2, {
        width: valW - pad * 2,
        align: "right",
      });
      doc.y = y + rowHeight + 2;
    }
    doc.moveDown(0.3);
  };

  const drawRiskTable = () => {
    const flags = Array.isArray(summary.suspiciousTransactions) ? summary.suspiciousTransactions.slice(0, 20) : [];
    if (flags.length === 0) {
      drawParagraph("No suspicious transactions were flagged by deterministic rules for the selected financial year.");
      return;
    }

    const pad = LAYOUT.tableCellPadding;
    const colPad = 8;
    const severityW = 70;
    const categoryW = 82;
    const txidW = 110;
    const issueW = Math.max(80, width - severityW - categoryW - txidW - colPad * 4);
    const columns = { severity: severityW, category: categoryW, issue: issueW, txid: txidW };

    const headerH = 26;
    ensureSpace(headerH + 4);
    let y = doc.y;
    doc.rect(left, y, width, headerH).fillAndStroke(COLORS.panel, COLORS.border);

    let x = left + colPad;
    const headerStyle = () => doc.font("Helvetica-Bold").fontSize(8.5).fillColor(COLORS.muted);
    const headerY = y + (headerH - 10) / 2 + 2;

    headerStyle().text("SEVERITY", x, headerY, { width: columns.severity });
    x += columns.severity + colPad;
    headerStyle().text("CATEGORY", x, headerY, { width: columns.category });
    x += columns.category + colPad;
    headerStyle().text("ISSUE", x, headerY, { width: columns.issue });
    x += columns.issue + colPad;
    headerStyle().text("TRANSACTION ID", x, headerY, { width: columns.txid });

    y += headerH + 2;
    doc.y = y;

    for (const flag of flags) {
      const severity = sanitizeText(flag?.riskLevel, "medium").toLowerCase();
      const category = sanitizeText(flag?.category, "other");
      const issue = sanitizeText(flag?.reason, "Risk identified during rule analysis");
      const txid = sanitizeText(flag?.txHash, "N/A");

      const issueH = doc.heightOfString(issue, { width: columns.issue - 4, lineGap: 1.5 });
      const txidH = doc.heightOfString(txid, { width: columns.txid - 4, lineGap: 1.5 });
      const rowH = Math.max(28, Math.max(issueH, txidH) + pad);

      ensureSpace(rowH + 2);
      const rowY = doc.y;
      doc.rect(left, rowY, width, rowH).fillAndStroke(COLORS.white, COLORS.border);

      const cellY = rowY + (rowH - 10) / 2 + 2;
      let cx = left + colPad;
      doc
        .font("Helvetica-Bold")
        .fontSize(9)
        .fillColor(severity === "high" ? COLORS.danger : severity === "low" ? COLORS.success : COLORS.warning)
        .text(severity.toUpperCase(), cx, rowY + 6, { width: columns.severity });
      cx += columns.severity + colPad;

      doc.font("Helvetica").fontSize(9).fillColor(COLORS.text).text(category, cx, cellY, { width: columns.category });
      cx += columns.category + colPad;

      doc.font("Helvetica").fontSize(9).fillColor(COLORS.text).text(issue, cx, rowY + 6, {
        width: columns.issue - 4,
        lineGap: 1.5,
      });
      cx += columns.issue + colPad;

      doc.font("Helvetica").fontSize(8.5).fillColor(COLORS.text).text(txid, cx, rowY + 6, {
        width: columns.txid - 4,
        lineGap: 1.5,
      });

      doc.y = rowY + rowH + 2;
    }
    doc.moveDown(0.2);
  };

  drawHeaderBanner();

  drawSectionTitle("Executive Summary");
  drawScoreCards();

  drawSectionTitle("Auditor Opinion");
  drawParagraph(
    sanitizeText(
      insights.auditorOpinion,
      "Automated review indicates reportable taxable activity and required record substantiation for this filing period."
    )
  );

  drawSectionTitle("Compliance Metrics");
  drawMetricTable();

  drawSectionTitle("Taxable Events Detected");
  drawBullets(
    normalizeList(
      insights.taxableEventsDetected,
      "No taxable event list was returned by the AI engine; review sell/swap counts in metrics."
    )
  );

  drawSectionTitle("Risk Flags and Regulatory Signals");
  drawBullets(
    normalizeList(insights.complianceRiskFlags, "No additional compliance risk flags were returned.")
  );

  drawSectionTitle("Required Actions Before Filing");
  drawBullets(
    normalizeList(
      insights.requiredActions,
      "Maintain complete transaction records and validate disposal reporting before filing."
    )
  );

  drawSectionTitle("U.S. Law References");
  drawBullets(
    normalizeList(
      insights.usLawReferences ?? summary.usLawBasis,
      "IRS virtual currency property-treatment and disposal-reporting rules apply."
    )
  );

  drawSectionTitle("Flagged Transactions");
  drawRiskTable();

  doc.end();
  return doc;
}
