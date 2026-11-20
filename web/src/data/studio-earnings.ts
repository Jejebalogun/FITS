// The creator's money record: payouts, refunds and adjustments, and the
// monthly figures behind statements. Money still held is worked out from the
// live orders, so Orders and Earnings always agree.

export type EntryKind = "payout" | "refund" | "adjustment";

export type Entry = {
  id: string;
  kind: EntryKind;
  /** yyyy-mm-dd */
  date: string;
  /** "Mon 10 Nov" */
  day: string;
  title: string;
  /** Under the title: "FT-20391 · Bisi A. · London" or "Clasp replaced · case C-118". */
  line: string;
  /** Naira to the creator; negative for money taken back. */
  amount: number;
  status: "paying" | "paid" | "taken" | "added";
  /** The order it belongs to, when there is one. */
  order?: string;
  image?: string;
  /** Order payouts: what the buyer paid. */
  gross?: number;
  /** Buyers abroad: pounds paid, duty inside it, and the day's rate. */
  abroad?: { paidGBP: number; dutyGBP: number; rate: number; paidOn: string };
  confirmed?: string;
  courier?: string;
  /** Refunds: the case. */
  refundCase?: { id: string; closed: string; piece: string; quote: string; buyerPaid: number; agreed: string; restPaid: number; restOn: string };
};

const collar = "/studio/beads.jpg";
const waist = "/studio/waist-beads.jpg";
const hands = "/studio/hands.jpg";

export const ledger: Entry[] = [
  {
    id: "FT-20384",
    kind: "payout",
    date: "2026-11-10",
    day: "Mon 10 Nov",
    title: "Coral and brass collar",
    line: "FT-20384 · Bisi A. · London",
    amount: 77280,
    status: "paying",
    order: "FT-20384",
    image: collar,
    gross: 84000,
    abroad: { paidGBP: 41, dutyGBP: 6, rate: 2400, paidOn: "Fri 24 Oct" },
    confirmed: "Mon 10 Nov 09:14",
    courier: "DHL",
  },
  {
    id: "refund-c118",
    kind: "refund",
    date: "2026-11-09",
    day: "Sun 9 Nov",
    title: "Partial refund to Tolu A.",
    line: "Clasp replaced · case C-118 · FT-20198",
    amount: -5000,
    status: "taken",
    order: "FT-20198",
    refundCase: {
      id: "C-118",
      closed: "Sun 9 Nov",
      piece: "Coral collar, short",
      quote: "clasp broke on day 2",
      buyerPaid: 42000,
      agreed: "Replace the clasp and refund ₦5,000",
      restPaid: 33640,
      restOn: "Sun 9 Nov",
    },
  },
  {
    id: "FT-20359",
    kind: "payout",
    date: "2026-11-07",
    day: "Fri 7 Nov",
    title: "Waist beads, custom length",
    line: "FT-20359 · Rukayya B. · Zaria",
    amount: 6900,
    status: "paid",
    order: "FT-20359",
    image: hands,
    gross: 7500,
    confirmed: "Thu 6 Nov 18:02",
    courier: "GIG Logistics",
  },
  {
    id: "courier-20340",
    kind: "adjustment",
    date: "2026-11-06",
    day: "Thu 6 Nov",
    title: "Courier refund",
    line: "GIG reweighed FT-20340 lighter",
    amount: 1200,
    status: "added",
  },
  {
    id: "FT-20349",
    kind: "payout",
    date: "2026-11-06",
    day: "Thu 6 Nov",
    title: "Coral drop earrings",
    line: "FT-20349 · Chiamaka N. · Owerri",
    amount: 18400,
    status: "paid",
    order: "FT-20349",
    image: waist,
    gross: 20000,
    confirmed: "Wed 5 Nov 11:40",
    courier: "GIG Logistics",
  },
  {
    id: "FT-20340",
    kind: "payout",
    date: "2026-10-23",
    day: "Thu 23 Oct",
    title: "Waist beads, set of 2",
    line: "FT-20340 · Halima M. · Abuja",
    amount: 13800,
    status: "paid",
    order: "FT-20340",
    image: hands,
    gross: 15000,
    confirmed: "Wed 22 Oct 16:20",
    courier: "GIG Logistics",
  },
  {
    id: "FT-20322",
    kind: "payout",
    date: "2026-10-20",
    day: "Mon 20 Oct",
    title: "Brass hoop earrings",
    line: "FT-20322 · Chioma O. · Port Harcourt",
    amount: 9660,
    status: "paid",
    order: "FT-20322",
    image: waist,
    gross: 10500,
    confirmed: "Sun 19 Oct 10:05",
    courier: "GIG Logistics",
  },
  {
    id: "FT-20301",
    kind: "payout",
    date: "2026-10-17",
    day: "Fri 17 Oct",
    title: "Coral collar, long",
    line: "FT-20301 · Ngozi E. · Enugu",
    amount: 71760,
    status: "paid",
    order: "FT-20301",
    image: collar,
    gross: 78000,
    confirmed: "Thu 16 Oct 08:51",
    courier: "GIG Logistics",
  },
  {
    id: "courier-20288",
    kind: "adjustment",
    date: "2026-10-14",
    day: "Tue 14 Oct",
    title: "Courier charge",
    line: "Parcel re-sent after a wrong address · FT-20288",
    amount: -1780,
    status: "taken",
  },
  {
    id: "FT-20198",
    kind: "payout",
    date: "2026-10-02",
    day: "Thu 2 Oct",
    title: "Coral collar, short",
    line: "FT-20198 · Tolu A. · Lagos",
    amount: 38640,
    status: "paid",
    order: "FT-20198",
    image: collar,
    gross: 42000,
    confirmed: "Wed 1 Oct 13:30",
    courier: "GIG Logistics",
  },
  {
    id: "FT-20177",
    kind: "payout",
    date: "2026-09-24",
    day: "Wed 24 Sep",
    title: "Stacking cuffs, set of 3",
    line: "FT-20177 · Funmi A. · Ibadan",
    amount: 33120,
    status: "paid",
    image: hands,
    gross: 36000,
    confirmed: "Tue 23 Sep 09:12",
    courier: "GIG Logistics",
  },
  {
    id: "FT-20152",
    kind: "payout",
    date: "2026-09-11",
    day: "Thu 11 Sep",
    title: "Coral and brass collar",
    line: "FT-20152 · Adaeze K. · Manchester",
    amount: 77280,
    status: "paid",
    image: collar,
    gross: 84000,
    abroad: { paidGBP: 41, dutyGBP: 6, rate: 2400, paidOn: "Mon 1 Sep" },
    confirmed: "Wed 10 Sep 15:44",
    courier: "DHL",
  },
  {
    id: "FT-20109",
    kind: "payout",
    date: "2026-08-19",
    day: "Tue 19 Aug",
    title: "Brass and bead cuff, pair",
    line: "FT-20109 · Musa I. · Kano",
    amount: 22080,
    status: "paid",
    image: waist,
    gross: 24000,
    confirmed: "Mon 18 Aug 12:00",
    courier: "GIG Logistics",
  },
];

