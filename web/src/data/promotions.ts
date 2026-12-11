// Promotions: discounts FITS runs on the marketplace, who pays for them, and the codes.

const P = "/ops/";

export type PromoKind = "percent" | "fixed" | "delivery" | "code" | "first" | "creator";
export type Payer = "fits" | "split" | "creator";
export type BuyerGroup = "everyone" | "first" | "returning" | "lapsed";
export type PromoStatus = "draft" | "approval" | "scheduled" | "live" | "paused" | "ended";

export type Promo = {
  id: string;
  name: string;
  /** Under the name in the list: what it's on and for. */
  line?: string;
  kind: PromoKind;
  /** Percent off, for percent, code and creator sales. */
  percent: number;
  /** Naira off, for fixed amount and first order. */
  amount: number;
  minOrder: number;
  maxOff: number;
  payer: Payer;
  categories: string[];
  countries: string[];
  buyers: BuyerGroup;
  /** ISO days; starts 00:00 and ends 23:59 WAT. */
  start: string;
  end: string;
  /** FITS's share, in naira. */
  budget: number;
  perBuyer: number;
  autoStop: boolean;
  warn80: boolean;
  banner: boolean;
  email: boolean;
  /** When it overlaps another promotion. */
  stacking?: "bigger" | "both";
  code?: string;
  status: PromoStatus;
  image: string;
  /** Wizard step a draft was saved on. */
  step?: number;
  approvedBy?: string;
  /** Results so far. */
  spent: number;
  orders: number;
  ordersShare?: string;
  extra: number;
  extraVs?: string;
  /** Cumulative FITS share spent, one point a day. */
  daily?: number[];
  newBuyers?: number;
  newBuyersNote?: string;
  cameBack?: { label: string; value: string };
  learned?: string[];
  endedEarly?: { at: string; reason: string; by: string };
  createdBy?: string;
};

export const COMMISSION = 8;
export const MONTH_BUDGET = 3_000_000;
/** Over this, a budget top-up needs the finance lead. */
export const TOPUP_LIMIT = 200_000;
export const OPT_OUT_DAYS = 3;
export const EXAMPLE_ORDER = 40_000;

export const KINDS: { key: PromoKind; label: string; line: string; example: string }[] = [
  { key: "percent", label: "Percentage off", line: "A % off pieces you choose", example: "e.g. 15% off everything for buyers abroad" },
  { key: "fixed", label: "Fixed amount off", line: "₦ off orders over a minimum", example: "e.g. ₦5,000 off orders over ₦40,000" },
  { key: "delivery", label: "Free delivery", line: "FITS pays the courier", example: "e.g. free delivery to the UK over £60" },
  { key: "code", label: "Promo code", line: "A code buyers type at checkout", example: "e.g. ADIRE10 for an Instagram partner" },
  { key: "first", label: "First order", line: "Only for buyers who've never ordered", example: "e.g. ₦3,000 off a first order in Nigeria" },
  { key: "creator", label: "Creator sale", line: "Creators choose to join and fund it", example: "e.g. 20% off at 40 jewellery shops" },
];

export const PAYERS: { key: Payer; label: string; line: string }[] = [
  { key: "fits", label: "FITS", line: "Creators are paid as if there was no discount" },
  { key: "split", label: "Split 50/50", line: "FITS and the creator each give up half" },
  { key: "creator", label: "The creator", line: "Only creators who opt in — their payout is lower" },
];

export const CATEGORIES: { key: string; label: string; pieces: number; creators: number; perDay: number; aov: number; sample: { title: string; price: number; image: string } }[] = [
  { key: "jewellery", label: "Jewellery and beadwork", pieces: 2140, creators: 96, perDay: 16, aov: 32_000, sample: { title: "Coral and brass collar", price: 84_000, image: `${P}mod-collar.jpg` } },
  { key: "fashion", label: "Fashion", pieces: 5820, creators: 212, perDay: 41, aov: 46_000, sample: { title: "Hand-dyed adire kaftan", price: 62_000, image: `${P}kaftan.jpg` } },
  { key: "bags-footwear", label: "Bags and footwear", pieces: 1960, creators: 88, perDay: 14, aov: 38_000, sample: { title: "Leather tote, Kano dyed", price: 54_000, image: `${P}mod-tote.jpg` } },
  { key: "home-art", label: "Home and art", pieces: 1240, creators: 61, perDay: 7, aov: 52_000, sample: { title: "Aso-oke cushion pair", price: 36_000, image: `${P}aso-oke.jpg` } },
  { key: "crochet-textiles", label: "Crochet and textiles", pieces: 980, creators: 54, perDay: 6, aov: 28_000, sample: { title: "Crochet two-piece", price: 48_000, image: `${P}mod-crochet.jpg` } },
  { key: "beauty", label: "Beauty", pieces: 610, creators: 33, perDay: 5, aov: 14_000, sample: { title: "Shea and baobab set", price: 18_500, image: `${P}workshop.jpg` } },
];
export const ALL_CATEGORIES = CATEGORIES.map((category) => category.key);

