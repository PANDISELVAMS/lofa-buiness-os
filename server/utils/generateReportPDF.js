import PDFDocument from "pdfkit";

// Generic, professionally styled tabular PDF report generator.
// columnWidths lets each report define its own proportions so numbers/text
// never overlap or misalign, regardless of column count.
export const generateReportPDF = ({ title, owner, summaryLines = [], columns, columnWidths, rows, align }, res, filename) => {
  const doc = new PDFDocument({ margin: 50, size: "A4" });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=${filename}.pdf`);
  doc.pipe(res);

  const brandColor = "#7c5cff";
  const textDark = "#111827";
  const textMuted = "#6b7280";
  const border = "#e5e7eb";
  const PAGE_LEFT = 50;
  const PAGE_RIGHT = 545;
  const TABLE_WIDTH = PAGE_RIGHT - PAGE_LEFT;

  // ---- Brand bar + header ----
  doc.rect(0, 0, doc.page.width, 6).fill(brandColor);

  doc.fontSize(9).font("Helvetica-Bold").fillColor(textMuted).text((owner?.businessName || owner?.name || "").toUpperCase(), 50, 40);
  doc.fontSize(20).font("Helvetica-Bold").fillColor(textDark).text(title, 50, 58);
  doc.fontSize(8).font("Helvetica").fillColor(textMuted).text(`Generated ${new Date().toLocaleString()}`, 50, 84);

  doc.moveTo(PAGE_LEFT, 105).lineTo(PAGE_RIGHT, 105).strokeColor(border).lineWidth(1).stroke();

  // ---- Summary chips ----
  let y = 118;
  if (summaryLines.length) {
    const chipGap = 10;
    let x = PAGE_LEFT;
    summaryLines.forEach((line) => {
      const chipWidth = doc.widthOfString(line, { font: "Helvetica-Bold", size: 9 }) + 20;
      doc.roundedRect(x, y, chipWidth, 24, 4).fillAndStroke("#f5f3ff", "#ede9fe");
      doc.fontSize(9).font("Helvetica-Bold").fillColor(brandColor).text(line, x + 10, y + 7);
      x += chipWidth + chipGap;
    });
    y += 40;
  }

  if (!columns || !rows) {
    doc.end();
    return;
  }

  // ---- Table ----
  const widths = columnWidths && columnWidths.length === columns.length
    ? columnWidths.map((w) => (w / 100) * TABLE_WIDTH)
    : columns.map(() => TABLE_WIDTH / columns.length);

  const colX = [];
  let cursor = PAGE_LEFT;
  widths.forEach((w) => { colX.push(cursor); cursor += w; });

  const drawHeader = (headerY) => {
    doc.rect(PAGE_LEFT, headerY, TABLE_WIDTH, 24).fill("#f3f4f6");
    doc.fontSize(9).font("Helvetica-Bold").fillColor(textDark);
    columns.forEach((col, i) => {
      const colAlign = align?.[i] || "left";
      doc.text(col.toUpperCase(), colX[i] + 8, headerY + 8, { width: widths[i] - 12, align: colAlign });
    });
  };

  drawHeader(y);
  y += 24;
  let rowIndex = 0;

  rows.forEach((row) => {
    if (y > doc.page.height - 90) {
      doc.addPage();
      y = 50;
      drawHeader(y);
      y += 24;
      rowIndex = 0;
    }

    if (rowIndex % 2 === 1) doc.rect(PAGE_LEFT, y, TABLE_WIDTH, 22).fill("#fafafa");

    doc.fontSize(9).font("Helvetica").fillColor(textDark);
    row.forEach((cell, i) => {
      const colAlign = align?.[i] || "left";
      doc.text(String(cell), colX[i] + 8, y + 6, { width: widths[i] - 12, align: colAlign });
    });

    y += 22;
    rowIndex += 1;
  });

  doc.moveTo(PAGE_LEFT, y + 4).lineTo(PAGE_RIGHT, y + 4).strokeColor(border).stroke();

  // ---- Footer ----
  const footerY = doc.page.height - 50;
  doc.fontSize(8).font("Helvetica").fillColor(textMuted).text(
    `${owner?.businessName || owner?.name || "LOFA Business OS"} · Confidential`,
    PAGE_LEFT,
    footerY,
    { width: TABLE_WIDTH, align: "center" }
  );

  doc.end();
};
