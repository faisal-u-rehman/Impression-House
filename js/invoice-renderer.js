/**
 * Renders the live HTML invoice preview closely matching new.pdf,
 * including multi-page splitting (10 items on page 1, repeating headers on subsequent pages).
 */
const InvoiceRenderer = (() => {
  const FIRST_PAGE_ITEMS = 10;
  const NEXT_PAGE_ITEMS = 12;

  function paginateItems(items) {
    if (!items || items.length === 0) {
      return [[]];
    }
    const pages = [];
    pages.push(items.slice(0, FIRST_PAGE_ITEMS));
    let cursor = FIRST_PAGE_ITEMS;
    while (cursor < items.length) {
      pages.push(items.slice(cursor, cursor + NEXT_PAGE_ITEMS));
      cursor += NEXT_PAGE_ITEMS;
    }
    return pages;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderPreview(container, invoiceState) {
    const pages = paginateItems(invoiceState.items);
    const totalPages = pages.length;

    const subtotal = invoiceState.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const html = pages
      .map((pageItems, pageIdx) => {
        const isFirstPage = pageIdx === 0;
        const isLastPage = pageIdx === totalPages - 1;

        const headerBlock = isFirstPage
          ? `
            <div class="inv-top-row">
              <div class="inv-title">INVOICE</div>
              <div class="inv-business">
                <div class="inv-business-name">${escapeHtml(BUSINESS_INFO.name)}</div>
                <div class="inv-business-addr">
                  ${escapeHtml(BUSINESS_INFO.addressLine1)}<br />
                  ${escapeHtml(BUSINESS_INFO.addressLine2)}
                </div>
              </div>
            </div>

            <div class="inv-meta-row">
              <div>
                <div class="inv-bill-label">BILL TO</div>
                <div class="inv-cust-name">${escapeHtml(invoiceState.customerName || "—")}</div>
                <div class="inv-cust-phone">${escapeHtml(invoiceState.customerPhone || "")}</div>
              </div>
              <table class="inv-details-table">
                <tr>
                  <td>INVOICE #</td>
                  <td>${escapeHtml(invoiceState.invoiceNumber || "invoice-1")}</td>
                </tr>
                <tr>
                  <td>ISSUED</td>
                  <td>${escapeHtml(formatInvoiceDate(invoiceState.issuedDate) || "—")}</td>
                </tr>
                ${
                  invoiceState.dueDate
                    ? `<tr><td>DUE</td><td>${escapeHtml(formatInvoiceDate(invoiceState.dueDate))}</td></tr>`
                    : ""
                }
              </table>
            </div>
          `
          : "";

        const rowsHtml =
          pageItems.length > 0
            ? pageItems
                .map((item) => {
                  const lineTotal = item.price * item.quantity;
                  return `
                    <tr>
                      <td>
                        <div class="inv-item-name">${escapeHtml(item.name)}</div>
                        <div class="inv-item-size">${escapeHtml(item.sizeMl)} ML</div>
                      </td>
                      <td>${formatPKR(item.price)}</td>
                      <td>${item.quantity}</td>
                      <td>${formatPKR(lineTotal)}</td>
                    </tr>
                  `;
                })
                .join("")
            : `
              <tr>
                <td colspan="4" style="text-align:center;color:#718096;padding:24px 0;">
                  Add products to preview invoice items
                </td>
              </tr>
            `;

        const summaryBlock = isLastPage
          ? `
            <div class="inv-summary-wrap">
              <table class="inv-summary-table">
                <tr>
                  <td>Subtotal</td>
                  <td>${formatPKR(subtotal)}</td>
                </tr>
                <tr>
                  <td>Total</td>
                  <td>${formatPKR(subtotal)}</td>
                </tr>
                <tr class="due-row">
                  <td>Amount Due</td>
                  <td>${formatPKR(subtotal)}</td>
                </tr>
              </table>
            </div>
          `
          : "";

        return `
          <div class="invoice-sheet">
            <div>
              ${headerBlock}
              <table class="inv-items-table">
                <thead>
                  <tr>
                    <th>ITEM</th>
                    <th>PRICE</th>
                    <th>QUANTITY</th>
                    <th>AMOUNT</th>
                  </tr>
                </thead>
                <tbody>
                  ${rowsHtml}
                </tbody>
              </table>
              ${summaryBlock}
            </div>

            <div class="inv-sheet-footer">
              <div class="inv-brand-mark">
                <div class="inv-brand-emblem">DP</div>
                <div class="inv-brand-text">
                  DANISH
                  <span>PERFUME</span>
                </div>
              </div>
              <div class="inv-page-num">${pageIdx + 1}/${totalPages}</div>
            </div>
          </div>
        `;
      })
      .join("");

    container.innerHTML = html;
  }

  return {
    renderPreview,
    paginateItems
  };
})();