export const COUNTRIES: { key: string; label: string; flag: string; buyers: number; share: number; delivery: number }[] = [
  { key: "ng", label: "Nigeria", flag: "🇳🇬", buyers: 3900, share: 0.55, delivery: 3_500 },
  { key: "uk", label: "United Kingdom", flag: "🇬🇧", buyers: 1700, share: 0.22, delivery: 21_000 },
  { key: "us", label: "United States", flag: "🇺🇸", buyers: 1200, share: 0.15, delivery: 26_000 },
  { key: "ca", label: "Canada", flag: "🇨🇦", buyers: 380, share: 0.05, delivery: 27_000 },
  { key: "gh", label: "Ghana", flag: "🇬🇭", buyers: 260, share: 0.03, delivery: 9_000 },
];
export const ABROAD = ["uk", "us", "ca"];

export const BUYER_GROUPS: { key: BuyerGroup; label: string; share: number }[] = [
  { key: "everyone", label: "Everyone", share: 1 },
  { key: "first", label: "First order only", share: 0.3 },
  { key: "returning", label: "Returning buyers", share: 0.38 },
  { key: "lapsed", label: "Haven't ordered in 90 days", share: 0.22 },
];

const base = { minOrder: 0, maxOff: 0, percent: 0, amount: 0, perBuyer: 0, autoStop: true, warn80: true, banner: true, email: false, buyers: "everyone" as BuyerGroup, spent: 0, orders: 0, extra: 0 };

/** Cumulative FITS share for Wedding season: steep in the first week, slower now. */
const WEDDING_DAILY = [95_000, 180_000, 262_000, 340_000, 412_000, 478_000, 548_000, 620_000, 672_000, 708_000, 736_000];

export const PROMOS: Promo[] = [
  {
    ...base,
    id: "christmas-gifting-week",
    stacking: "bigger",
    name: "Christmas gifting week",
    line: "Everything · buyers abroad",
    kind: "percent",
    percent: 15,
    maxOff: 15_000,
    payer: "fits",
    categories: ALL_CATEGORIES,
    countries: ABROAD,
    start: "2026-12-08",
    end: "2026-12-14",
    budget: 550_000,
    perBuyer: 2,
    status: "live",
    image: `${P}kaftan.jpg`,
    approvedBy: "Amaka E.",
    spent: 352_000,
    orders: 610,
    ordersShare: "41% of orders from abroad",
    extra: 2_900_000,
    extraVs: "vs the same days in November",
    daily: [84_000, 172_000, 263_000, 352_000],
    createdBy: "Tunde B.",
  },
  {
    ...base,
    id: "wedding-season-jewellery",
    stacking: "bigger",
    name: "Wedding season · jewellery",
    line: "Jewellery and beadwork",
    kind: "percent",
    percent: 10,
    minOrder: 15_000,
    maxOff: 8_000,
    payer: "split",
    categories: ["jewellery"],
    countries: ["ng", "uk", "us"],
    start: "2026-12-01",
    end: "2026-12-31",
    budget: 800_000,
    perBuyer: 3,
    status: "live",
    image: `${P}mod-collar.jpg`,
    spent: 736_000,
    orders: 920,
    ordersShare: "36% of jewellery orders",
    extra: 5_800_000,
    extraVs: "vs the same days in November",
    daily: WEDDING_DAILY,
    createdBy: "Tunde B.",
  },
  {
    ...base,
    id: "free-delivery-uk",
    stacking: "both",
    name: "Free delivery over £60",
    line: "UK only",
    kind: "delivery",
    minOrder: 72_000,
    payer: "fits",
    categories: ALL_CATEGORIES,
    countries: ["uk"],
    start: "2026-12-01",
    end: "2026-12-13",
    budget: 400_000,
    banner: false,
    status: "live",
    image: `${P}mod-tote.jpg`,
    spent: 152_000,
    orders: 290,
    ordersShare: "38% of UK orders",
    extra: 900_000,
    extraVs: "vs the same days in November",
    daily: [9_000, 22_000, 35_000, 47_000, 61_000, 76_000, 89_000, 103_000, 118_000, 134_000, 152_000],
    createdBy: "Amaka E.",
  },
  {
    ...base,
    id: "boxing-day-sale",
    stacking: "bigger",
    name: "Boxing Day sale",
    line: "Everything · UK, US and Canada",
    kind: "percent",
    percent: 12,
    maxOff: 12_000,
    payer: "fits",
    categories: ALL_CATEGORIES,
    countries: ABROAD,
    start: "2026-12-26",
    end: "2026-12-28",
    budget: 600_000,
    perBuyer: 1,
    status: "scheduled",
    image: `${P}aso-oke.jpg`,
    approvedBy: "Amaka E.",
    createdBy: "Tunde B.",
  },
  {
    ...base,
    id: "valentines-jewellery",
    name: "Valentine's · jewellery",
    line: "Jewellery and beadwork",
    kind: "percent",
    percent: 10,
    minOrder: 15_000,
    maxOff: 8_000,
    payer: "split",
    categories: ["jewellery"],
    countries: ["ng", "uk", "us"],
    start: "2027-02-06",
    end: "2027-02-14",
    budget: 700_000,
    perBuyer: 2,
    status: "scheduled",
    image: `${P}mod-cuffs.jpg`,
    createdBy: "Tunde B.",
  },
  {
    ...base,
    id: "mothering-sunday-uk",
    name: "Mothering Sunday · UK",
    line: "Fashion, jewellery · UK only",
    kind: "percent",
    percent: 10,
    maxOff: 10_000,
    payer: "fits",
    categories: ["fashion", "jewellery"],
    countries: ["uk"],
    start: "2027-03-06",
    end: "2027-03-14",
    budget: 0,
    status: "draft",
    step: 4,
    image: `${P}mod-aso.jpg`,
    createdBy: "Amaka E.",
  },
  ...endedPromos(),
];

