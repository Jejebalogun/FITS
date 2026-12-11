// Logistics: couriers, routes and delivery times, rates, pickup, customs, failed bookings, returns and courier invoices.

export type CourierId = "dhl" | "gig" | "sendbox" | "shippo" | "kwik";

export type Courier = {
  id: CourierId;
  name: string;
  short: string;
  tone: string;
  line: string;
  status: "connected" | "not-live";
  ping?: number;
  share?: number;
  onTime?: number;
  avgCost?: number;
  contract?: string;
  account?: string;
  since?: string;
  keyChanged?: string;
  keyTail?: string;
  pickupAccount?: string;
  routes: { name: string; days: string; onTime: number }[];
  month?: { parcels: number; lost: number; billed: number; booked: number };
  warning?: string;
  /** International couriers have no backup on some routes. */
  onlyOn?: string[];
  parcelsWith?: number;
  pickupsToday?: number;
};

export const COURIERS: Courier[] = [
  {
    id: "dhl",
    name: "DHL Express",
    short: "DHL",
    tone: "bg-[#D40511] text-white",
    line: "International · UK, US, Canada",
    status: "connected",
    ping: 240,
    share: 38,
    onTime: 93.4,
    avgCost: 21_800,
    contract: "31 Mar 2027",
    account: "FITS-NG-0042",
    since: "4 Aug 2026",
    keyChanged: "14 Oct",
    keyTail: "c91e",
    pickupAccount: "Lagos · Ikeja",
    routes: [
      { name: "Lagos → United Kingdom", days: "6–9 days", onTime: 94.2 },
      { name: "Lagos → United States", days: "7–10 days", onTime: 92.8 },
      { name: "Lagos → Canada", days: "8–12 days", onTime: 91.6 },
      { name: "Kano → United Kingdom", days: "8–11 days", onTime: 89.4 },
    ],
    month: { parcels: 812, lost: 2, billed: 17_940_000, booked: 99.1 },
    warning: "Kano → UK has been under 90% for 3 weeks — parcels sit a day at Kano before going to Lagos.",
    onlyOn: ["UK", "US", "Canada"],
    parcelsWith: 186,
    pickupsToday: 14,
  },
  {
    id: "gig",
    name: "GIG Logistics",
    short: "GIG",
    tone: "bg-forest-deep text-cream",
    line: "Nigeria · all 36 states",
    status: "connected",
    ping: 310,
    share: 44,
    onTime: 95.8,
    avgCost: 3_900,
    contract: "30 Jun 2027",
    account: "GIG-FITS-1180",
    since: "4 Aug 2026",
    keyChanged: "2 Sep",
    keyTail: "a04b",
    pickupAccount: "Lagos · Ikeja",
    routes: [
      { name: "Lagos → Lagos", days: "1–2 days", onTime: 97.9 },
      { name: "Lagos → Abuja", days: "2–4 days", onTime: 95.1 },
      { name: "Kano → Lagos", days: "3–5 days", onTime: 93.8 },
      { name: "Enugu → Lagos", days: "3–5 days", onTime: 94.4 },
    ],
    month: { parcels: 1_104, lost: 1, billed: 4_310_000, booked: 97.6 },
    parcelsWith: 402,
    pickupsToday: 38,
  },
  {
    id: "sendbox",
    name: "Sendbox",
    short: "SEN",
    tone: "bg-[#2453A6] text-white",
    line: "Nigeria and Ghana · backup",
    status: "connected",
    ping: 520,
    share: 18,
    onTime: 94.1,
    avgCost: 4_200,
    contract: "31 Dec 2026",
    account: "SBX-FITS-207",
    since: "4 Aug 2026",
    keyChanged: "4 Aug",
    keyTail: "77d2",
    pickupAccount: "Lagos · Yaba",
    routes: [
      { name: "Lagos → Accra", days: "4–6 days", onTime: 95.2 },
      { name: "Nigeria → Nigeria (backup)", days: "2–5 days", onTime: 93.6 },
      { name: "Nigeria → Canada (backup)", days: "9–13 days", onTime: 90.4 },
    ],
    month: { parcels: 421, lost: 0, billed: 1_770_000, booked: 98.8 },
    parcelsWith: 133,
    pickupsToday: 11,
  },
  {
    id: "shippo",
    name: "Shippo",
    short: "SHI",
    tone: "bg-[#A88360] text-white",
    line: "US domestic returns · phase 2",
    status: "not-live",
    routes: [{ name: "US buyer → US returns address", days: "2–5 days", onTime: 0 }],
  },
];

