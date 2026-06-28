import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import type { OrderInvoicePayload, InvoiceAddress } from "@/lib/invoicePdfTypes";

type DocWithAutoTable = jsPDF & { lastAutoTable?: { finalY: number } };

function finalY(doc: jsPDF, fallback: number): number {
  const y = (doc as DocWithAutoTable).lastAutoTable?.finalY;
  return typeof y === "number" ? y : fallback;
}

function addrLines(a: InvoiceAddress | null | undefined): string[] {
  if (!a) return ["—"];
  const lines: string[] = [];
  const name = [a.firstName, a.lastName].filter(Boolean).join(" ");
  if (name) lines.push(name);
  if (a.address) lines.push(String(a.address));
  if (a.landmark) lines.push(`Landmark: ${a.landmark}`);
  const cityLine = [a.city, a.state, a.pinCode].filter(Boolean).join(", ");
  if (cityLine) lines.push(cityLine);
  if (a.country) lines.push(a.country);
  if (a.mobile) lines.push(`Mobile: ${a.mobile}`);
  if (!lines.length) return ["—"];
  // Prevent overflow in the fixed-height address cards.
  const maxLines = 5;
  if (lines.length <= maxLines) return lines;
  return [...lines.slice(0, maxLines - 1), "…"];
}

function cleanMoney(v: unknown): string {
  const s = String(v ?? "").trim();
  if (!s) return "";
  // jsPDF default fonts don't render ₹; it shows as "1" in the PDF.
  const normalized = s.replace(/₹/g, "Rs.").replace(/\s+/g, " ").trim();
  const match = normalized.match(/^([^\d-]*)(-?\d+(?:\.\d+)?)(.*)$/);
  if (!match) return normalized;
  const num = Number(match[2]);
  if (!Number.isFinite(num)) return normalized;
  const rounded = Number.isInteger(num) ? String(num) : String(Math.round(num * 100) / 100);
  return `${match[1]}${rounded}${match[3]}`.trim();
}