function ended(id: string, name: string, line: string, kind: PromoKind, deal: Partial<Promo>, start: string, end: string, spent: number, budget: number, extra: number, newBuyers: number, image: string, more: Partial<Promo> = {}): Promo {
  return { ...base, id, name, line, kind, payer: "fits", categories: ALL_CATEGORIES, countries: ["ng", "uk", "us", "ca", "gh"], start, end, budget, status: "ended", image, spent, extra, newBuyers, orders: Math.round(spent / 1_600), extraVs: "vs the week before", ...deal, ...more };
}

function endedPromos(): Promo[] {
  return [
    ended("black-friday-weekend", "Black Friday weekend", "Everything · everywhere", "percent", { percent: 20, maxOff: 20_000 }, "2026-11-27", "2026-11-30", 1_860_000, 2_000_000, 14_200_000, 1_140, `${P}dsp-bag.jpg`, {
      extraVs: "vs the weekend before",
      newBuyersNote: "62% from the UK and US",
      cameBack: { label: "Ordered again since", value: "16%" },
      learned: ["Every ₦1 of discount brought in ₦7.60 of extra sales", "9 creators ran out of stock by Saturday — warn them earlier next time", "On-time delivery dropped to 89% the week after; plan extra courier pickups"],
      approvedBy: "Amaka E.",
    }),
    ended("thanksgiving-us", "Thanksgiving · US", "Everything · US only", "delivery", { minOrder: 60_000 }, "2026-11-25", "2026-11-26", 210_000, 300_000, 1_300_000, 96, `${P}mod-tote.jpg`, { countries: ["us"], newBuyersNote: "all in the US" }),
    ended("singles-day", "11.11 flash", "Fashion · 24 hours", "percent", { percent: 11, maxOff: 9_000 }, "2026-11-11", "2026-11-11", 380_000, 400_000, 2_600_000, 210, `${P}kaftan.jpg`, { categories: ["fashion"], approvedBy: "Amaka E." }),
    ended("crochet-creator-sale", "Crochet week", "Crochet and textiles · creator sale", "creator", { percent: 15, payer: "creator" }, "2026-11-02", "2026-11-08", 0, 0, 1_100_000, 74, `${P}mod-crochet.jpg`, { categories: ["crochet-textiles"], learned: ["38 of 54 crochet creators joined", "Buyers abroad were 70% of the extra orders"] }),
    ended("lagos-fashion-week", "Lagos Fashion Week", "Fashion · Nigeria", "percent", { percent: 10, maxOff: 8_000, payer: "split" }, "2026-10-28", "2026-11-01", 290_000, 350_000, 2_200_000, 180, `${P}mod-aso.jpg`, { categories: ["fashion"], countries: ["ng"] }),
    ended("diaspora-weekend", "Diaspora weekend", "Free delivery · UK and US", "delivery", { minOrder: 60_000 }, "2026-10-16", "2026-10-18", 340_000, 400_000, 1_900_000, 150, `${P}dsp-mules.jpg`, { countries: ["uk", "us"] }),
    ended("aso-oke-month", "Aso-oke month", "Fashion · split", "percent", { percent: 8, maxOff: 6_000, payer: "split" }, "2026-10-01", "2026-10-31", 520_000, 600_000, 3_400_000, 260, `${P}aso-oke.jpg`, { categories: ["fashion"] }),
    ended("independence-day", "Independence Day", "Everything · everywhere", "percent", { percent: 10, maxOff: 10_000 }, "2026-09-30", "2026-10-02", 640_000, 700_000, 4_800_000, 420, `${P}mod-aso.jpg`, {
      newBuyersNote: "55% from the UK",
      learned: ["The best weekend before Black Friday", "Green-and-white pieces sold out first — tell creators a month ahead"],
      approvedBy: "Amaka E.",
    }),
    ended("first-order-3k", "₦3,000 off a first order", "First order · Nigeria", "first", { amount: 3_000, minOrder: 15_000, buyers: "first" }, "2026-09-01", "2026-09-30", 610_000, 750_000, 2_400_000, 203, `${P}workshop.jpg`, { countries: ["ng"] }),
    ended("back-to-school-bags", "Back to school · bags", "Bags and footwear", "fixed", { amount: 4_000, minOrder: 30_000 }, "2026-08-31", "2026-09-06", 180_000, 250_000, 1_200_000, 66, `${P}dsp-bag.jpg`, { categories: ["bags-footwear"] }),
    ended("beauty-weekend", "Beauty weekend", "Beauty · split", "percent", { percent: 10, maxOff: 4_000, payer: "split" }, "2026-08-28", "2026-08-30", 45_000, 80_000, 320_000, 31, `${P}workshop.jpg`, { categories: ["beauty"] }),
    ended("adire10-launch", "ADIRE10 with @lagosstyleblog", "Promo code · everything", "code", { percent: 10, maxOff: 8_000, code: "ADIRE10" }, "2026-08-20", "2026-08-27", 160_000, 200_000, 1_000_000, 88, `${P}kaftan.jpg`),
    ended("free-delivery-launch", "Free delivery · launch fortnight", "Nigeria only", "delivery", { minOrder: 20_000 }, "2026-08-11", "2026-08-24", 260_000, 300_000, 1_500_000, 240, `${P}mod-tote.jpg`, { countries: ["ng"] }),
    ended("launch-week", "Launch week", "Everything · everywhere", "percent", { percent: 10, maxOff: 6_000 }, "2026-08-04", "2026-08-10", 420_000, 500_000, 2_300_000, 610, `${P}mod-collar.jpg`, {
      extraVs: "the first week, so no week before",
      newBuyersNote: "the first buyers on FITS",
      learned: ["A third of launch-week buyers have ordered again", "Most orders came from Instagram links"],
    }),
  ];
}