export const KWIK: Courier = {
  id: "kwik",
  name: "Kwik Delivery",
  short: "KWK",
  tone: "bg-[#F2B705] text-forest-deep",
  line: "Lagos same-day · backup to GIG",
  status: "connected",
  ping: 220,
  share: 0,
  routes: [],
};

/** The GIG outage is the one the delivery queue shows; this is how logistics sees it. */
export const GIG_OUTAGE = { bookingsSwitched: 214, waiting: 22, creators: 31, sendboxShare: 51 };

export const BACKUP_RULE = "If a courier stops answering for 5 minutes, new bookings switch to its backup automatically and ops is alerted.";
export const SUMMARY = { inTransit: 2_140, firstTime: 96.1 };

// Routes -----------------------------------------------------------------------

export type Route = {
  id: string;
  to: string;
  main: string | null;
  backup: string | null;
  from: number;
  until: number;
  actual: number | null;
  on: boolean;
  /** Share of last-30-day parcels by days taken. */
  spread?: Record<number, number>;
  makingTime: boolean;
  dutyPrepaid: boolean;
  placedSince?: number;
  /** For a country not offered yet. */
  tried?: number;
  checks?: { key: string; label: string; line: string; done: boolean }[];
  currency?: string;
};

export const ROUTES: Route[] = [
  { id: "ng-ng", to: "Nigeria", main: "GIG Logistics", backup: "Sendbox", from: 2, until: 5, actual: 3.1, on: true, makingTime: true, dutyPrepaid: false, spread: { 1: 6, 2: 24, 3: 38, 4: 20, 5: 8, 6: 4 } },
  { id: "ng-uk", to: "United Kingdom", main: "DHL Express", backup: null, from: 6, until: 9, actual: 7.2, on: true, makingTime: true, dutyPrepaid: true, spread: { 5: 3, 6: 14, 7: 38, 8: 29, 9: 11, 10: 5 } },
  { id: "ng-us", to: "United States", main: "DHL Express", backup: null, from: 7, until: 10, actual: 8.4, on: true, makingTime: true, dutyPrepaid: true, spread: { 6: 4, 7: 16, 8: 34, 9: 28, 10: 12, 11: 6 } },
  { id: "ng-ca", to: "Canada", main: "DHL Express", backup: null, from: 8, until: 12, actual: 10.9, on: true, makingTime: true, dutyPrepaid: true, placedSince: 64, spread: { 8: 4, 9: 10, 10: 22, 11: 24, 12: 22, 13: 18 } },
  { id: "ng-gh", to: "Ghana", main: "Sendbox", backup: "GIG Logistics", from: 4, until: 6, actual: 4.8, on: true, makingTime: true, dutyPrepaid: false, spread: { 3: 8, 4: 36, 5: 34, 6: 16, 7: 6 } },
  {
    id: "ireland",
    to: "Ireland",
    main: null,
    backup: null,
    from: 7,
    until: 10,
    actual: null,
    on: false,
    makingTime: true,
    dutyPrepaid: true,
    tried: 214,
    currency: "euro",
    checks: [
      { key: "courier", label: "A courier that delivers there", line: "DHL Express — already contracted", done: true },
      { key: "days", label: "Delivery days and price checked", line: "Test parcel sent 20 Nov · arrived in 8 days", done: true },
      { key: "duty", label: "Import duty rules", line: "EU rules · duty prepaid at checkout", done: true },
      { key: "currency", label: "Prices shown in euro", line: "Exchange rate source not set", done: false },
    ],
  },
  {
    id: "cape-verde",
    to: "Cape Verde",
    main: null,
    backup: null,
    from: 10,
    until: 16,
    actual: null,
    on: false,
    makingTime: true,
    dutyPrepaid: false,
    tried: 9,
    currency: "escudo",
    checks: [
      { key: "courier", label: "A courier that delivers there", line: "DHL doesn't deliver outside Praia yet", done: false },
      { key: "days", label: "Delivery days and price checked", line: "Needs a courier first", done: false },
      { key: "duty", label: "Import duty rules", line: "Not looked at yet", done: false },
      { key: "currency", label: "Prices shown in escudo", line: "Exchange rate source not set", done: false },
    ],
  },
];

