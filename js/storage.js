/**
 * LocalStorage persistence + JSON export/import (no database).
 */
const StorageService = (() => {
  const KEYS = {
    PRODUCTS: "dp_inv_products_v1",
    CUSTOMERS: "dp_inv_customers_v1",
    COUNTER: "dp_inv_counter_v1"
  };

  function getProducts() {
    const raw = localStorage.getItem(KEYS.PRODUCTS);
    if (!raw) {
      const seeded = structuredClone(INITIAL_PRODUCTS);
      saveProducts(seeded);
      return seeded;
    }
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return structuredClone(INITIAL_PRODUCTS);
    }
  }

  function saveProducts(products) {
    localStorage.setItem(KEYS.PRODUCTS, JSON.stringify(products));
  }

  function getCustomers() {
    const raw = localStorage.getItem(KEYS.CUSTOMERS);
    if (!raw) {
      const seeded = structuredClone(INITIAL_CUSTOMERS);
      saveCustomers(seeded);
      return seeded;
    }
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return structuredClone(INITIAL_CUSTOMERS);
    }
  }

  function saveCustomers(customers) {
    localStorage.setItem(KEYS.CUSTOMERS, JSON.stringify(customers));
  }

  function getNextInvoiceNumber() {
    const counter = Number(localStorage.getItem(KEYS.COUNTER)) || 1;
    return `invoice-${counter}`;
  }

  function incrementInvoiceCounter(currentInvoiceNumber) {
    const match = String(currentInvoiceNumber || "").match(/(\d+)$/);
    const currentCounter = Number(localStorage.getItem(KEYS.COUNTER)) || 1;
    if (match) {
      const usedNum = Number(match[1]);
      localStorage.setItem(KEYS.COUNTER, String(Math.max(currentCounter, usedNum + 1)));
    } else {
      localStorage.setItem(KEYS.COUNTER, String(currentCounter + 1));
    }
  }

  function exportAllData() {
    return {
      business: BUSINESS_INFO.name,
      exportedAt: new Date().toISOString(),
      nextInvoiceCounter: Number(localStorage.getItem(KEYS.COUNTER)) || 1,
      products: getProducts(),
      customers: getCustomers()
    };
  }

  function importAllData(payload) {
    if (!payload || typeof payload !== "object") {
      throw new Error("Invalid JSON structure.");
    }
    if (!Array.isArray(payload.products) || !Array.isArray(payload.customers)) {
      throw new Error("JSON must contain 'products' and 'customers' arrays.");
    }

    const sanitizedProducts = payload.products.map((p, idx) => ({
      id: String(p.id || `prod-imp-${Date.now()}-${idx}`),
      name: String(p.name || "").trim(),
      sizeMl: Number(p.sizeMl) || 0,
      price: Number(p.price) || 0
    })).filter(p => p.name.length > 0 && p.sizeMl > 0 && p.price >= 0);

    const sanitizedCustomers = payload.customers.map((c, idx) => ({
      id: String(c.id || `cust-imp-${Date.now()}-${idx}`),
      name: String(c.name || "").trim(),
      phone: String(c.phone || "").trim()
    })).filter(c => c.name.length > 0);

    saveProducts(sanitizedProducts);
    saveCustomers(sanitizedCustomers);

    if (Number(payload.nextInvoiceCounter) >= 1) {
      localStorage.setItem(KEYS.COUNTER, String(Math.floor(Number(payload.nextInvoiceCounter))));
    }
  }

  function resetToDefaults() {
    saveProducts(structuredClone(INITIAL_PRODUCTS));
    saveCustomers(structuredClone(INITIAL_CUSTOMERS));
    localStorage.setItem(KEYS.COUNTER, "1");
  }

  return {
    getProducts,
    saveProducts,
    getCustomers,
    saveCustomers,
    getNextInvoiceNumber,
    incrementInvoiceCounter,
    exportAllData,
    importAllData,
    resetToDefaults
  };
})();