function parseMoneyAmount(v: unknown): number {
  const num = Number(String(v ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(num) ? num : 0;
}

function priceIconFromSample(...amounts: unknown[]): string {
  for (const amount of amounts) {
    const prefix = String(amount ?? "")
      .replace(/[\d.,\s-]+/g, "")
      .trim();
    if (prefix) return prefix;
  }
  return "Rs.";
}

/** One tax line like order detail (SGST ₹292), not split SGST + CGST halves. */
function consolidatedTaxRows(invoice: OrderInvoicePayload): Array<[string, string]> {
  const gstDetails = (invoice.gstDetails ?? []).filter((r) => parseMoneyAmount(r.amount) > 0);
  if (!gstDetails.length) return [];

  const igstRow = gstDetails.find((r) => /igst/i.test(String(r.name ?? "")));
  const igstAmt = parseMoneyAmount(igstRow?.amount);
  if (igstAmt > 0) {
    return [[String(igstRow?.name ?? "IGST"), cleanMoney(igstRow?.amount)]];
  }

  const sgstRow = gstDetails.find((r) => /sgst/i.test(String(r.name ?? "")));
  const cgstRow = gstDetails.find((r) => /cgst/i.test(String(r.name ?? "")));
  const totalTax =
    parseMoneyAmount(sgstRow?.amount) + parseMoneyAmount(cgstRow?.amount);
  if (totalTax <= 0) return [];

  const label =
    String(sgstRow?.name ?? "")
      .replace(/\s*@\s*[\d.]+%/i, "")
      .trim() || "SGST";
  const icon = priceIconFromSample(sgstRow?.amount, cgstRow?.amount);
  return [[label, cleanMoney(`${icon} ${totalTax}`)]];
}

function insertRowsBeforeTotals(
  details: Array<[string, string]>,
  extra: Array<[string, string]>,
): Array<[string, string]> {
  if (!extra.length) return details;
  const insertBefore = details.findIndex(([name]) =>
    /^(total price|total paid|payable amount)$/i.test(name.trim()),
  );
  if (insertBefore === -1) return [...details, ...extra];
  return [...details.slice(0, insertBefore), ...extra, ...details.slice(insertBefore)];
}

/** Drop Payable Amount when it matches Total Price (no wallet). */
function dedupeSummaryTotals(rows: Array<[string, string]>): Array<[string, string]> {
  const totalRow = rows.find(([name]) => /^(total price|total paid)$/i.test(name.trim()));
  const hasWallet = rows.some(([name]) => /wallet amount used/i.test(name.trim()));
  if (!totalRow || hasWallet) return rows;

  return rows.filter(([name, amount]) => {
    if (!/^payable amount$/i.test(name.trim())) return true;
    return amount.trim() !== totalRow[1].trim();
  });
}

function normalizeSummaryLabel(name: string): string {
  const trimmed = name.trim();
  if (/^total price$/i.test(trimmed)) return "Total paid";
  return trimmed;
}

function paymentSummaryRows(invoice: OrderInvoicePayload): Array<[string, string]> {
  const details = (invoice.paymentDetails ?? []).map(
    (r) => [normalizeSummaryLabel(String(r.name ?? "")), cleanMoney(r.amount)] as [string, string],
  );
  return dedupeSummaryTotals(
    insertRowsBeforeTotals(details, consolidatedTaxRows(invoice)),
  );
}

function addressKey(a: InvoiceAddress | null | undefined): string {
  if (!a) return "";
  return [
    a.firstName,
    a.lastName,
    a.address,
    a.landmark,
    a.city,
    a.state,
    a.pinCode,
    a.country,
    a.mobile,
  ]
    .map((v) => String(v ?? "").trim().toLowerCase())
    .join("|");
}

/** Builds a PDF blob in the browser (nothing is stored on server or in the repo). */
export function buildInvoiceClientPdf(invoice: OrderInvoicePayload): Blob {
  const doc = new jsPDF({ orientation: "l", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 8;
  let y = margin;
  const brand = {
    // Match UI secondary / "New request" button (--color-secondary: #a76e29)
    headerFill: [167, 110, 41] as [number, number, number],
    headerText: 255 as const,
    subtle: [252, 248, 242] as [number, number, number],
  };

  doc.setFont("helvetica", "bold");
  doc.setFillColor(...brand.headerFill);
  doc.roundedRect(margin, y, pageW - 2 * margin, 12, 3, 3, "F");
  doc.setTextColor(brand.headerText);
  doc.setFontSize(18);
  doc.text("Tax Invoice", pageW / 2, y + 8, { align: "center" });
  doc.setTextColor(20);
  y += 16;

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  const company = [invoice.invoiceCompanyName, invoice.invoiceCompanyAddress].filter(Boolean).join("\n");
  // Company block (left)
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin, y, 98, 24, 3, 3, "S");
  doc.setFont("helvetica", "bold");
  doc.text("Seller", margin + 4, y + 7);
  doc.setFont("helvetica", "normal");
  doc.text(company || "—", margin + 4, y + 13, { maxWidth: 90 });

  const metaX = margin + 102;
  // Meta block (right)
  doc.roundedRect(metaX, y, pageW - margin - metaX, 28, 3, 3, "S");
  doc.setFont("helvetica", "bold");
  doc.text("Order", metaX + 4, y + 7);
  doc.setFont("helvetica", "normal");
  doc.text(`Order No: ${invoice.orderNumber}`, metaX + 4, y + 13);
  doc.text(`Order Date: ${invoice.orderDate}`, metaX + 4, y + 18);
  doc.text(`Order Status: ${invoice.orderStatus ?? "—"}`, metaX + 4, y + 22);
  doc.text(`Invoice No: ${invoice.invoiceNumber}`, metaX + 72, y + 13);
  doc.text(`Invoice Date: ${invoice.invoiceDate}`, metaX + 72, y + 18);
  y += 34;

  doc.setFont("helvetica", "bold");
  const billing = invoice.billingAddress ?? undefined;
  const shipping = invoice.shippingAddress ?? undefined;
  const sameAddress =
    billing &&
    shipping &&
    addressKey(billing) === addressKey(shipping);
  const addrH = 30;
  doc.setFontSize(9);
  if (sameAddress) {
    const addrW = pageW - 2 * margin;
    doc.roundedRect(margin, y, addrW, addrH, 3, 3, "S");
    doc.text("Bill to / Ship to", margin + 4, y + 7);
    doc.setFont("helvetica", "normal");
    doc.text(addrLines(billing).join("\n"), margin + 4, y + 13, { maxWidth: addrW - 8 });
  } else {
    const addrW = (pageW - 2 * margin - 6) / 2;
    doc.roundedRect(margin, y, addrW, addrH, 3, 3, "S");
    doc.roundedRect(margin + addrW + 6, y, addrW, addrH, 3, 3, "S");
    doc.text("Bill to", margin + 4, y + 7);
    doc.text("Ship to", margin + addrW + 10, y + 7);
    doc.setFont("helvetica", "normal");
    doc.text(addrLines(billing).join("\n"), margin + 4, y + 13, { maxWidth: addrW - 8 });
    doc.text(addrLines(shipping).join("\n"), margin + addrW + 10, y + 13, { maxWidth: addrW - 8 });
  }
  doc.setFontSize(10);
  y += addrH + 6;

  const productRows = (invoice.products ?? []).map((p) => [
    String(p.sno),
    String(p.productName ?? ""),
    String(p.productCode ?? ""),
    String(p.hsnCode ?? ""),
    String(p.purity ?? ""),
    String(p.qty ?? ""),
    String(p.netWeight ?? ""),
    cleanMoney(p.preDiscountValue),
    cleanMoney(p.discount),
    cleanMoney(p.finalPrice),
  ]);

  autoTable(doc, {
    startY: y,
    head: [["Sr", "Description", "Code", "HSN", "Purity", "Qty", "Net Wt", "Pre Disc", "Disc", "Line Total"]],
    body: productRows.length ? productRows : [["—", "No line items", "", "", "", "", "", "", "", ""]],
    styles: { fontSize: 8, cellPadding: 0.8, overflow: "linebreak" },
    headStyles: { fillColor: brand.headerFill, textColor: brand.headerText, fontStyle: "bold" },
    alternateRowStyles: { fillColor: brand.subtle },
    margin: { left: margin, right: margin },
  });
  y = finalY(doc, y + 20) + 6;

  const payBody = (invoice.payments ?? []).map((p) => [
    String(p.mode ?? ""),
    String(p.number ?? ""),
    String(p.date ?? ""),
    cleanMoney(p.amount),
  ]);
  autoTable(doc, {
    startY: y,
    head: [["Mode", "Doc / Ref", "Date", "Amount"]],
    body: payBody.length ? payBody : [["—", "—", "—", "—"]],
    styles: { fontSize: 9, cellPadding: 1.2 },
    headStyles: { fillColor: brand.headerFill, textColor: brand.headerText, fontStyle: "bold" },
    alternateRowStyles: { fillColor: brand.subtle },
    margin: { left: margin, right: margin },
  });
  y = finalY(doc, y) + 6;

  autoTable(doc, {
    startY: y,
    head: [["Payment summary", ""]],
    body: paymentSummaryRows(invoice),
    styles: { fontSize: 9, cellPadding: 1.2 },
    headStyles: { fillColor: brand.headerFill, textColor: brand.headerText, fontStyle: "bold" },
    alternateRowStyles: { fillColor: brand.subtle },
    margin: { left: margin, right: margin },
  });
  y = finalY(doc, y) + 6;

  doc.setFontSize(7);
  if (invoice.invoiceCertifyText) {
    doc.text(invoice.invoiceCertifyText, margin, y, { maxWidth: pageW - 2 * margin });
    y += 8;
  }
  doc.text(`Invoice value (in words): ${invoice.invoiceAmount ?? ""}`, margin, y);
  y += 6;
  doc.text(`Customer: ${invoice.customerName ?? ""}`, margin, y);
  y += 8;
  if (invoice.invoiceBottomText) {
    doc.text(invoice.invoiceBottomText, pageW / 2, y, { align: "center", maxWidth: pageW - 2 * margin });
  }
  // footer separator
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, pageH - 10, pageW - margin, pageH - 10);

  return doc.output("blob");
}