export const COURIER_NAMES = ["GIG Logistics", "DHL Express", "Sendbox", "Sendbox International", "Kwik Delivery"];

/** Share of last-30-day parcels that arrived inside a window. */
export function inside(route: Route, from: number, until: number) {
  if (!route.spread) return null;
  return Object.entries(route.spread).reduce((sum, [days, share]) => sum + (Number(days) >= from && Number(days) <= until ? share : 0), 0);
}

// Rates ------------------------------------------------------------------------

export type Size = "envelope" | "small" | "large";
export const SIZES: { key: Size; label: string; short: string }[] = [
  { key: "envelope", label: "Envelope · up to 0.5 kg", short: "Envelope" },
  { key: "small", label: "Small box · up to 2 kg", short: "Small box" },
  { key: "large", label: "Large box · up to 5 kg", short: "Large box" },
];

export type RateTable = { id: string; label: string; title: string; courier: string; currency: "£" | "$" | "C$" | "₦" | "GH₵"; naira: number; rows: Record<Size, { buyer: number; cost: number; parcels: number }> };

/** Buyer prices in their currency; cost to FITS in naira. */
export const RATES: RateTable[] = [
  { id: "ng-uk", label: "Nigeria → UK", title: "Nigeria → United Kingdom", courier: "DHL", currency: "£", naira: 2_043, rows: { envelope: { buyer: 9, cost: 17_400, parcels: 312 }, small: { buyer: 14, cost: 26_600, parcels: 421 }, large: { buyer: 22, cost: 47_000, parcels: 79 } } },
  { id: "ng-ng", label: "Nigeria → Nigeria", title: "Nigeria → Nigeria", courier: "GIG", currency: "₦", naira: 1, rows: { envelope: { buyer: 2_500, cost: 2_300, parcels: 610 }, small: { buyer: 4_000, cost: 3_900, parcels: 402 }, large: { buyer: 6_500, cost: 6_800, parcels: 92 } } },
  { id: "ng-us", label: "Nigeria → US", title: "Nigeria → United States", courier: "DHL", currency: "$", naira: 1_610, rows: { envelope: { buyer: 12, cost: 18_500, parcels: 141 }, small: { buyer: 19, cost: 29_800, parcels: 166 }, large: { buyer: 32, cost: 52_400, parcels: 38 } } },
  { id: "ng-ca", label: "Nigeria → Canada", title: "Nigeria → Canada", courier: "DHL", currency: "C$", naira: 1_170, rows: { envelope: { buyer: 17, cost: 19_400, parcels: 48 }, small: { buyer: 27, cost: 31_200, parcels: 61 }, large: { buyer: 46, cost: 55_000, parcels: 12 } } },
  { id: "ng-gh", label: "Nigeria → Ghana", title: "Nigeria → Ghana", courier: "Sendbox", currency: "GH₵", naira: 105, rows: { envelope: { buyer: 60, cost: 6_000, parcels: 52 }, small: { buyer: 95, cost: 9_800, parcels: 33 }, large: { buyer: 150, cost: 16_400, parcels: 7 } } },
];

export const RATE_CHANGE = {
  id: "dhl-2027",
  courier: "DHL",
  percent: 8,
  from: "1 Jan 2027",
  routes: "ng-uk",
};

export function money(currency: string, value: number) {
  if (currency === "₦") return `₦${Math.round(value).toLocaleString("en-NG")}`;
  return `${value < 0 ? "−" : ""}${currency}${Math.abs(value).toFixed(2)}`;
}
export function signed(currency: string, value: number) {
  const rounded = currency === "₦" ? Math.round(value) : Math.round(value * 100) / 100;
  if (rounded === 0) return currency === "₦" ? "₦0" : `${currency}0.00`;
  return `${rounded > 0 ? "+" : "−"}${currency === "₦" ? `₦${Math.abs(rounded).toLocaleString("en-NG")}` : `${currency}${Math.abs(rounded).toFixed(2)}`}`;
}

