// Fees and commission: what FITS keeps, the special deals, the verification fee,
// exchange rates and payouts. November is the last full month; today is Fri 11 Dec 2026.

export type CategoryId = "fashion" | "crochet" | "bags" | "jewellery" | "home" | "beauty";

export type Category = {
  id: CategoryId;
  name: string;
  /** Short name for sentences: "Jewellery goes from 8% to 9%". */
  short: string;
  rate: number;
  creators: number;
  /** Sold in November. */
  sold: number;
  /** The creator who'd feel a change most, with their November sales. */
  top: { name: string; first: string; sold: number };
};

export const CATEGORIES: Category[] = [
  { id: "fashion", name: "Fashion and clothing", short: "Fashion", rate: 12, creators: 168, sold: 71_200_000, top: { name: "Yinka Adeyemi", first: "Yinka", sold: 3_400_000 } },
  { id: "crochet", name: "Crochet and textiles", short: "Crochet", rate: 10, creators: 52, sold: 16_600_000, top: { name: "Lola Stitches", first: "Lola", sold: 1_600_000 } },
  { id: "bags", name: "Bags and footwear", short: "Bags", rate: 10, creators: 61, sold: 31_400_000, top: { name: "Kurmi Leather Co.", first: "Kurmi", sold: 3_900_000 } },
  { id: "jewellery", name: "Jewellery and beadwork", short: "Jewellery", rate: 8, creators: 96, sold: 34_800_000, top: { name: "Fatima Bello", first: "Fatima", sold: 2_700_000 } },
  { id: "home", name: "Home and art", short: "Home and art", rate: 8, creators: 24, sold: 22_100_000, top: { name: "Kofi Ampah", first: "Kofi", sold: 2_100_000 } },
  { id: "beauty", name: "Beauty", short: "Beauty", rate: 8, creators: 11, sold: 8_500_000, top: { name: "Shea by Hauwa", first: "Hauwa", sold: 900_000 } },
];

export const category = (id: string) => CATEGORIES.find((one) => one.id === id);

/** This month so far, after refunds — what the header says. */
export const TAKE = { rate: 9.3, commission: 17_100_000, sold: 184_600_000, creators: 412 };

export const CEILING = 15;
export const NOTICE_DAYS = 30;
/** A creator rate this many points under the category needs finance. */
export const FINANCE_GAP = 2;
/** The worked example on the change form and the creator notice. */
export const PIECE = 40_000;

/** Finance sign-off. Ngozi isn't an ops login; the demo answers for her. */
export const FINANCE = { name: "Ngozi A.", first: "Ngozi", role: "Finance lead" };
export const FINANCE_REPLY_MS = 3000;
/** Why Ngozi sends a January jewellery rise back. */
export const JANUARY_NOTE = "January is our biggest month for wedding jewellery — raising it then will hurt the creators who need it most. Can we try 1 March instead?";
export const SUGGESTED_START = "2027-03-01";

/** The request already waiting when the demo starts: Chidinma asked 42 minutes ago. */
export const SEEDED_REQUEST = {
  id: "jewellery-jan",
  category: "jewellery" as CategoryId,
  to: 9,
  starts: "2027-01-11",
  reason: "Bringing jewellery closer to other categories as courier costs rose this year.",
  by: "Chidinma O.",
  person: "chidinma" as const,
  /** Minutes after midnight today. */
  minute: 10 * 60 + 48,
};

export type CreatorRate = {
  id: string;
  creator: string;
  /** Who gets told, by first name. */
  first: string;
  category: CategoryId;
  rate: number;
  until: string;
  label: string;
  ended?: boolean;
  sold: number;
};

export const CREATOR_RATES: CreatorRate[] = [
  { id: "adaeze", creator: "Adaeze Crochet", first: "Adaeze", category: "crochet", rate: 8, until: "2027-03-31", label: "Top seller deal", sold: 4_800_000 },
  // Ends 14 days from today, so the "rate ending" reminder is up.
  { id: "benin-bronze", creator: "Benin Bronze Studio", first: "Osas", category: "home", rate: 6, until: "2026-12-25", label: "Launch support", sold: 1_400_000 },
  { id: "ijebu-beads", creator: "Ijebu Beads", first: "Bisi", category: "jewellery", rate: 8, until: "2026-11-30", label: "Ended", ended: true, sold: 600_000 },
];
export const REMIND_DAYS = 14;

