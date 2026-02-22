import PDFDocument from "pdfkit";

export function generateCompliancePDF(data: {
  financialYear: string;
  complianceSummary: any;
  transactions: any[];
}) {
  const doc = new PDFDocument({ margin: 50 });

  // Title
  doc.fontSize(20).text("Crypto Compliance Report", { align: "center" });
  doc.moveDown();
  doc.fontSize(12).text(`Financial Year: ${data.financialYear}`);
  doc.moveDown(2);

  // Summary
  doc.fontSize(14).text("Compliance Summary");
  doc.moveDown();

  const summary = data.complianceSummary;
  Object.entries(summary).forEach(([key, value]) => {
    doc.fontSize(11).text(`${key}: ${value}`);
  });

  doc.moveDown(2);

  // Transactions
  doc.fontSize(14).text("Transactions");
  doc.moveDown();

  data.transactions.forEach((tx, index) => {
    doc
      .fontSize(10)
      .text(
        `${index + 1}. ${tx.txType.toUpperCase()} | ${tx.assetInUSD || tx.assetOutUSD} USD | ${new Date(
          tx.timestamp
        ).toLocaleDateString()}`
      );
  });

  doc.end();
  return doc;
}