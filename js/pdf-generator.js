/**
 * Generates a crisp, multi-page A4 vector PDF matching new.pdf layout,
 * with custom DANISH PERFUME brand mark and zero third-party watermarks.
 */
const PdfGenerator = (() => {
  function drawBrandMark(doc, x, y) {
    doc.setDrawColor(28, 36, 48);
    doc.setLineWidth(0.4);
    doc.rect(x, y - 5.5, 7.5, 7.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(28, 36, 48);
    doc.text("DP", x + 3.75, y - 0.7, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text("DANISH", x + 9.5, y - 2.2);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(90, 101, 119);
    doc.text("PERFUME", x + 9.5, y + 1.5);
  }

  function drawTableHeader(doc, y, marginLeft, contentWidth) {
    const colItemX = marginLeft;
    const colPriceX = marginLeft + contentWidth * 0.64;
    const colQtyX = marginLeft + contentWidth * 0.80;
    const colAmtX = marginLeft + contentWidth;

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.35);
    doc.line(marginLeft, y, marginLeft + contentWidth, y);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(74, 85, 104);

    const textY = y + 5.2;
    doc.text("ITEM", colItemX, textY);
    doc.text("PRICE", colPriceX, textY, { align: "right" });
    doc.text("QUANTITY", colQtyX, textY, { align: "center" });
    doc.text("AMOUNT", colAmtX, textY, { align: "right" });

    doc.line(marginLeft, y + 7.8, marginLeft + contentWidth, y + 7.8);
    return y + 13;
  }

  function generate(invoiceState) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      throw new Error("PDF library failed to load. Please check your internet connection.");
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4"
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginLeft = 18;
    const marginRight = 18;
    const contentWidth = pageWidth - marginLeft - marginRight;
    const footerY = pageHeight - 14;
    const maxBodyY = pageHeight - 36;

    const colItemX = marginLeft;
    const colPriceX = marginLeft + contentWidth * 0.64;
    const colQtyX = marginLeft + contentWidth * 0.80;
    const colAmtX = marginLeft + contentWidth;

    let y = 22;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(28, 36, 48);
    doc.text("INVOICE", marginLeft, y);

    doc.setFontSize(10);
    doc.text(BUSINESS_INFO.name, pageWidth - marginRight, y - 3, { align: "right" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(74, 85, 104);
    const addrLines = doc.splitTextToSize(
      `${BUSINESS_INFO.addressLine1}\n${BUSINESS_INFO.addressLine2}`,
      75
    );
    doc.text(addrLines, pageWidth - marginRight, y + 2, { align: "right" });

    y += 22;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(90, 101, 119);
    doc.text("BILL TO", marginLeft, y);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(28, 36, 48);
    doc.text(invoiceState.customerName || "—", marginLeft, y + 5.5);

    if (invoiceState.customerPhone) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(74, 85, 104);
      doc.text(invoiceState.customerPhone, marginLeft, y + 10.5);
    }

    const metaLabelX = pageWidth - marginRight - 46;
    const metaValX = pageWidth - marginRight;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(90, 101, 119);
    doc.text("INVOICE #", metaLabelX, y);
    doc.setTextColor(28, 36, 48);
    doc.text(invoiceState.invoiceNumber || "invoice-1", metaValX, y, { align: "right" });

    doc.setTextColor(90, 101, 119);
    doc.text("ISSUED", metaLabelX, y + 5.5);
    doc.setTextColor(28, 36, 48);
    doc.text(formatInvoiceDate(invoiceState.issuedDate) || "—", metaValX, y + 5.5, { align: "right" });

    if (invoiceState.dueDate) {
      doc.setTextColor(90, 101, 119);
      doc.text("DUE", metaLabelX, y + 11);
      doc.setTextColor(28, 36, 48);
      doc.text(formatInvoiceDate(invoiceState.dueDate), metaValX, y + 11, { align: "right" });
    }

    y += 22;
    y = drawTableHeader(doc, y, marginLeft, contentWidth);

    const rowHeight = 13.5;
    let subtotal = 0;

    invoiceState.items.forEach((item) => {
      if (y + rowHeight > maxBodyY) {
        doc.addPage();
        y = 20;
        y = drawTableHeader(doc, y, marginLeft, contentWidth);
      }

      const lineAmount = item.price * item.quantity;
      subtotal += lineAmount;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(28, 36, 48);
      doc.text(String(item.name), colItemX, y);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(90, 101, 119);
      doc.text(`${item.sizeMl} ML`, colItemX, y + 4.3);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(28, 36, 48);
      doc.text(formatPKR(item.price), colPriceX, y, { align: "right" });
      doc.text(String(item.quantity), colQtyX, y, { align: "center" });
      doc.text(formatPKR(lineAmount), colAmtX, y, { align: "right" });

      doc.setDrawColor(238, 242, 247);
      doc.setLineWidth(0.25);
      doc.line(marginLeft, y + 7.2, marginLeft + contentWidth, y + 7.2);

      y += rowHeight;
    });

    if (y + 30 > maxBodyY) {
      doc.addPage();
      y = 24;
    }

    y += 4;
    const sumLabelX = pageWidth - marginRight - 55;
    const sumValX = pageWidth - marginRight;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(74, 85, 104);
    doc.text("Subtotal", sumLabelX, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(28, 36, 48);
    doc.text(formatPKR(subtotal), sumValX, y, { align: "right" });

    y += 6.5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(74, 85, 104);
    doc.text("Total", sumLabelX, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(28, 36, 48);
    doc.text(formatPKR(subtotal), sumValX, y, { align: "right" });

    y += 3.5;
    doc.setDrawColor(28, 36, 48);
    doc.setLineWidth(0.4);
    doc.line(sumLabelX, y, sumValX, y);

    y += 5.5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(28, 36, 48);
    doc.text("Amount Due", sumLabelX, y);
    doc.text(formatPKR(subtotal), sumValX, y, { align: "right" });

    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.25);
      doc.line(marginLeft, footerY - 7, pageWidth - marginRight, footerY - 7);

      drawBrandMark(doc, marginLeft, footerY);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(90, 101, 119);
      doc.text(`${i}/${totalPages}`, pageWidth - marginRight, footerY, { align: "right" });
    }

    const safeFileName = (invoiceState.invoiceNumber || "invoice-1")
      .replace(/[^a-zA-Z0-9-_]/g, "_");
    doc.save(`${safeFileName}.pdf`);
  }

  return {
    generate
  };
})();