// Pickup and drop-off ----------------------------------------------------------

export type PickupState = { state: string; pickup: string[]; dropoff: string; creators: number; far?: number };
export const PICKUP: PickupState[] = [
  { state: "Lagos", pickup: ["GIG", "Sendbox", "DHL"], dropoff: "14 points", creators: 182 },
  { state: "Kano", pickup: ["GIG", "DHL"], dropoff: "4 points", creators: 64 },
  { state: "Enugu", pickup: ["GIG"], dropoff: "3 points", creators: 38 },
  { state: "Ilorin, Kwara", pickup: [], dropoff: "2 points", creators: 21, far: 7 },
  { state: "Bida, Niger", pickup: [], dropoff: "GIG Minna · 88 km", creators: 4, far: 4 },
];
export const FAR_KM = 40;

// Customs ----------------------------------------------------------------------

export const CUSTOMS_COUNTRIES = [
  { country: "United Kingdom", duty: "VAT 20% + duty", prepaid: "Yes · always", note: "Under £135: VAT only" },
  { country: "United States", duty: "Duty by category", prepaid: "Yes · always", note: "Most handmade textiles 0–8%" },
  { country: "Canada", duty: "GST + duty", prepaid: "Yes · always", note: "Under C$150: GST only" },
  { country: "Ghana", duty: "ECOWAS · none", prepaid: "Not needed", note: "Paperwork only" },
];

export const HS: Record<string, { description: string; duty: { uk: number; us: number; ca: number } }> = {
  "6204.44": { description: "Women's dresses, artificial fibres", duty: { uk: 12, us: 16, ca: 18 } },
  "6204.42": { description: "Women's dresses, cotton", duty: { uk: 12, us: 8.4, ca: 18 } },
  "7117.90": { description: "Imitation jewellery, other materials", duty: { uk: 4, us: 6.5, ca: 8.5 } },
  "4202.21": { description: "Handbags, leather outer", duty: { uk: 3, us: 9, ca: 10 } },
  "6403.99": { description: "Footwear, leather uppers", duty: { uk: 8, us: 10, ca: 18 } },
  "6301.30": { description: "Blankets, cotton", duty: { uk: 12, us: 8.5, ca: 14 } },
  "6301.40": { description: "Blankets, synthetic fibres", duty: { uk: 12, us: 8.5, ca: 16 } },
  "6301.90": { description: "Other blankets and travelling rugs", duty: { uk: 12, us: 7, ca: 14 } },
};

export const CUSTOMS_CODES: { id: string; label: string; code: string; category: string; material: string; maker?: string; wrongFor?: Record<string, string> }[] = [
  { id: "aso-oke", label: "Aso-oke and woven cloth", code: "6204.44", category: "Fashion", material: "artificial fibres" },
  { id: "beadwork", label: "Beadwork jewellery", code: "7117.90", category: "Jewellery and beadwork", material: "glass and brass" },
  { id: "leather-bags", label: "Leather bags", code: "4202.21", category: "Bags and footwear", material: "leather" },
  { id: "leather-sandals", label: "Leather sandals", code: "6403.99", category: "Bags and footwear", material: "leather" },
  { id: "crochet-throws", label: "Crochet throws", code: "6301.30", category: "Crochet and textiles", material: "cotton", maker: "Adaeze", wrongFor: { "6301.40": "is for synthetic blankets", "6301.90": "is for blankets that aren't cotton or synthetic" } },
];

// Failed bookings --------------------------------------------------------------