/** Creators who could be given a special rate. */
export const RATE_CANDIDATES = [
  { id: "kofi-ampah", creator: "Kofi Ampah Studio", first: "Kofi", category: "home" as CategoryId, sold: 2_100_000 },
  { id: "kurmi-leather", creator: "Kurmi Leather Co.", first: "Kurmi", category: "bags" as CategoryId, sold: 3_900_000 },
  { id: "fatima-bello", creator: "Fatima Bello Beads", first: "Fatima", category: "jewellery" as CategoryId, sold: 2_700_000 },
  { id: "yinka-adeyemi", creator: "Yinka Adeyemi", first: "Yinka", category: "fashion" as CategoryId, sold: 3_400_000 },
];

export const VERIFICATION = {
  fee: 5_000,
  abroad: 5,
  november: { paid: 112, paidAmount: 560_000, refunded: 21, refundedAmount: 105_000, waived: 18 },
};
export const VERIFICATION_RULES = [
  { key: "refundRejected", label: "Refund if rejected for not handmade or out of scope", sub: "Kept for fake documents or resold work", on: true },
  { key: "refundSilent", label: 'Refund if no reply to "more info" in 14 days', sub: "", on: true },
  { key: "waiveAgent", label: "Waive for creators a field agent onboards", sub: "Agent covers it from their budget", on: true },
  { key: "waivePromo", label: "Waive during a sign-up promotion", sub: "None running", on: false },
] as const;
export type VerificationRule = (typeof VERIFICATION_RULES)[number]["key"];

/** Creators who've applied and not paid yet. */
export const WAIVE_CANDIDATES = [
  { id: "halima-bida", name: "Halima Bida", shop: "Nupe Glass" },
  { id: "musa-danjuma", name: "Musa Danjuma", shop: "Kano Dye Pits" },
  { id: "ronke-ogun", name: "Ronke Ogun", shop: "Ronke Weaves" },
];
export const WAIVED = [{ id: "esther-bassey", creator: "Esther Bassey (agent)", reason: "Field agent onboarding · 3 creators", by: "Chidinma O.", when: "2 Dec" }];

export type Currency = { code: "GBP" | "USD" | "CAD"; sign: string; name: string; market: number; stripe: number };
export const CURRENCIES: Currency[] = [
  { code: "GBP", sign: "£", name: "British pound", market: 2_049, stripe: 2_172 },
  { code: "USD", sign: "$", name: "US dollar", market: 1_612, stripe: 1_701 },
  { code: "CAD", sign: "C$", name: "Canadian dollar", market: 1_152, stripe: 1_214 },
];
export const MARGIN = 2;
/** What one point of margin earns in a month like November (₦42m sold abroad). */
export const MARGIN_POINT = 420_000;
export const MARGIN_MAX = 3;
export const STALE_HOURS = 26;
export const MANUAL_LIMIT = 3;
/** The example on the "too far off" warning. */
export const DRESS = 34;

export const PAYOUTS = {
  within: 24,
  smallest: 1_000,
  november: { paid: 167_500_000, fees: 412_000, onTime: 99.4 },
};
export const PAYOUT_RULES = [
  { key: "payFees", label: "FITS pays bank and mobile money transfer fees", short: "FITS pays transfer fees", sub: "Creators always get the full amount", on: true },
  { key: "weekends", label: "Pay on weekends and public holidays", short: "Pay on weekends and holidays", sub: "Mobile money only — banks wait till Monday", on: true },
  { key: "pauseOnChange", label: "Pause payouts 24 hours after an account change", short: "Pause payouts 24h after an account change", sub: "Name checked first", on: true },
] as const;
export type PayoutRule = (typeof PAYOUT_RULES)[number]["key"];

export type HistoryEntry = {
  id: string;
  date: string;
  who: string;
  change: string;
  approved: string;
  title: string;
  line: string;
  rows: { label: string; value: string; flag?: boolean }[];
  people: { label: string; value: string }[];
  reason?: string;
  notice?: string;
  audit?: string;
};