/** Creators in a split or creator-paid promotion, and how they answered. */
export type Answer = "in" | "out" | "none" | "some";
export const OPT_IN: { id: string; shop: string; avatar: string; pieces: number; answer: Answer; only?: number; said?: string }[] = [
  { id: "fatima-bello-beads", shop: "Fatima Bello Beads", avatar: `${P}av-fatima.jpg`, pieces: 26, answer: "in" },
  { id: "ijebu-beads", shop: "Ijebu Beads", avatar: `${P}av-ijebu.jpg`, pieces: 18, answer: "in" },
  { id: "nupe-glass", shop: "Nupe Glass", avatar: `${P}av-nupe.jpg`, pieces: 12, answer: "out", said: "My margins on glass are too thin for 5%." },
  { id: "benin-bronze-studio", shop: "Benin Bronze Studio", avatar: `${P}av-benin.jpg`, pieces: 9, answer: "none" },
  { id: "kofi-ampah-studio", shop: "Kofi Ampah Studio", avatar: `${P}av-kofi.jpg`, pieces: 4, answer: "some", only: 2 },
];
/** Totals behind the five rows above. */
export const OPT_COUNTS: Record<string, { in: number; out: number; none: number }> = {
  "valentines-jewellery": { in: 81, out: 9, none: 6 },
  "wedding-season-jewellery": { in: 84, out: 9, none: 3 },
};