export type Failed = { id: string; creator: string; city: string; courier: "DHL" | "GIG" | "Sendbox"; why: string; at: string; buyer: string; fix: "address" | "pickup-day" | "weight" | "retry"; said?: string; address?: { line1: string; line2: string; postcode: string; weight: string } };
export const FAILED: Failed[] = [
  {
    id: "FT-20458",
    creator: "Yinka Adeyemi",
    city: "Ilorin",
    courier: "DHL",
    why: "Address line too long for DHL's form",
    at: "10:14",
    buyer: "Tolu O., Manchester",
    fix: "address",
    said: "address line 1 is longer than 45 characters.",
    address: { line1: "Flat 4, Wellington Court, 22 Wellington Road North", line2: "Stockport", postcode: "SK4 1AA", weight: "0.6" },
  },
  { id: "FT-20461", creator: "Aba Footwear", city: "Aba", courier: "GIG", why: "No pickup in Aba on Sundays", at: "10:31", buyer: "Chiamaka E., Abuja", fix: "pickup-day", said: "no pickup service on Sunday 13 Dec in Aba." },
  { id: "FT-20464", creator: "Ijebu Beads", city: "Ijebu-Ode", courier: "Sendbox", why: "Weight 0 kg — creator didn't enter it", at: "11:02", buyer: "Esi M., Accra", fix: "weight", said: "weight must be more than 0 kg." },
  { id: "FT-20467", creator: "Kurmi Leather", city: "Kano", courier: "DHL", why: "DHL timed out", at: "11:18", buyer: "Grace T., Toronto", fix: "retry" },
];
export const BOOKED_TODAY = 312;
export const LAST_FAILURE = "yesterday at 16:40 and was fixed in 6 minutes";
export const WEEK_FAILED = [
  { id: "FT-20433", creator: "Adaeze Crochet", why: "Postcode not recognised by DHL", fixed: "Wed · 4 min" },
  { id: "FT-20439", creator: "Benin Bronze Studio", why: "GIG timed out", fixed: "Wed · retried" },
  { id: "FT-20448", creator: "Fatima Bello Beads", why: "Weight 0 kg", fixed: "Thu · 6 min" },
];

// Returns ----------------------------------------------------------------------

export type ReturnRule = { key: string; reason: string; payer: string; courier: string };
export const RETURN_PAYERS = ["The creator", "FITS · claimed from courier", "The buyer", "FITS", "Not returnable"];
export const RETURN_RULES: ReturnRule[] = [
  { key: "faulty", reason: "Faulty or not as described", payer: "The creator", courier: "Same as outbound" },
  { key: "lost", reason: "Lost or damaged by the courier", payer: "FITS · claimed from courier", courier: "Same as outbound" },
  { key: "mind", reason: "Buyer changed their mind (ready-made only)", payer: "The buyer", courier: "Buyer chooses" },
  { key: "custom", reason: "Custom-made, buyer changed their mind", payer: "Not returnable", courier: "—" },
];
export const RETURNS_NOVEMBER = { count: 31, share: "0.24%", postage: 86_400, recovered: 61_000 };
export const REFUND_UNDER = 10_000;

// Courier invoices -------------------------------------------------------------

export type InvoiceLine = { waybill: string; booked: string; billed: string; diff: number; issue: "reweighed" | "twice" | "matches"; proof?: string; order?: string; result?: "credited" | "refused" };
export type Invoice = { id: string; courier: string; month: string; parcels: number; billed: number; expected: number; status: "check" | "paid" | "matches" | "disputed" | "resolved"; credited?: number; lines: InvoiceLine[]; refused?: { waybill: string; line: string; detail: string } };