export const HISTORY: HistoryEntry[] = [
  {
    id: "margin-nov",
    date: "1 Nov 2026",
    who: "Tunde B.",
    change: "Exchange margin 3% → 2%",
    approved: "Ngozi A.",
    title: "Exchange margin 3% → 2%",
    line: "Asked 24 Oct · started 1 Nov 2026",
    rows: [
      { label: "Setting", value: "Exchange margin" },
      { label: "Before", value: "3%" },
      { label: "After", value: "2%", flag: true },
      { label: "Took effect", value: "Sun 1 Nov 2026, 00:00" },
      { label: "A month like November", value: "−₦420,000 to FITS" },
    ],
    people: [
      { label: "Asked", value: "Tunde B. · 24 Oct 15:40" },
      { label: "Approved", value: "Ngozi A. · 27 Oct 10:12" },
    ],
    reason: "Buyers in the UK said our pound prices looked high next to Etsy. Two points is closer to what Stripe charges.",
    audit: "margin",
  },
  {
    id: "adaeze-oct",
    date: "14 Oct 2026",
    who: "Ngozi A.",
    change: "Adaeze Crochet 8% until 31 Mar",
    approved: "Tunde B.",
    title: "Adaeze Crochet 10% → 8%",
    line: "Asked 14 Oct · until 31 Mar 2027",
    rows: [
      { label: "Creator", value: "Adaeze Crochet" },
      { label: "Category rate", value: "10%" },
      { label: "Their rate", value: "8%", flag: true },
      { label: "From", value: "Wed 14 Oct 2026" },
      { label: "Until", value: "Wed 31 Mar 2027" },
    ],
    people: [
      { label: "Asked", value: "Ngozi A. · 14 Oct 09:30" },
      { label: "Approved", value: "Tunde B. · 14 Oct 11:02" },
    ],
    reason: "Top seller deal: Adaeze moved the whole crochet range to FITS and is our best-selling creator abroad.",
    audit: "Adaeze",
  },
  {
    id: "launch",
    date: "4 Aug 2026",
    who: "—",
    change: "Launch rates set",
    approved: "Board",
    title: "Launch rates set",
    line: "FITS opened on 4 Aug 2026",
    rows: [
      { label: "Fashion and clothing", value: "12%" },
      { label: "Crochet, bags", value: "10%" },
      { label: "Jewellery, home and art, beauty", value: "8%" },
      { label: "Verification fee", value: "₦5,000 · £5" },
      { label: "Exchange margin", value: "3%" },
    ],
    people: [{ label: "Approved", value: "Board · 21 Jul 2026" }],
    reason: "Set below Etsy and Jumia so creators had a reason to move. Reviewed after six months.",
  },
];

// ——— helpers ———

const DAY = 86_400_000;

/** Midnight today, local time. */
export function today(now = Date.now()) {
  const date = new Date(now);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
export function iso(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function parse(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}
export function addDays(value: string | Date, days: number) {
  const date = typeof value === "string" ? parse(value) : new Date(value);
  date.setDate(date.getDate() + days);
  return iso(date);
}
/** Whole days from today to a date. */
export function daysAway(value: string, now = Date.now()) {
  return Math.round((parse(value).getTime() - today(now).getTime()) / DAY);
}
/** "Mon 11 Jan 2027" */
export function longDay(value: string) {
  return parse(value).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).replace(",", "");
}
/** "11 Jan" */
export function shortDay(value: string) {
  return parse(value).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
/** "11 January" */
export function fullDay(value: string) {
  return parse(value).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}
/** "31 Mar 2027" */
export function dayYear(value: string) {
  return parse(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** ₦8.54m, ₦0.68m */
export function m2(amount: number) {
  return `₦${(amount / 1_000_000).toFixed(2)}m`;
}
/** ₦71.2m */
export function m1(amount: number) {
  return `₦${(amount / 1_000_000).toFixed(1)}m`;
}
export function ngn(amount: number) {
  return `₦${Math.round(amount).toLocaleString("en-NG")}`;
}
/** +₦348,000 / −₦3,600 */
export function signedNgn(amount: number) {
  return `${amount < 0 ? "−" : "+"}${ngn(Math.abs(amount))}`;
}
/** Rounded so a monthly figure doesn't look more exact than it is. */
export function round(amount: number, to = 100) {
  return Math.round(amount / to) * to;
}

/** What a rate change does in a month like November. */
export function impact(cat: Category, to: number) {
  const points = to - cat.rate;
  const extra = round((cat.sold * points) / 100, 1000);
  const average = round(cat.sold / cat.creators / 100, 100) * points;
  const most = round((cat.top.sold * points) / 100, 1000);
  return { points, extra, average, most, keepNow: PIECE * (1 - cat.rate / 100), keepThen: PIECE * (1 - to / 100) };
}

export function pct(value: number) {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}
