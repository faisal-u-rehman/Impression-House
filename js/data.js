/**
 * Business constants and user-approved initial records.
 * No invented business, product, or customer records.
 */
const BUSINESS_INFO = Object.freeze({
  name: "DANISH PERFUMES",
  addressLine1: "Danish Perfumes Khamosh Colony Near Safina food Center Karachi",
  addressLine2: "PK"
});

const INITIAL_PRODUCTS = [
  { id: "prod-1", name: "Mega Male", sizeMl: 50, price: 1072 },
  { id: "prod-2", name: "Mister Ambassador", sizeMl: 50, price: 1072 },
  { id: "prod-3", name: "Mister Ambassador Tester", sizeMl: 2, price: 0 },
  { id: "prod-4", name: "Mister Ambassador Tester", sizeMl: 30, price: 630 },
  { id: "prod-5", name: "Imperial Valley", sizeMl: 50, price: 1072 },
  { id: "prod-6", name: "Imperial Valley Tester", sizeMl: 30, price: 630 },
  { id: "prod-7", name: "Miss Love", sizeMl: 50, price: 950 },
  { id: "prod-8", name: "Miss Love Tester", sizeMl: 2, price: 0 },
  { id: "prod-9", name: "Miss Love Tester", sizeMl: 30, price: 560 },
  { id: "prod-10", name: "Alpha Male", sizeMl: 50, price: 950 },
  { id: "prod-11", name: "Alpha Male Tester", sizeMl: 2, price: 0 },
  { id: "prod-12", name: "Alpha Male Tester", sizeMl: 30, price: 560 },
  { id: "prod-13", name: "The Minister", sizeMl: 50, price: 800 },
  { id: "prod-14", name: "The Minister Tester", sizeMl: 2, price: 0 },
  { id: "prod-15", name: "Mj Bleu", sizeMl: 50, price: 800 },
  { id: "prod-16", name: "Mj Bleu Tester", sizeMl: 30, price: 470 }
];

const INITIAL_CUSTOMERS = [
  {
    id: "cust-1",
    name: "Malik Junaid",
    phone: "+92 345 346 828 5"
  }
];

/**
 * Formats integer/numeric PKR amounts matching reference PDF (e.g., Rs1,072 / Rs0).
 */
function formatPKR(amount) {
  const num = Number(amount) || 0;
  return "Rs" + Math.round(num).toLocaleString("en-US");
}

/**
 * Formats YYYY-MM-DD into reference PDF format (e.g., 12 Oct 2026).
 */
function formatInvoiceDate(isoDateStr) {
  if (!isoDateStr) return "";
  const parts = isoDateStr.split("-");
  if (parts.length !== 3) return isoDateStr;
  const year = Number(parts[0]);
  const monthIndex = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (monthIndex < 0 || monthIndex > 11 || !day || !year) return isoDateStr;
  return `${day} ${months[monthIndex]} ${year}`;
}
