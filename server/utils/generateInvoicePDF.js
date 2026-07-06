import PDFDocument from "pdfkit";

// Column layout (fixed, left-anchored) - used for both header and rows so nothing drifts
const COLS = {
  desc: { x: 50, width: 230 },
  qty: { x: 290, width: 50 },
  rate: { x: 350, width: 80 },
  total: { x: 440, width: 80 },
};
const PAGE_RIGHT = 520;

// Generates a professionally designed PDF invoice (with business/company header)
// and streams it directly to the HTTP response.
// `owner` = the logged-in business user (name, businessName, email, mobile, address, gstNumber)
export const generateInvoicePDF = (invoice, owner, res) => {
  const doc = new PDFDocument({ margin: 50, size: "A4" });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=invoice-${invoice.invoiceNumber}.pdf`);
  doc.pipe(res);

  const brandColor = "#7c5cff";
  const textDark = "#111827";
  const textMuted = "#6b7280";
  const border = "#e5e7eb";

  // ---- Top brand bar ----
  doc.rect(0, 0, doc.page.width, 6).fill(brandColor);

  // ---- Header: business info (left) + INVOICE title (right) ----
  const headerTop = 40;
  doc.fillColor(textDark).fontSize(16).font("Helvetica-Bold").text(owner?.businessName || owner?.name || "Your Business", 50, headerTop);
  doc.fontSize(9).font("Helvetica").fillColor(textMuted);
  let infoY = headerTop + 20;
  if (owner?.address) { doc.text(owner.address, 50, infoY, { width: 260 }); infoY += 13; }
  if (owner?.email) { doc.text(`Email: ${owner.email}`, 50, infoY); infoY += 13; }
  if (owner?.mobile) { doc.text(`Phone: ${owner.mobile}`, 50, infoY); infoY += 13; }
  if (owner?.gstNumber) { doc.text(`GSTIN: ${owner.gstNumber}`, 50, infoY); infoY += 13; }

  doc.fontSize(22).font("Helvetica-Bold").fillColor(brandColor).text("INVOICE", 300, headerTop, { width: 220, align: "right" });
  doc.fontSize(10).font("Helvetica").fillColor(textMuted).text(`#${invoice.invoiceNumber}`, 300, headerTop + 28, { width: 220, align: "right" });
  doc.text(`Issued: ${new Date(invoice.createdAt || Date.now()).toLocaleDateString()}`, 300, headerTop + 42, { width: 220, align: "right" });
  doc.text(`Due: ${new Date(invoice.dueDate).toLocaleDateString()}`, 300, headerTop + 56, { width: 220, align: "right" });

  const statusColors = { Paid: "#22c55e", Pending: "#f59e0b", Overdue: "#ef4444" };
  doc.roundedRect(430, headerTop + 74, 90, 20, 4).fill(statusColors[invoice.status] || "#94a3b8");
  doc.fontSize(9).font("Helvetica-Bold").fillColor("#ffffff").text(invoice.status.toUpperCase(), 430, headerTop + 79, { width: 90, align: "center" });

  const afterHeaderY = Math.max(infoY, headerTop + 110) + 10;
  doc.moveTo(50, afterHeaderY).lineTo(PAGE_RIGHT, afterHeaderY).strokeColor(border).lineWidth(1).stroke();

  // ---- Bill To ----
  let y = afterHeaderY + 20;
  doc.fontSize(9).font("Helvetica-Bold").fillColor(textMuted).text("BILL TO", 50, y);
  y += 16;
  doc.fontSize(11).font("Helvetica-Bold").fillColor(textDark).text(invoice.client?.name || "Client", 50, y);
  y += 15;
  doc.fontSize(9).font("Helvetica").fillColor(textMuted);
  if (invoice.client?.company) { doc.text(invoice.client.company, 50, y); y += 13; }
  if (invoice.client?.email) { doc.text(invoice.client.email, 50, y); y += 13; }
  if (invoice.client?.address) { doc.text(invoice.client.address, 50, y, { width: 260 }); y += 13; }

  y += 15;

  // ---- Line items table ----
  const tableTop = y;
  doc.rect(50, tableTop, PAGE_RIGHT - 50, 22).fill("#f3f4f6");
  doc.fontSize(9).font("Helvetica-Bold").fillColor(textDark);
  doc.text("DESCRIPTION", COLS.desc.x + 6, tableTop + 7, { width: COLS.desc.width - 6 });
  doc.text("QTY", COLS.qty.x, tableTop + 7, { width: COLS.qty.width, align: "right" });
  doc.text("RATE", COLS.rate.x, tableTop + 7, { width: COLS.rate.width, align: "right" });
  doc.text("AMOUNT", COLS.total.x, tableTop + 7, { width: COLS.total.width - 6, align: "right" });

  let rowY = tableTop + 30;
  let subtotal = 0;

  invoice.items.forEach((item, idx) => {
    const lineTotal = item.quantity * item.rate;
    subtotal += lineTotal;
    if (idx % 2 === 1) doc.rect(50, rowY - 6, PAGE_RIGHT - 50, 20).fill("#fafafa");

    doc.fontSize(9).font("Helvetica").fillColor(textDark);
    doc.text(item.description, COLS.desc.x + 6, rowY, { width: COLS.desc.width - 6 });
    doc.text(String(item.quantity), COLS.qty.x, rowY, { width: COLS.qty.width, align: "right" });
    doc.text(`$${item.rate.toFixed(2)}`, COLS.rate.x, rowY, { width: COLS.rate.width, align: "right" });
    doc.text(`$${lineTotal.toFixed(2)}`, COLS.total.x, rowY, { width: COLS.total.width - 6, align: "right" });
    rowY += 20;
  });

  doc.moveTo(50, rowY + 4).lineTo(PAGE_RIGHT, rowY + 4).strokeColor(border).stroke();
  rowY += 16;

  const gstAmount = (subtotal * (invoice.gstPercent || 0)) / 100;

  // ---- Totals block, right-aligned ----
  const totalsLabelX = 340;
  const totalsValX = COLS.total.x;
  const totalsValW = COLS.total.width - 6;

  doc.fontSize(9).font("Helvetica").fillColor(textMuted).text("Subtotal", totalsLabelX, rowY, { width: 100, align: "right" });
  doc.fillColor(textDark).text(`$${subtotal.toFixed(2)}`, totalsValX, rowY, { width: totalsValW, align: "right" });
  rowY += 18;

  if (invoice.gstPercent > 0) {
    doc.fillColor(textMuted).text(`GST (${invoice.gstPercent}%)`, totalsLabelX, rowY, { width: 100, align: "right" });
    doc.fillColor(textDark).text(`$${gstAmount.toFixed(2)}`, totalsValX, rowY, { width: totalsValW, align: "right" });
    rowY += 18;
  }

  doc.moveTo(totalsLabelX, rowY + 2).lineTo(PAGE_RIGHT, rowY + 2).strokeColor(border).stroke();
  rowY += 10;

  doc.fontSize(12).font("Helvetica-Bold").fillColor(brandColor).text("TOTAL DUE", totalsLabelX, rowY, { width: 100, align: "right" });
  doc.text(`$${invoice.amount.toFixed(2)}`, totalsValX, rowY, { width: totalsValW, align: "right" });

  // ---- Notes ----
  if (invoice.notes) {
    rowY += 40;
    doc.fontSize(9).font("Helvetica-Bold").fillColor(textMuted).text("NOTES", 50, rowY);
    doc.font("Helvetica").fillColor(textDark).text(invoice.notes, 50, rowY + 14, { width: 400 });
  }

  // ---- Footer ----
  const footerY = doc.page.height - 60;
  doc.moveTo(50, footerY).lineTo(PAGE_RIGHT, footerY).strokeColor(border).stroke();
  doc.fontSize(8).font("Helvetica").fillColor(textMuted).text(
    `Generated by ${owner?.businessName || owner?.name || "LOFA Business OS"} · Thank you for your business.`,
    50,
    footerY + 10,
    { width: PAGE_RIGHT - 50, align: "center" }
  );

  doc.end();
};