export type PromoCode = { code: string; for: string; used: number; limit: number | null; gives: string; until: string | null; status: "active" | "limit" | "off"; createdBy?: string; oneUse?: boolean };
export const CODES: PromoCode[] = [
  { code: "ADIRE10", for: "@lagosstyleblog · Instagram", used: 412, limit: 1000, gives: "10% off", until: "2026-12-31", status: "active" },
  { code: "DIASPORA15", for: "London Afro-Caribbean fair", used: 318, limit: 500, gives: "15% off", until: "2026-12-31", status: "active" },
  { code: "TOLUWEDS", for: "Tolu O. · bridal stylist", used: 86, limit: 200, gives: "10% off jewellery", until: "2026-12-31", status: "active" },
  { code: "WELCOME3K", for: "First order · Nigeria", used: 388, limit: null, gives: "₦3,000 off", until: null, status: "active" },
  { code: "FREEFITS", for: "Instagram giveaway · 20 winners", used: 200, limit: 200, gives: "Free delivery", until: "2026-12-31", status: "limit" },
];

/** FREEFITS, yesterday: uses an hour from 8:00. */
export const ABUSE = {
  code: "FREEFITS",
  hours: [1, 0, 2, 3, 24, 52, 63, 34, 21],
  from: 8,
  meantFor: 20,
  newAccounts: 141,
  sameDevice: 38,
  devices: 4,
  site: "a coupon site",
};

export const GIVES = [
  { key: "percent", label: "% off" },
  { key: "amount", label: "₦ off" },
  { key: "delivery", label: "Free delivery" },
] as const;

