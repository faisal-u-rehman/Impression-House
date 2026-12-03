/**
 * Main UI controller connecting Product Management, Customer Management,
 * Invoice Creation, Live Preview, and PDF Export.
 */
document.addEventListener("DOMContentLoaded", () => {
  let products = StorageService.getProducts();
  let customers = StorageService.getCustomers();
  let selectedProductForAdd = null;

  const invoiceState = {
    invoiceNumber: StorageService.getNextInvoiceNumber(),
    issuedDate: new Date().toISOString().slice(0, 10),
    dueDate: "",
    customerName: "",
    customerPhone: "",
    items: []
  };

  const el = {
    invoiceNumber: document.getElementById("invoiceNumber"),
    issuedDate: document.getElementById("issuedDate"),
    dueDate: document.getElementById("dueDate"),
    customerSearch: document.getElementById("customerSearch"),
    customerDropdown: document.getElementById("customerDropdown"),
    selectedCustomerPhone: document.getElementById("selectedCustomerPhone"),
    productSearch: document.getElementById("productSearch"),
    productDropdown: document.getElementById("productDropdown"),
    productQtyInput: document.getElementById("productQtyInput"),
    btnAddLineItem: document.getElementById("btnAddLineItem"),
    invoiceItemsBody: document.getElementById("invoiceItemsBody"),
    formSubtotal: document.getElementById("formSubtotal"),
    formTotal: document.getElementById("formTotal"),
    formAmountDue: document.getElementById("formAmountDue"),
    btnDownloadPdf: document.getElementById("btnDownloadPdf"),
    btnNewInvoice: document.getElementById("btnNewInvoice"),
    previewContainer: document.getElementById("invoicePreviewContainer"),

    productForm: document.getElementById("productForm"),
    editProductId: document.getElementById("editProductId"),
    prodName: document.getElementById("prodName"),
    prodSize: document.getElementById("prodSize"),
    prodPrice: document.getElementById("prodPrice"),
    btnSaveProduct: document.getElementById("btnSaveProduct"),
    btnCancelProductEdit: document.getElementById("btnCancelProductEdit"),
    manageProductFilter: document.getElementById("manageProductFilter"),
    savedProductsBody: document.getElementById("savedProductsBody"),
    productCountBadge: document.getElementById("productCountBadge"),

    customerForm: document.getElementById("customerForm"),
    editCustomerId: document.getElementById("editCustomerId"),
    custName: document.getElementById("custName"),
    custPhone: document.getElementById("custPhone"),
    btnSaveCustomer: document.getElementById("btnSaveCustomer"),
    btnCancelCustomerEdit: document.getElementById("btnCancelCustomerEdit"),
    savedCustomersBody: document.getElementById("savedCustomersBody"),
    customerCountBadge: document.getElementById("customerCountBadge"),

    btnExportJson: document.getElementById("btnExportJson"),
    inputImportJson: document.getElementById("inputImportJson"),
    btnResetDefaults: document.getElementById("btnResetDefaults"),
    toast: document.getElementById("toast")
  };

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.toast.classList.remove("show");
    }, 2800);
  }

  function syncFormMetaInputs() {
    el.invoiceNumber.value = invoiceState.invoiceNumber;
    el.issuedDate.value = invoiceState.issuedDate;
    el.dueDate.value = invoiceState.dueDate;
    el.customerSearch.value = invoiceState.customerName;
    el.selectedCustomerPhone.value = invoiceState.customerPhone;
  }

  function updateInvoiceTotalsAndPreview() {
    const subtotal = invoiceState.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const formatted = formatPKR(subtotal);
    el.formSubtotal.textContent = formatted;
    el.formTotal.textContent = formatted;
    el.formAmountDue.textContent = formatted;

    InvoiceRenderer.renderPreview(el.previewContainer, invoiceState);
  }

  function renderInvoiceItemsTable() {
    if (invoiceState.items.length === 0) {
      el.invoiceItemsBody.innerHTML = `
        <tr class="empty-row">
          <td colspan="5">No products added yet. Search and select a product above.</td>
        </tr>
      `;
      updateInvoiceTotalsAndPreview();
      return;
    }

    el.invoiceItemsBody.innerHTML = invoiceState.items
      .map((item, idx) => {
        const amount = item.price * item.quantity;
        return `
          <tr>
            <td>
              <strong>${escapeText(item.name)}</strong><br />
              <small style="color:#5c677d;">${item.sizeMl} ML</small>
            </td>
            <td>${formatPKR(item.price)}</td>
            <td>
              <input
                type="number"
                class="inline-qty-input"
                min="1"
                step="1"
                value="${item.quantity}"
                data-qty-index="${idx}"
                aria-label="Quantity for ${escapeText(item.name)}"
              />
            </td>
            <td><strong>${formatPKR(amount)}</strong></td>
            <td>
              <button
                type="button"
                class="btn btn-small btn-danger-text"
                data-remove-index="${idx}"
              >
                Remove
              </button>
            </td>
          </tr>
        `;
      })
      .join("");

    updateInvoiceTotalsAndPreview();
  }

  function escapeText(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ================= CUSTOMER SEARCH & SELECTION ================= */
  function renderCustomerSuggestions(query) {
    const q = query.trim().toLowerCase();
    const matches = customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );

    if (matches.length === 0) {
      el.customerDropdown.hidden = true;
      return;
    }

    el.customerDropdown.innerHTML = matches
      .map(
        (c) => `
        <li data-cust-id="${escapeText(c.id)}">
          <span><strong>${escapeText(c.name)}</strong></span>
          <span class="dropdown-sub">${escapeText(c.phone)}</span>
        </li>
      `
      )
      .join("");
    el.customerDropdown.hidden = false;
  }

  el.customerSearch.addEventListener("focus", () => {
    renderCustomerSuggestions(el.customerSearch.value);
  });

  el.customerSearch.addEventListener("input", (e) => {
    invoiceState.customerName = e.target.value;
    renderCustomerSuggestions(e.target.value);
    updateInvoiceTotalsAndPreview();
  });

  el.selectedCustomerPhone.addEventListener("input", (e) => {
    invoiceState.customerPhone = e.target.value;
    updateInvoiceTotalsAndPreview();
  });

  el.customerDropdown.addEventListener("click", (e) => {
    const li = e.target.closest("li[data-cust-id]");
    if (!li) return;
    const found = customers.find((c) => c.id === li.dataset.custId);
    if (found) {
      invoiceState.customerName = found.name;
      invoiceState.customerPhone = found.phone;
      el.customerSearch.value = found.name;
      el.selectedCustomerPhone.value = found.phone;
      el.customerDropdown.hidden = true;
      updateInvoiceTotalsAndPreview();
    }
  });

  /* ================= PRODUCT SEARCH & LINE ITEM ADDITION ================= */
  function renderProductSuggestions(query) {
    const q = query.trim().toLowerCase();
    const matches = products.filter((p) => {
      const label = `${p.name} ${p.sizeMl} ml`.toLowerCase();
      return label.includes(q);
    });

    if (matches.length === 0) {
      el.productDropdown.hidden = true;
      return;
    }

    el.productDropdown.innerHTML = matches
      .map(
        (p) => `
        <li data-prod-id="${escapeText(p.id)}">
          <span><strong>${escapeText(p.name)}</strong> (${p.sizeMl} ML)</span>
          <span class="dropdown-sub">${formatPKR(p.price)}</span>
        </li>
      `
      )
      .join("");
    el.productDropdown.hidden = false;
  }

  el.productSearch.addEventListener("focus", () => {
    renderProductSuggestions(el.productSearch.value);
  });

  el.productSearch.addEventListener("input", (e) => {
    selectedProductForAdd = null;
    renderProductSuggestions(e.target.value);
  });

  el.productDropdown.addEventListener("click", (e) => {
    const li = e.target.closest("li[data-prod-id]");
    if (!li) return;
    const found = products.find((p) => p.id === li.dataset.prodId);
    if (found) {
      selectedProductForAdd = found;
      el.productSearch.value = `${found.name} — ${found.sizeMl} ML (${formatPKR(found.price)})`;
      el.productDropdown.hidden = true;
      el.productQtyInput.focus();
    }
  });

  el.btnAddLineItem.addEventListener("click", () => {
    let productToAdd = selectedProductForAdd;

    if (!productToAdd) {
      const typed = el.productSearch.value.trim().toLowerCase();
      productToAdd = products.find(
        (p) =>
          `${p.name} — ${p.sizeMl} ml (${formatPKR(p.price)})`.toLowerCase() === typed ||
          `${p.name} ${p.sizeMl} ml`.toLowerCase() === typed
      );
    }

    if (!productToAdd) {
      showToast("Please select a product from the dropdown list.");
      el.productSearch.focus();
      return;
    }

    const qty = Math.floor(Number(el.productQtyInput.value));
    if (!qty || qty < 1) {
      showToast("Please enter a valid quantity of at least 1.");
      el.productQtyInput.focus();
      return;
    }

    const existingIndex = invoiceState.items.findIndex(
      (item) => item.productId === productToAdd.id
    );

    if (existingIndex >= 0) {
      invoiceState.items[existingIndex].quantity += qty;
    } else {
      invoiceState.items.push({
        productId: productToAdd.id,
        name: productToAdd.name,
        sizeMl: productToAdd.sizeMl,
        price: productToAdd.price,
        quantity: qty
      });
    }

    selectedProductForAdd = null;
    el.productSearch.value = "";
    el.productQtyInput.value = "1";
    renderInvoiceItemsTable();
  });

  el.invoiceItemsBody.addEventListener("input", (e) => {
    const idxAttr = e.target.dataset.qtyIndex;
    if (idxAttr === undefined) return;
    const idx = Number(idxAttr);
    const val = Math.floor(Number(e.target.value));
    if (val >= 1 && invoiceState.items[idx]) {
      invoiceState.items[idx].quantity = val;
      const row = e.target.closest("tr");
      if (row) {
        const amtCell = row.children[3];
        amtCell.innerHTML = `<strong>${formatPKR(
          invoiceState.items[idx].price * val
        )}</strong>`;
      }
      updateInvoiceTotalsAndPreview();
    }
  });

  el.invoiceItemsBody.addEventListener("click", (e) => {
    const removeIdx = e.target.dataset.removeIndex;
    if (removeIdx === undefined) return;
    invoiceState.items.splice(Number(removeIdx), 1);
    renderInvoiceItemsTable();
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".autocomplete-wrapper")) {
      el.customerDropdown.hidden = true;
      el.productDropdown.hidden = true;
    }
  });

  /* ================= INVOICE METADATA & PDF GENERATION ================= */
  el.invoiceNumber.addEventListener("input", (e) => {
    invoiceState.invoiceNumber = e.target.value;
    updateInvoiceTotalsAndPreview();
  });

  el.issuedDate.addEventListener("change", (e) => {
    invoiceState.issuedDate = e.target.value;
    updateInvoiceTotalsAndPreview();
  });

  el.dueDate.addEventListener("change", (e) => {
    invoiceState.dueDate = e.target.value;
    updateInvoiceTotalsAndPreview();
  });

  el.btnNewInvoice.addEventListener("click", () => {
    invoiceState.invoiceNumber = StorageService.getNextInvoiceNumber();
    invoiceState.issuedDate = new Date().toISOString().slice(0, 10);
    invoiceState.dueDate = "";
    invoiceState.customerName = "";
    invoiceState.customerPhone = "";
    invoiceState.items = [];
    selectedProductForAdd = null;
    el.productSearch.value = "";
    el.productQtyInput.value = "1";
    syncFormMetaInputs();
    renderInvoiceItemsTable();
    showToast("Started a fresh invoice.");
  });

  el.btnDownloadPdf.addEventListener("click", () => {
    if (!invoiceState.customerName.trim()) {
      showToast("Please select or enter a customer name before generating PDF.");
      el.customerSearch.focus();
      return;
    }
    if (invoiceState.items.length === 0) {
      showToast("Please add at least one product to the invoice.");
      el.productSearch.focus();
      return;
    }

    try {
      PdfGenerator.generate(invoiceState);
      StorageService.incrementInvoiceCounter(invoiceState.invoiceNumber);
      showToast(`Downloaded ${invoiceState.invoiceNumber}.pdf`);
    } catch (err) {
      showToast(err.message || "Error generating PDF.");
    }
  });

  /* ================= PRODUCT MANAGEMENT (CRUD) ================= */
  function renderSavedProductsTable() {
    const filter = el.manageProductFilter.value.trim().toLowerCase();
    const filtered = products.filter(
      (p) =>
        p.name.toLowerCase().includes(filter) ||
        `${p.sizeMl} ml`.includes(filter)
    );

    el.productCountBadge.textContent = `${products.length} Product${
      products.length === 1 ? "" : "s"
    }`;

    if (filtered.length === 0) {
      el.savedProductsBody.innerHTML = `
        <tr class="empty-row"><td colspan="4">No matching products found.</td></tr>
      `;
      return;
    }

    el.savedProductsBody.innerHTML = filtered
      .map(
        (p) => `
        <tr>
          <td><strong>${escapeText(p.name)}</strong></td>
          <td>${p.sizeMl} ML</td>
          <td>${formatPKR(p.price)}</td>
          <td>
            <button type="button" class="btn btn-small btn-secondary" data-edit-prod="${escapeText(p.id)}">Edit</button>
            <button type="button" class="btn btn-small btn-danger-text" data-del-prod="${escapeText(p.id)}">Delete</button>
          </td>
        </tr>
      `
      )
      .join("");
  }

  function resetProductForm() {
    el.editProductId.value = "";
    el.prodName.value = "";
    el.prodSize.value = "";
    el.prodPrice.value = "";
    el.btnSaveProduct.textContent = "Save Product";
    el.btnCancelProductEdit.hidden = true;
  }

  el.productForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = el.prodName.value.trim();
    const sizeMl = Math.floor(Number(el.prodSize.value));
    const price = Math.round(Number(el.prodPrice.value));

    if (!name || sizeMl < 1 || price < 0 || Number.isNaN(price)) {
      showToast("Enter a valid product name, ML size, and price.");
      return;
    }

    const editId = el.editProductId.value;
    if (editId) {
      const idx = products.findIndex((p) => p.id === editId);
      if (idx >= 0) {
        products[idx] = { ...products[idx], name, sizeMl, price };
        showToast("Product updated.");
      }
    } else {
      products.push({
        id: `prod-${Date.now()}`,
        name,
        sizeMl,
        price
      });
      showToast("New product saved.");
    }

    StorageService.saveProducts(products);
    resetProductForm();
    renderSavedProductsTable();
  });

  el.btnCancelProductEdit.addEventListener("click", resetProductForm);
  el.manageProductFilter.addEventListener("input", renderSavedProductsTable);

  el.savedProductsBody.addEventListener("click", (e) => {
    const editId = e.target.dataset.editProd;
    const delId = e.target.dataset.delProd;

    if (editId) {
      const prod = products.find((p) => p.id === editId);
      if (prod) {
        el.editProductId.value = prod.id;
        el.prodName.value = prod.name;
        el.prodSize.value = prod.sizeMl;
        el.prodPrice.value = prod.price;
        el.btnSaveProduct.textContent = "Update Product";
        el.btnCancelProductEdit.hidden = false;
        el.prodName.focus();
      }
    } else if (delId) {
      products = products.filter((p) => p.id !== delId);
      StorageService.saveProducts(products);
      renderSavedProductsTable();
      showToast("Product deleted.");
    }
  });

  /* ================= CUSTOMER MANAGEMENT (CRUD) ================= */
  function renderSavedCustomersTable() {
    el.customerCountBadge.textContent = `${customers.length} Customer${
      customers.length === 1 ? "" : "s"
    }`;

    if (customers.length === 0) {
      el.savedCustomersBody.innerHTML = `
        <tr class="empty-row"><td colspan="3">No customers saved yet.</td></tr>
      `;
      return;
    }

    el.savedCustomersBody.innerHTML = customers
      .map(
        (c) => `
        <tr>
          <td><strong>${escapeText(c.name)}</strong></td>
          <td>${escapeText(c.phone)}</td>
          <td>
            <button type="button" class="btn btn-small btn-secondary" data-edit-cust="${escapeText(c.id)}">Edit</button>
            <button type="button" class="btn btn-small btn-danger-text" data-del-cust="${escapeText(c.id)}">Delete</button>
          </td>
        </tr>
      `
      )
      .join("");
  }

  function resetCustomerForm() {
    el.editCustomerId.value = "";
    el.custName.value = "";
    el.custPhone.value = "";
    el.btnSaveCustomer.textContent = "Save Customer";
    el.btnCancelCustomerEdit.hidden = true;
  }

  el.customerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = el.custName.value.trim();
    const phone = el.custPhone.value.trim();

    if (!name || !phone) {
      showToast("Please enter both customer name and phone number.");
      return;
    }

    const editId = el.editCustomerId.value;
    if (editId) {
      const idx = customers.findIndex((c) => c.id === editId);
      if (idx >= 0) {
        customers[idx] = { ...customers[idx], name, phone };
        showToast("Customer updated.");
      }
    } else {
      customers.push({
        id: `cust-${Date.now()}`,
        name,
        phone
      });
      showToast("Customer saved.");
    }

    StorageService.saveCustomers(customers);
    resetCustomerForm();
    renderSavedCustomersTable();
  });

  el.btnCancelCustomerEdit.addEventListener("click", resetCustomerForm);

  el.savedCustomersBody.addEventListener("click", (e) => {
    const editId = e.target.dataset.editCust;
    const delId = e.target.dataset.delCust;

    if (editId) {
      const cust = customers.find((c) => c.id === editId);
      if (cust) {
        el.editCustomerId.value = cust.id;
        el.custName.value = cust.name;
        el.custPhone.value = cust.phone;
        el.btnSaveCustomer.textContent = "Update Customer";
        el.btnCancelCustomerEdit.hidden = false;
        el.custName.focus();
      }
    } else if (delId) {
      customers = customers.filter((c) => c.id !== delId);
      StorageService.saveCustomers(customers);
      renderSavedCustomersTable();
      showToast("Customer deleted.");
    }
  });

  /* ================= JSON EXPORT / IMPORT / RESET ================= */
  el.btnExportJson.addEventListener("click", () => {
    const data = StorageService.exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `danish-perfumes-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("JSON backup exported.");
  });

  el.inputImportJson.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        StorageService.importAllData(parsed);
        products = StorageService.getProducts();
        customers = StorageService.getCustomers();
        invoiceState.invoiceNumber = StorageService.getNextInvoiceNumber();
        syncFormMetaInputs();
        renderSavedProductsTable();
        renderSavedCustomersTable();
        showToast("JSON data imported successfully.");
      } catch (err) {
        showToast(err.message || "Failed to import JSON file.");
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  });

  el.btnResetDefaults.addEventListener("click", () => {
    if (!confirm("Reset products, customers, and invoice counter back to initial defaults?")) {
      return;
    }
    StorageService.resetToDefaults();
    products = StorageService.getProducts();
    customers = StorageService.getCustomers();
    invoiceState.invoiceNumber = StorageService.getNextInvoiceNumber();
    syncFormMetaInputs();
    renderSavedProductsTable();
    renderSavedCustomersTable();
    updateInvoiceTotalsAndPreview();
    showToast("Reset to initial defaults.");
  });

  // Initial Boot
  syncFormMetaInputs();
  renderSavedProductsTable();
  renderSavedCustomersTable();
  renderInvoiceItemsTable();
});