export type Month = {
  key: string;
  label: string;
  short: string;
  paid: number;
  orders: number;
  sales: number;
  abroad: number;
  commission: number;
  adjustments: number;
  adjustmentsNote: string;
  payouts: number;
  /** Still filling up. */
  open?: boolean;
  first?: boolean;
  top: { piece: string; image: string; orders: number; amount: number }[];
};

export const months: Month[] = [
  {
    key: "2026-11",
    label: "November 2026",
    short: "Nov",
    paid: 412600,
    orders: 14,
    sales: 450000,
    abroad: 210000,
    commission: 36000,
    adjustments: -1400,
    adjustmentsNote: "1 partial refund, 1 courier credit",
    payouts: 14,
    open: true,
    top: [
      { piece: "Coral and brass collar", image: collar, orders: 3, amount: 231840 },
      { piece: "Waist beads, custom length", image: hands, orders: 6, amount: 41400 },
      { piece: "Coral drop earrings", image: waist, orders: 3, amount: 55200 },
    ],
  },
  {
    key: "2026-10",
    label: "October 2026",
    short: "Oct",
    paid: 520140,
    orders: 22,
    sales: 566000,
    abroad: 318000,
    commission: 45280,
    adjustments: -580,
    adjustmentsNote: "1 partial refund, 1 courier credit",
    payouts: 22,
    top: [
      { piece: "Waist beads, custom length", image: hands, orders: 9, amount: 62100 },
      { piece: "Coral collar, long", image: collar, orders: 3, amount: 215280 },
      { piece: "Brass and bead cuff, pair", image: waist, orders: 5, amount: 110400 },
    ],
  },
  {
    key: "2026-09",
    label: "September 2026",
    short: "Sep",
    paid: 380400,
    orders: 17,
    sales: 413480,
    abroad: 168000,
    commission: 33080,
    adjustments: 0,
    adjustmentsNote: "none",
    payouts: 17,
    top: [
      { piece: "Coral and brass collar", image: collar, orders: 2, amount: 154560 },
      { piece: "Stacking cuffs, set of 3", image: hands, orders: 4, amount: 132480 },
      { piece: "Waist beads, custom length", image: hands, orders: 5, amount: 34500 },
    ],
  },
  {
    key: "2026-08",
    label: "August 2026",
    short: "Aug",
    paid: 331800,
    orders: 12,
    sales: 360650,
    abroad: 84000,
    commission: 28850,
    adjustments: 0,
    adjustmentsNote: "none",
    payouts: 12,
    first: true,
    top: [
      { piece: "Coral and brass collar", image: collar, orders: 2, amount: 154560 },
      { piece: "Brass and bead cuff, pair", image: waist, orders: 4, amount: 88320 },
      { piece: "Waist beads, custom length", image: hands, orders: 5, amount: 34500 },
    ],
  },
];

export const LAST_30 = { paid: 486320, orders: 19, sales: 528610, fees: 42290 };

export const CATEGORIES = [
  { id: "fashion", label: "Fashion and clothing", rate: 0.12 },
  { id: "craft", label: "Crochet, textiles, footwear, bags", rate: 0.1 },
  { id: "jewellery", label: "Jewellery, home and beauty", rate: 0.08 },
] as const;

/** Today's rate for the fee calculator; each order fixes its own on the day it's paid. */
export const RATE_TODAY = 2400;

export function earningsFor(email: string) {
  return email === "fatimabello@gmail.com" ? { ledger, months } : { ledger: [] as Entry[], months: [] as Month[] };
}

export const nairaK = (amount: number) => `₦${Math.round(amount / 1000)}k`;