// Dates ----------------------------------------------------------------------

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function parseDay(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}
export function isoDay(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function today() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}
export function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}
export function daysBetween(from: Date, to: Date) {
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}
export const dayMonth = (iso: string) => {
  const date = parseDay(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
};
export const weekdayDate = (iso: string) => `${DAYS[parseDay(iso).getDay()]} ${dayMonth(iso)}`;
export function spanText(start: string, end: string) {
  const from = parseDay(start);
  const to = parseDay(end);
  if (start === end) return dayMonth(start);
  if (from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear()) return `${from.getDate()}–${to.getDate()} ${MONTHS[to.getMonth()]}`;
  return `${dayMonth(start)} – ${dayMonth(end)}`;
}

// Working things out ---------------------------------------------------------

/** Percent of the price FITS gives up, before caps. */
export function fitsShare(promo: Pick<Promo, "payer">) {
  return promo.payer === "fits" ? 1 : promo.payer === "split" ? 0.5 : 0;
}

/** The discount on one order of `price`. */
export function discountOn(promo: Pick<Promo, "kind" | "percent" | "amount" | "maxOff" | "minOrder">, price: number) {
  if (price < promo.minOrder) return 0;
  if (promo.kind === "delivery") return 0;
  if (promo.kind === "fixed" || promo.kind === "first") return Math.min(promo.amount, price);
  const off = Math.round((price * promo.percent) / 100);
  return promo.maxOff ? Math.min(off, promo.maxOff) : off;
}

/** What one order looks like with the promotion on it. */
export function breakdown(promo: Pick<Promo, "kind" | "percent" | "amount" | "maxOff" | "minOrder" | "payer">, price = EXAMPLE_ORDER) {
  const discount = discountOn({ ...promo, minOrder: 0 }, price);
  const fromFits = Math.round(discount * fitsShare(promo));
  const fromCreator = discount - fromFits;
  const commission = Math.round((price * COMMISSION) / 100);
  return { price, discount, buyerPays: price - discount, fromFits, fromCreator, commission, creatorKeeps: price - fromCreator - commission, fitsKeeps: commission - fromFits };
}

/** FITS loses money on an order when its share is more than the commission. */
export function overCommission(promo: Pick<Promo, "kind" | "percent" | "amount" | "maxOff" | "minOrder" | "payer">) {
  if (promo.payer === "creator" || promo.kind === "delivery") return null;
  const order = breakdown(promo);
  if (order.fitsKeeps >= 0) return null;
  const highest = promo.payer === "split" ? COMMISSION * 2 : COMMISSION;
  return { loss: -order.fitsKeeps, highest };
}

export function reach(promo: Pick<Promo, "categories" | "countries" | "buyers">) {
  const picked = CATEGORIES.filter((category) => promo.categories.includes(category.key));
  const pieces = picked.reduce((sum, category) => sum + category.pieces, 0);
  const creators = picked.reduce((sum, category) => sum + category.creators, 0);
  const group = BUYER_GROUPS.find((item) => item.key === promo.buyers)?.share ?? 1;
  const buyers = Math.round((COUNTRIES.filter((country) => promo.countries.includes(country.key)).reduce((sum, country) => sum + country.buyers, 0) * group) / 100) * 100;
  return { pieces, creators, buyers };
}

/** Likely FITS share over the whole run, from November's orders plus the December rise. */
export function likelyCost(promo: Pick<Promo, "kind" | "percent" | "amount" | "maxOff" | "minOrder" | "payer" | "categories" | "countries" | "buyers" | "start" | "end">) {
  const days = Math.max(1, daysBetween(parseDay(promo.start), parseDay(promo.end)) + 1);
  const countryShare = COUNTRIES.filter((country) => promo.countries.includes(country.key)).reduce((sum, country) => sum + country.share, 0);
  const group = BUYER_GROUPS.find((item) => item.key === promo.buyers)?.share ?? 1;
  const minFactor = promo.minOrder >= 60_000 ? 0.3 : promo.minOrder >= 30_000 ? 0.55 : promo.minOrder >= 15_000 ? 0.78 : 1;
  const lift = parseDay(promo.start).getMonth() === 11 ? 1.12 : 1;
  let total = 0;
  for (const category of CATEGORIES.filter((item) => promo.categories.includes(item.key))) {
    const orders = category.perDay * countryShare * group * minFactor * lift * days;
    if (promo.kind === "delivery") {
      const courier = COUNTRIES.filter((country) => promo.countries.includes(country.key)).reduce((sum, country) => sum + country.delivery * country.share, 0) / (countryShare || 1);
      total += orders * courier;
    } else total += orders * discountOn({ ...promo, minOrder: 0 }, category.aov) * fitsShare(promo);
  }
  return Math.round(total / 10_000) * 10_000;
}

export function dealText(promo: Pick<Promo, "kind" | "percent" | "amount" | "minOrder" | "maxOff">) {
  const naira = (value: number) => `₦${value.toLocaleString("en-NG")}`;
  if (promo.kind === "delivery") return "Free delivery";
  const off = promo.kind === "fixed" || promo.kind === "first" ? `${naira(promo.amount)} off` : `${promo.percent}% off`;
  return off;
}

export function dealDetail(promo: Pick<Promo, "kind" | "percent" | "amount" | "minOrder" | "maxOff">) {
  const naira = (value: number) => `₦${value.toLocaleString("en-NG")}`;
  const parts = [dealText(promo)];
  if (promo.minOrder) parts.push(`orders over ${naira(promo.minOrder)}`);
  if (promo.maxOff && (promo.kind === "percent" || promo.kind === "code" || promo.kind === "creator")) parts.push(`up to ${naira(promo.maxOff)}`);
  return parts.join(" · ");
}

export const payerText = (payer: Payer) => (payer === "fits" ? "FITS" : payer === "split" ? "Split 50/50" : "The creator");

export function countryText(keys: string[]) {
  if (keys.length === COUNTRIES.length) return "Everywhere";
  const short: Record<string, string> = { ng: "Nigeria", uk: "UK", us: "US", ca: "Canada", gh: "Ghana" };
  const names = keys.map((key) => short[key] ?? key);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : (names[0] ?? "Nowhere");
}

export function categoryText(keys: string[]) {
  if (keys.length === CATEGORIES.length) return "Everything";
  return CATEGORIES.filter((category) => keys.includes(category.key))
    .map((category, index) => (index ? category.label.toLowerCase() : category.label))
    .join(", ");
}

/** True when two promotions could both apply to one order. */
export function overlaps(a: Pick<Promo, "start" | "end" | "categories" | "countries">, b: Pick<Promo, "start" | "end" | "categories" | "countries">) {
  return a.start <= b.end && b.start <= a.end && a.categories.some((key) => b.categories.includes(key)) && a.countries.some((key) => b.countries.includes(key));
}

export const EMPTY_LINE = "Since launch, Black Friday weekend and Independence Day brought the most extra sales. Buyers abroad shop most in the two weeks before Christmas.";
export const COPY_FROM = "black-friday-weekend";
