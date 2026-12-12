// Analytics for the ops team. The base figures are November 2026, the last full
// month; every other range is worked out from them with a weight per month, so
// a range, its comparison and its chart always agree with each other.

import { CREATOR_STATS } from "@/data/delivery";

export const LAUNCH = new Date(2026, 7, 4);
export const LAUNCH_LABEL = "4 August 2026";

/** How busy each month was next to November (1). Nothing before launch. */
const MONTH_WEIGHT: Record<string, number> = { "2026-7": 0.35, "2026-8": 0.55, "2026-9": 0.82, "2026-10": 1, "2026-11": 1.12 };
const weightOf = (day: Date) => MONTH_WEIGHT[`${day.getFullYear()}-${day.getMonth()}`] ?? (day < LAUNCH ? 0 : 1.12);
const daysIn = (day: Date) => new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate();

export type RangeKey = "today" | "7d" | "30d" | "month" | "last-month" | "quarter" | "year" | "all" | "custom";
export const DEFAULT_RANGE: RangeKey = "last-month";

export type Range = {
  key: RangeKey;
  label: string;
  /** Dates or month, shown after the label and in the menu. */
  hint: string;
  start: Date;
  end: Date;
  /** What the change is measured against, e.g. "Oct". Null when there's nothing before. */
  vs: string | null;
  /** Previous period of the same length. */
  prevStart: Date;
  prevEnd: Date;
  /** A single month, for headings like "November". */
  month: string | null;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const short = (day: Date) => MONTHS[day.getMonth()].slice(0, 3);
const startOfDay = (day: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate());
const addDays = (day: Date, days: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate() + days);
const dayCount = (start: Date, end: Date) => Math.round((startOfDay(end).getTime() - startOfDay(start).getTime()) / 86_400_000) + 1;

export const dayLabel = (day: Date) => `${day.getDate()} ${short(day)}`;
export function spanLabel(start: Date, end: Date) {
  if (dayCount(start, end) === 1) return dayLabel(start);
  if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) return `${start.getDate()}–${end.getDate()} ${short(end)}`;
  return `${dayLabel(start)} – ${dayLabel(end)}`;
}
const isoDay = (day: Date) => `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
export const parseDay = (value: string | null) => {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
};
export { isoDay };

export const RANGE_MENU: RangeKey[] = ["today", "7d", "30d", "month", "last-month", "quarter", "year", "all"];

/** One range, worked out from today. Custom ranges take `from` and `to`. */
export function rangeFor(key: RangeKey, now = new Date(), from?: Date | null, to?: Date | null): Range {
  const today = startOfDay(now);
  const prev = (start: Date, end: Date) => {
    const days = dayCount(start, end);
    return { prevStart: addDays(start, -days), prevEnd: addDays(start, -1) };
  };
  const make = (label: string, start: Date, end: Date, vs: string | null, hint?: string, month: string | null = null, prevOverride?: { prevStart: Date; prevEnd: Date }): Range => {
    const before = prevOverride ?? prev(start, end);
    const hasBefore = before.prevEnd >= LAUNCH;
    return { key, label, hint: hint ?? spanLabel(start, end), start, end, vs: hasBefore ? vs : null, month, ...before };
  };
  switch (key) {
    case "today":
      return make("Today", today, today, "yesterday");
    case "7d":
      return make("Last 7 days", addDays(today, -6), today, "the 7 days before");
    case "30d":
      return make("Last 30 days", addDays(today, -29), today, "the 30 days before");
    case "month": {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      const prevStart = new Date(start.getFullYear(), start.getMonth() - 1, 1);
      const prevEnd = new Date(prevStart.getFullYear(), prevStart.getMonth(), Math.min(today.getDate(), daysIn(prevStart)));
      return make("This month", start, today, `same days in ${short(prevStart)}`, MONTHS[today.getMonth()], MONTHS[today.getMonth()], { prevStart, prevEnd });
    }
    case "quarter": {
      const start = new Date(today.getFullYear(), Math.floor(today.getMonth() / 3) * 3, 1);
      const last = new Date(start.getFullYear(), start.getMonth() + 2, 1);
      return make("This quarter", start, today, "last quarter", `${short(start)}–${short(last)}`);
    }
    case "year": {
      const start = new Date(today.getFullYear(), 0, 1);
      return make("This year", start < LAUNCH ? LAUNCH : start, today, "last year", String(today.getFullYear()));
    }
    case "all":
      return make("All time", LAUNCH, today, null, "since launch");
    case "custom": {
      const start = from && to && from > to ? to : (from ?? today);
      const end = from && to && from > to ? from : (to ?? today);
      const oneMonth = start.getDate() === 1 && end.getMonth() === start.getMonth() && end.getDate() === daysIn(end);
      const label = oneMonth ? `${MONTHS[start.getMonth()]} ${start.getFullYear()}` : spanLabel(start, end);
      return make(label, start, end, "the period before", oneMonth ? MONTHS[start.getMonth()] : undefined, oneMonth ? MONTHS[start.getMonth()] : null);
    }
    default: {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      const prevStart = new Date(start.getFullYear(), start.getMonth() - 1, 1);
      return make("Last month", start, end, short(prevStart), MONTHS[start.getMonth()], MONTHS[start.getMonth()], { prevStart, prevEnd: addDays(start, -1) });
    }
  }
}

export const rangeText = (range: Range) => (range.key === "custom" ? range.label : `${range.label} · ${range.hint}`);
export const before = (range: Range) => range.end < LAUNCH;
export const noDataTitle = (range: Range) => `Nothing to show for ${range.month ?? "those dates"}`;

/** How much trade the range holds, next to November (1). */
export function weightFor(start: Date, end: Date) {
  let total = 0;
  for (let day = startOfDay(start); day <= end; day = addDays(day, 1)) total += weightOf(day) / daysIn(day);
  return total;
}

// ── Overview ───────────────────────────────────────────────

export type MetricKey = "gmv" | "revenue" | "orders" | "aov" | "buyers" | "creators";
type Metric = { key: MetricKey; label: string; base: number; change: number; kind: "money" | "count"; scale: "sum" | "flat" | "people"; extra?: string; partial?: boolean };

/** November, with the change against October from the design. */
export const METRICS: Metric[] = [
  { key: "gmv", label: "GMV", base: 184_600_000, change: 22, kind: "money", scale: "sum", partial: true },
  { key: "revenue", label: "FITS revenue", base: 17_100_000, change: 24, kind: "money", scale: "sum", extra: "take rate 9.3%", partial: true },
  { key: "orders", label: "Orders", base: 12_840, change: 18, kind: "count", scale: "sum", partial: true },
  { key: "aov", label: "Avg order", base: 14_380, change: 3, kind: "money", scale: "flat" },
  { key: "buyers", label: "Active buyers", base: 8_912, change: 14, kind: "count", scale: "people" },
  { key: "creators", label: "Active creators", base: 412, change: 6, kind: "count", scale: "people" },
];

export const METRIC_HELP: Record<MetricKey, { title: string; line: string; counts: string[]; not: string[]; foot: string }> = {
  gmv: {
    title: "GMV",
    line: "Gross merchandise value — everything buyers paid for pieces in this period, before FITS commission and refunds.",
    counts: ["Paid orders, on the day they were paid", "Pre-orders during holiday mode", "Gift card spending"],
    not: ["Delivery and import duty", "Buying gift cards (counted when spent)", "Orders cancelled before acceptance"],
    foot: "£ and $ are converted at that day's rate. Refunds show separately in Sales.",
  },
  revenue: {
    title: "FITS revenue",
    line: "What FITS keeps: commission on each order plus creator sign-up fees, after refunds of commission.",
    counts: ["Commission on paid orders (8–12% by category)", "Creator sign-up fees", "Commission kept on partial refunds"],
    not: ["Delivery charged to buyers", "Payment provider fees (taken off first)", "Promotions FITS pays for"],
    foot: "Take rate is revenue divided by GMV.",
  },
  orders: {
    title: "Orders",
    line: "Every paid checkout in this period. A basket with pieces from three creators counts as three orders.",
    counts: ["Paid orders, on the day they were paid", "Custom orders once the deposit is paid", "Orders later refunded"],
    not: ["Unpaid baskets", "Orders cancelled before acceptance", "Gift card purchases"],
    foot: "Refunded orders stay in the count so the number doesn't change after the fact.",
  },
  aov: {
    title: "Avg order",
    line: "GMV divided by orders: what one order is worth on average.",
    counts: ["The same orders as Orders", "The same amounts as GMV"],
    not: ["Delivery and import duty"],
    foot: "Orders from abroad average about 2.4× those from Nigeria.",
  },
  buyers: {
    title: "Active buyers",
    line: "People who paid for at least one order in this period, counted once however many they placed.",
    counts: ["Buyers with a paid order", "Gift card spenders"],
    not: ["People who only browsed or saved pieces", "Gift card buyers who haven't spent yet"],
    foot: "A buyer who uses two emails counts twice until the accounts are merged.",
  },
  creators: {
    title: "Active creators",
    line: "Verified creators who sold at least one piece in this period.",
    counts: ["Creators with a paid order", "Creators on holiday who took pre-orders"],
    not: ["Creators still in verification", "Shops with listings but no sale"],
    foot: "See Creators for how many signed up and were verified.",
  },
};

export type Stat = { key: MetricKey; label: string; value: number; kind: "money" | "count"; change: number | null; before: number | null; extra?: string; partial?: boolean };

/** The six overview numbers for a range. */
export function overview(range: Range): Stat[] {
  const weight = weightFor(range.start, range.end);
  const prevWeight = weightFor(range.prevStart, range.prevEnd);
  const novChange = 0.22;
  const growth = prevWeight ? weight / prevWeight - 1 : null;
  return METRICS.map((metric) => {
    const factor = metric.scale === "sum" ? weight : metric.scale === "people" ? Math.pow(weight, 0.7) : 1;
    const value = Math.round(metric.base * factor);
    const change = growth === null || range.vs === null ? null : Math.round((metric.change * growth) / novChange);
    const was = change === null ? null : value / (1 + change / 100);
    return { key: metric.key, label: metric.label, value, kind: metric.kind, change, before: was === null ? null : was >= 1000 && was < 1_000_000 ? Math.round(was / 10) * 10 : Math.round(was), extra: metric.extra, partial: metric.partial };
  });
}

export function short$(amount: number) {
  if (amount >= 1_000_000_000) return `₦${(amount / 1_000_000_000).toFixed(2)}bn`;
  if (amount >= 1_000_000) return `₦${(amount / 1_000_000).toFixed(1)}m`;
  if (amount >= 100_000) return `₦${Math.round(amount).toLocaleString("en-NG")}`;
  return `₦${Math.round(amount).toLocaleString("en-NG")}`;
}
export const statValue = (value: number, kind: "money" | "count") => (kind === "money" ? short$(value) : value.toLocaleString("en-NG"));

/** One point a day (or a bucket of days for long ranges), rising through each month. */
export function series(start: Date, end: Date, perDay: number, seed = 0) {
  const days = dayCount(start, end);
  const bucket = Math.max(1, Math.ceil(days / 16));
  const points: { at: Date; value: number }[] = [];
  for (let index = 0; index < days; index += bucket) {
    let total = 0;
    let first: Date | null = null;
    let count = 0;
    for (let step = 0; step < bucket && index + step < days; step += 1) {
      const day = addDays(start, index + step);
      first ??= day;
      count += 1;
      total += perDay * weightOf(day) * (0.72 + 0.56 * ((day.getDate() - 1) / daysIn(day)));
    }
    const zig = ((index / bucket + seed) % 2 ? -1 : 1) * 0.035;
    points.push({ at: first!, value: (total / count) * (1 + zig) });
  }
  return points;
}

/** Hourly points for a one-day range. */
export function hourly(perDay: number) {
  return Array.from({ length: 24 }, (_, hour) => ({ at: new Date(2026, 0, 1, hour), value: (perDay / 24) * (0.4 + Math.sin(((hour - 6) / 24) * Math.PI * 2) * 0.35 + 0.6) * (hour % 2 ? 0.96 : 1.04) }));
}

export const GMV_PER_DAY = 184_600_000 / 30;

export const CHANGED_MOST = [
  { up: true, what: "UK orders +41%", why: "the London Afro-Caribbean fair, 14–16 Nov" },
  { up: true, what: "Jewellery +33%", why: "wedding season in Kano and Abuja" },
  { up: false, what: "Home and art −8%", why: "3 top creators on holiday" },
];

// ── Sales ──────────────────────────────────────────────────

export type Category = {
  slug: string;
  name: string;
  gmv: number;
  share: number;
  change: number;
  orders: number;
  ordersChange: number;
  aov: number;
  aovChange: number;
  commission: number;
  creators: number;
  dispute: number;
  disputeChange: number;
  types: { name: string; gmv: number }[];
  note: string;
};

export const CATEGORIES: Category[] = [
  {
    slug: "fashion",
    name: "Fashion and clothing",
    gmv: 71_200_000,
    share: 39,
    change: 24,
    orders: 3_920,
    ordersChange: 21,
    aov: 18_160,
    aovChange: 2,
    commission: 12,
    creators: 168,
    dispute: 2.6,
    disputeChange: 0.4,
    types: [
      { name: "Aso-oke and wrap dresses", gmv: 22_400_000 },
      { name: "Adire kaftans", gmv: 16_800_000 },
      { name: "Agbada and kaftans · men", gmv: 12_100_000 },
      { name: "Ankara two-piece sets", gmv: 9_600_000 },
      { name: "Children's wear", gmv: 4_200_000 },
    ],
    note: 'Disputes here run above the 2% target — 61% are "doesn\'t fit as measured". A clearer measuring guide on custom orders would be the biggest single fix.',
  },
  {
    slug: "jewellery",
    name: "Jewellery and beadwork",
    gmv: 34_800_000,
    share: 19,
    change: 33,
    orders: 4_077,
    ordersChange: 31,
    aov: 8_540,
    aovChange: 2,
    commission: 8,
    creators: 96,
    dispute: 1.2,
    disputeChange: -0.3,
    types: [
      { name: "Waist beads", gmv: 9_800_000 },
      { name: "Bridal collars", gmv: 8_600_000 },
      { name: "Brass and bronze cuffs", gmv: 6_100_000 },
      { name: "Coral necklaces", gmv: 5_200_000 },
      { name: "Earrings", gmv: 3_400_000 },
    ],
    note: "Wedding season in Kano and Abuja drove this — bridal collars doubled. Most are made to order, so watch delivery windows through December.",
  },
  {
    slug: "bags-footwear",
    name: "Bags and footwear",
    gmv: 31_400_000,
    share: 17,
    change: 14,
    orders: 1_454,
    ordersChange: 12,
    aov: 21_600,
    aovChange: 2,
    commission: 10,
    creators: 61,
    dispute: 2.1,
    disputeChange: 0.2,
    types: [
      { name: "Leather totes", gmv: 10_200_000 },
      { name: "Mules and slides", gmv: 7_400_000 },
      { name: "Satchels", gmv: 6_300_000 },
      { name: "Sandals", gmv: 4_100_000 },
      { name: "Woven baskets", gmv: 2_200_000 },
    ],
    note: 'Footwear sizing causes most cases here — "doesn\'t fit" is 48% of disputes. A size guide on every footwear listing would help most.',
  },
  {
    slug: "home-art",
    name: "Home and art",
    gmv: 22_100_000,
    share: 12,
    change: -8,
    orders: 778,
    ordersChange: -9,
    aov: 28_400,
    aovChange: 1,
    commission: 8,
    creators: 24,
    dispute: 1.4,
    disputeChange: -0.1,
    types: [
      { name: "Bronze castings", gmv: 7_900_000 },
      { name: "Woven wall hangings", gmv: 5_100_000 },
      { name: "Carved stools", gmv: 4_000_000 },
      { name: "Glass beads and vases", gmv: 3_000_000 },
      { name: "Prints", gmv: 2_100_000 },
    ],
    note: "Down 8% because 3 of the top creators were on holiday mid-November. They're back, so December should recover.",
  },
  {
    slug: "crochet-textiles",
    name: "Crochet and textiles",
    gmv: 16_600_000,
    share: 9,
    change: 19,
    orders: 1_361,
    ordersChange: 17,
    aov: 12_200,
    aovChange: 2,
    commission: 10,
    creators: 52,
    dispute: 1.9,
    disputeChange: 0.1,
    types: [
      { name: "Crochet tops", gmv: 6_200_000 },
      { name: "Adire fabric by the yard", gmv: 4_400_000 },
      { name: "Aso-oke strips", gmv: 2_900_000 },
      { name: "Crochet bags", gmv: 1_800_000 },
      { name: "Throws", gmv: 1_300_000 },
    ],
    note: 'Colour complaints ("not as shown") are 40% of crochet cases. Asking creators for one daylight photo per listing would cut most of them.',
  },
  {
    slug: "beauty",
    name: "Beauty",
    gmv: 8_500_000,
    share: 4,
    change: 12,
    orders: 1_250,
    ordersChange: 10,
    aov: 6_800,
    aovChange: 2,
    commission: 8,
    creators: 11,
    dispute: 0.8,
    disputeChange: 0,
    types: [
      { name: "Shea butter", gmv: 3_100_000 },
      { name: "Black soap", gmv: 2_200_000 },
      { name: "Hair oils", gmv: 1_600_000 },
      { name: "Chebe", gmv: 900_000 },
      { name: "Gift sets", gmv: 700_000 },
    ],
    note: "Beauty sells mostly within Nigeria — only 9% goes abroad, because several countries hold shea and black soap at customs. Worth saying so on listings.",
  },
];

export const COUNTRIES = [
  { flag: "🇳🇬", name: "Nigeria", gmv: 98_400_000, share: 53, buyers: 5_620, home: true },
  { flag: "🇬🇧", name: "United Kingdom", gmv: 48_100_000, share: 26, buyers: 1_840 },
  { flag: "🇺🇸", name: "United States", gmv: 22_600_000, share: 12, buyers: 860 },
  { flag: "🇨🇦", name: "Canada", gmv: 9_200_000, share: 5, buyers: 380 },
  { flag: "🇬🇭", name: "Ghana and others", gmv: 6_300_000, share: 4, buyers: 212 },
];

export const PAY_MIX = [
  { label: "Paystack · naira", share: 53, tone: "bg-forest-deep" },
  { label: "Stripe · £ $", share: 38, tone: "bg-[#D99A6C]" },
  { label: "Gift cards and credit", share: 9, tone: "bg-clay" },
];

export const DIASPORA = { share: 47, before: 39, aov: 26_800, times: 2.4 };

// ── Buyers ─────────────────────────────────────────────────

export const BUYER_STATS = [
  { label: "New buyers", value: "3,410", change: "19% vs Oct", base: 3_410 },
  { label: "Returning", value: "5,502", change: "11% vs Oct", base: 5_502 },
  { label: "Repeat rate · 90 days", value: "38%", change: "4 pts vs Oct" },
  { label: "Orders per buyer", value: "1.44", change: "0.06 vs Oct" },
];

/** % of each month's new buyers who ordered again, by months since. FITS opened in August. */
export const COHORTS = [
  { month: "Aug", values: [100, 38, 31, 26] },
  { month: "Sep", values: [100, 41, 33] },
  { month: "Oct", values: [100, 44] },
  { month: "Nov", values: [100] },
];

// ── Creators ───────────────────────────────────────────────

export const CREATOR_STATS_TOP = [
  { label: "Active · sold this month", value: "412", change: "6% vs Oct", up: true },
  { label: "New · verified", value: "48", change: "12 more than Oct", up: true },
  { label: "Median earnings", value: "₦186,000", change: "9% vs Oct", up: true },
  { label: "Top 10% share of GMV", value: "41%", change: "2 pts", up: false },
];

export type TopCreator = {
  id: string;
  name: string;
  shop?: string;
  avatar: string;
  city: string;
  verified: string;
  rating: number;
  reviews: number;
  gmv: number;
  change: number;
  orders: number;
  ordersChange: number;
  commission: number;
  /** Where the buyers are: the creator's own country first. */
  buyers: { flag: string; name: string; share: number; home?: boolean }[];
  newTop?: boolean;
};

export const TOP_CREATORS: TopCreator[] = [
  {
    id: "adaeze-crochet",
    name: "Adaeze Crochet",
    shop: "adaeze-crochet",
    avatar: "/ops/av-adaeze.jpg",
    city: "Enugu",
    verified: "Aug 2026",
    rating: 4.9,
    reviews: 412,
    gmv: 4_800_000,
    change: 18,
    orders: 212,
    ordersChange: 14,
    commission: 8,
    buyers: [
      { flag: "🇬🇧", name: "United Kingdom", share: 41 },
      { flag: "🇳🇬", name: "Nigeria", share: 36, home: true },
      { flag: "🇺🇸", name: "United States", share: 14 },
      { flag: "🇨🇦", name: "Canada", share: 9 },
    ],
  },
  {
    id: "kurmi-leather",
    name: "Kurmi Leather Co.",
    avatar: "/ops/av-kurmi.jpg",
    city: "Kano",
    verified: "Aug 2026",
    rating: 4.8,
    reviews: 96,
    gmv: 3_900_000,
    change: 9,
    orders: 96,
    ordersChange: 6,
    commission: 10,
    buyers: [
      { flag: "🇳🇬", name: "Nigeria", share: 48, home: true },
      { flag: "🇬🇧", name: "United Kingdom", share: 34 },
      { flag: "🇺🇸", name: "United States", share: 12 },
      { flag: "🇨🇦", name: "Canada", share: 6 },
    ],
  },
  {
    id: "yinka-adeyemi",
    name: "Yinka Adeyemi",
    shop: "yinka-adeyemi",
    avatar: "/ops/av-yinka.jpg",
    city: "Ilorin",
    verified: "Aug 2026",
    rating: 4.9,
    reviews: 312,
    gmv: 3_400_000,
    change: 41,
    orders: 118,
    ordersChange: 37,
    commission: 12,
    newTop: true,
    buyers: [
      { flag: "🇳🇬", name: "Nigeria", share: 42, home: true },
      { flag: "🇬🇧", name: "United Kingdom", share: 38 },
      { flag: "🇺🇸", name: "United States", share: 20 },
    ],
  },
  {
    id: "fatima-bello-beads",
    name: "Fatima Bello Beads",
    shop: "fatima-bello-beads",
    avatar: "/ops/av-fatima.jpg",
    city: "Kano",
    verified: "Aug 2026",
    rating: 4.9,
    reviews: 86,
    gmv: 2_700_000,
    change: 33,
    orders: 140,
    ordersChange: 29,
    commission: 8,
    buyers: [
      { flag: "🇳🇬", name: "Nigeria", share: 78, home: true },
      { flag: "🇬🇧", name: "United Kingdom", share: 14 },
      { flag: "🇺🇸", name: "United States", share: 6 },
      { flag: "🇨🇦", name: "Canada", share: 2 },
    ],
  },
  {
    id: "kofi-ampah",
    name: "Kofi Ampah Studio",
    shop: "kofi-ampah-studio",
    avatar: "/ops/av-kofi.jpg",
    city: "Kumasi, Ghana",
    verified: "Sep 2026",
    rating: 4.7,
    reviews: 64,
    gmv: 2_100_000,
    change: -6,
    orders: 88,
    ordersChange: -4,
    commission: 8,
    buyers: [
      { flag: "🇬🇭", name: "Ghana", share: 30, home: true },
      { flag: "🇬🇧", name: "United Kingdom", share: 30 },
      { flag: "🇳🇬", name: "Nigeria", share: 25 },
      { flag: "🇺🇸", name: "United States", share: 15 },
    ],
  },
];

export const onTimeOf = (creator: TopCreator) => CREATOR_STATS[creator.id]?.onTime ?? 95;
export const abroadOf = (creator: TopCreator) => 100 - (creator.buyers.find((country) => country.home)?.share ?? 0);
export const paidOut = (creator: TopCreator) => creator.gmv * (1 - creator.commission / 100);

export const BECOMING = [
  { label: "Started sign-up", value: 186 },
  { label: "Paid the fee", value: 112 },
  { label: "Sent ID and samples", value: 94 },
  { label: "Verified", value: 48 },
  { label: "First sale", value: 31 },
];

// ── Funnel ─────────────────────────────────────────────────

export type Segment = "everyone" | "nigeria" | "abroad";
export const FUNNEL_STEPS = ["Visited", "Viewed a piece", "Added to cart", "Started checkout", "Paid"];
export const FUNNEL: Record<Segment, { values: number[]; lead: string; line: string }> = {
  everyone: {
    values: [412_000, 186_400, 24_900, 16_200, 12_840],
    lead: "Checkout to paid is the leak worth fixing:",
    line: "21% leave, mostly Nigerian buyers at the card step. Bank transfer converts 9 points better — worth making it the first option.",
  },
  nigeria: {
    values: [268_000, 118_200, 15_600, 10_300, 7_830],
    lead: "Checkout to paid loses 24% in Nigeria:",
    line: "most leave at the card step. Of those who pick bank transfer, 9 points more finish — worth making it the first option.",
  },
  abroad: {
    values: [144_000, 68_200, 9_300, 5_900, 5_010],
    lead: "Abroad, the leak is earlier:",
    line: "86% of people who view a piece don't add it. Showing the delivery date and any import duty on the piece page is worth testing.",
  },
};

// ── Operations ─────────────────────────────────────────────

export const OPS_TARGETS = {
  onTime: { value: "94.2%", target: "target 95%", miss: true },
  dispute: { value: "1.8%", target: "target under 2%", line: "228 cases · 71% settled between the two" },
  verification: { value: "19h", target: "target 24h" },
  moderation: { value: "4.2h", target: "target 6h" },
  mediator: { value: "31h", target: "target 48h" },
  reply: { value: "93%", target: "target 95%", line: "7% let the 48 hours run out", miss: true },
};

// ── Alerts, exports, schedules ─────────────────────────────

export const ALERT = {
  slug: "ng-orders-27-nov",
  title: "Orders from Nigeria fell 52% on Fri 27 Nov, 14:00–20:00",
  line: "Abroad was normal. The drop matches a Paystack outage reported 14:05–19:40 — 412 checkouts started and didn't finish.",
  alerted: "Alerted Fri 27 Nov 15:02",
  buyers: 412,
  range: "Mon 23 – Sun 29 Nov",
  /** Days of the week, Mon first; the drop is Friday afternoon. */
  days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  at: new Date(2026, 10, 27),
};

/** Nigerian orders per hour for the alert week, every 2 hours from Mon 00:00. Friday 14:00–20:00 dips. */
export const ALERT_DIP = { from: 55, to: 58 };
export function alertSeries() {
  return Array.from({ length: 84 }, (_, index) => {
    const dip = index >= ALERT_DIP.from && index <= ALERT_DIP.to ? (index === ALERT_DIP.from || index === ALERT_DIP.to ? 0.62 : 0.48) : 1;
    return { at: new Date(2026, 10, 23, index * 2), value: (11 + index * 0.02 + (index % 2 ? 0.1 : -0.1)) * dip };
  });
}

export const EXPORT_SECTIONS = [
  { key: "overview", label: "Overview" },
  { key: "sales", label: "Sales by category and country" },
  { key: "buyers", label: "Buyers and cohorts" },
  { key: "creators", label: "Creators and leaderboard" },
  { key: "funnel", label: "Funnel" },
  { key: "operations", label: "Operations" },
];
export const EXPORT_DEFAULT = ["overview", "sales", "creators", "operations"];
export type ExportFormat = "pdf" | "csv" | "both";
export const FORMAT_LABEL: Record<ExportFormat, string> = { pdf: "PDF summary", csv: "CSV data", both: "Both" };

export type Often = "weekly" | "monthly" | "daily";
export const OFTEN: { key: Often; label: string; line: string }[] = [
  { key: "weekly", label: "Every Monday at 08:00", line: "Last week, Mon–Sun" },
  { key: "monthly", label: "First day of every month", line: "Last month" },
  { key: "daily", label: "Every day at 08:00", line: "Yesterday" },
];
export const SCHEDULE_SECTIONS = [
  { key: "overview", label: "Overview" },
  { key: "sales", label: "Sales" },
  { key: "creators", label: "Creators" },
  { key: "operations", label: "Operations" },
  { key: "funnel", label: "Funnel" },
];

export type Schedule = { id: string; name: string; often: Often; to: string[]; sections: string[]; by?: string; at?: number; channel?: boolean };
export const SCHEDULE_SEED: Schedule[] = [
  { id: "monthly-board", name: "Monthly board pack", often: "monthly", to: ["Amaka E.", "Tunde B.", "finance@fits.ng"], sections: ["overview", "sales", "creators"] },
  { id: "daily-ops", name: "Daily ops numbers", often: "daily", to: ["ops channel"], sections: ["operations"], channel: true },
];
export const RECIPIENTS = ["Tunde B.", "Chidinma O.", "Amaka E.", "finance@fits.ng"];
export const TEAM_PICKS = ["Tunde B.", "Chidinma O.", "Amaka E.", "Femi A.", "finance@fits.ng", "board@fits.ng", "ops channel"];

export function scheduleLine(schedule: Schedule) {
  const when = schedule.often === "weekly" ? "Mondays 08:00" : schedule.often === "monthly" ? "1st of month" : "08:00";
  const who = schedule.channel || (schedule.to.length === 1 && !schedule.to[0].includes(".")) ? schedule.to.join(", ") : `${schedule.to.length} ${schedule.to.length === 1 ? "person" : "people"}`;
  return `${when} · ${who}`;
}