export const INVOICES: Invoice[] = [
  {
    id: "dhl-november",
    courier: "DHL Express",
    month: "November",
    parcels: 812,
    billed: 17_940_000,
    expected: 17_710_000,
    status: "check",
    lines: [
      { waybill: "48 2210 7731", booked: "0.3 kg · ₦17,400", billed: "2 kg · ₦26,600", diff: 9_200, issue: "reweighed", proof: "Parcel photo · scale", result: "credited" },
      { waybill: "48 2210 7802", booked: "0.5 kg · ₦17,400", billed: "5 kg · ₦47,000", diff: 29_600, issue: "reweighed", proof: "Parcel photo · scale", result: "credited" },
      { waybill: "48 2210 7655", booked: "2 kg · ₦26,600", billed: "₦26,600 × 2", diff: 26_600, issue: "twice", proof: "Both invoice lines", result: "credited" },
      { waybill: "48 2210 7690", booked: "0.5 kg · ₦17,400", billed: "3.1 kg · ₦69,800", diff: 52_400, issue: "reweighed", proof: "Parcel photo", result: "refused" },
      { waybill: "48 2210 7718", booked: "2 kg · ₦29,800", billed: "5 kg · ₦91,600", diff: 61_800, issue: "reweighed", proof: "Parcel photo · scale", result: "credited" },
      { waybill: "48 2210 7744", booked: "2 kg · ₦31,200", billed: "4 kg · ₦81,600", diff: 50_400, issue: "reweighed", proof: "Parcel photo · scale", result: "credited" },
      { waybill: "48 2210 7911", booked: "2 kg · ₦26,600", billed: "2 kg · ₦26,600", diff: 0, issue: "matches" },
      { waybill: "48 2210 7914", booked: "0.5 kg · ₦17,400", billed: "0.5 kg · ₦17,400", diff: 0, issue: "matches" },
    ],
    refused: { waybill: "48 2210 7690", line: "DHL's scale photo shows 3.1 kg", detail: "Kurmi Leather booked 0.5 kg for a 3.1 kg tote. FITS absorbs it this time; Kurmi is reminded to weigh parcels." },
  },
  { id: "gig-november", courier: "GIG Logistics", month: "November", parcels: 1_104, billed: 4_310_000, expected: 4_310_000, status: "paid", lines: [] },
  {
    id: "sendbox-november",
    courier: "Sendbox",
    month: "November",
    parcels: 421,
    billed: 1_770_000,
    expected: 1_750_000,
    status: "check",
    lines: [
      { waybill: "SBX-88 1043", booked: "0.5 kg · ₦6,000", billed: "2 kg · ₦9,800", diff: 3_800, issue: "reweighed", proof: "Parcel photo" },
      { waybill: "SBX-88 1107", booked: "2 kg · ₦9,800", billed: "5 kg · ₦16,400", diff: 6_600, issue: "reweighed", proof: "Parcel photo · scale" },
      { waybill: "SBX-88 1150", booked: "2 kg · ₦9,600", billed: "₦9,600 × 2", diff: 9_600, issue: "twice", proof: "Both invoice lines" },
      { waybill: "SBX-88 1162", booked: "0.5 kg · ₦6,000", billed: "0.5 kg · ₦6,000", diff: 0, issue: "matches" },
    ],
  },
  { id: "dhl-october", courier: "DHL Express", month: "October", parcels: 744, billed: 15_800_000, expected: 15_800_000, status: "paid", lines: [] },
  { id: "gig-october", courier: "GIG Logistics", month: "October", parcels: 986, billed: 3_840_000, expected: 3_820_000, status: "paid", credited: 20_000, lines: [] },
];
export const AUTO_APPROVE = "Invoices within 0.5% of what was booked are approved automatically. Anything above waits for finance.";
export const DHL_REPLY_DAYS = 10;

export const short = (amount: number) => (amount >= 1_000_000 ? `₦${(amount / 1_000_000).toFixed(2)}m` : `₦${amount.toLocaleString("en-NG")}`);

/** What FITS pays the courier, in the buyer's currency (to the nearest 5p for foreign currencies). */
export function inCurrency(table: RateTable, cost: number) {
  return table.currency === "₦" ? cost : Math.round((cost / table.naira) * 20) / 20;
}

/** DHL's increase on one table: new cost, the price that keeps today's margin, and the loss if FITS absorbs it. */
export function rise(table: RateTable, percent = RATE_CHANGE.percent) {
  const rows = SIZES.map((size) => {
    const row = table.rows[size.key];
    const now = inCurrency(table, row.cost);
    const next = inCurrency(table, row.cost * (1 + percent / 100));
    const pass = Math.max(Math.ceil(Math.round((row.buyer + next - now) * 100) / 10) / 10, next);
    return { size, buyer: row.buyer, now, next, pass, absorb: row.buyer - next, parcels: row.parcels, extra: row.cost * (percent / 100) * row.parcels };
  });
  return { rows, monthly: rows.reduce((sum, row) => sum + row.extra, 0) };
}

export const millions = (amount: number) => `₦${(amount / 1_000_000).toFixed(1)}m`;
