// What buyers said about the shop, as the studio sees it. The list holds the
// most recent reviews; the summary is the shop's whole history, as the server
// would send it. Replies, reports and featured photos are kept on the device.

const beads = "/studio/beads.jpg";
const hats = "/studio/waist-beads.jpg";
const hands = "/studio/hands.jpg";

/** The studio's "today" for these reviews, so "needs a reply" stays stable. */
export const REVIEWS_TODAY = "2026-11-10";

export type Parts = { described?: number; onTime?: number; communication?: number };

export type StudioReview = {
  id: string;
  /** As buyers see it: first name and initial. */
  name: string;
  first: string;
  city: string;
  /** Product id. */
  piece: string;
  stars: number;
  parts?: Parts;
  text: string;
  /** "Sun 9 Nov" */
  date: string;
  iso: string;
  photos?: string[];
  reply?: { text: string; date: string };
  /** One of its photos already shows on the shop. */
  featured?: boolean;
  order?: string;
  /** Reported before this visit, still being checked. */
  reported?: { when: string; reason: string };
  /** What FITS decides if it's reported. */
  verdict?: "kept" | "removed" | "partHidden";
  /** Already decided: part of it was about delivery and is hidden. */
  hiddenPart?: boolean;
  /** Left out of the on-time score. */
  notCountedOnTime?: boolean;
  /** Only appears when something happens on this device. */
  later?: boolean;
  /** The buyer's change of mind, applied when it arrives. */
  update?: { stars: number; text: string };
};

export const seedReviews: StudioReview[] = [
  {
    id: "tolu",
    name: "Tolu A.",
    first: "Tolu",
    city: "Lagos",
    piece: "coral-short",
    stars: 2,
    parts: { described: 3, onTime: 4, communication: 4 },
    text: "Beautiful beads but the clasp broke on the second day. Fatima did replace it and refund some money, which was fair, but I was disappointed.",
    date: "Sun 9 Nov",
    iso: "2026-11-09",
    order: "FT-20198",
    verdict: "kept",
    update: { stars: 4, text: "Updating this — the replacement clasp is solid and Fatima kept me posted the whole way. Lovely to deal with." },
  },
  {
    id: "amara",
    name: "Amara O.",
    first: "Amara",
    city: "Lagos",
    piece: "brass-cuff",
    stars: 5,
    text: "Heavy, solid brass and the beads are perfect. Arrived quicker than I expected.",
    date: "Sat 8 Nov",
    iso: "2026-11-08",
    photos: [hats],
  },
  {
    id: "yemi",
    name: "Yemi T.",
    first: "Yemi",
    city: "Ibadan",
    piece: "brass-cuff",
    stars: 1,
    text: "Never ordered from here but heard bad things about this seller, avoid.",
    date: "Sat 8 Nov",
    iso: "2026-11-08",
    reported: { when: "Sun 9 Nov, 16:02", reason: "Not a real buyer" },
    verdict: "removed",
  },
  {
    id: "ngozi",
    name: "Ngozi E.",
    first: "Ngozi",
    city: "Enugu",
    piece: "stacking-cuffs",
    stars: 5,
    parts: { described: 5, onTime: 5, communication: 5 },
    text: "Second order from Fatima and just as good. Packed beautifully.",
    date: "Fri 7 Nov",
    iso: "2026-11-07",
    photos: [hands],
  },
  {
    id: "halima",
    name: "Halima M.",
    first: "Halima",
    city: "Abuja",
    piece: "waist-beads",
    stars: 4,
    parts: { onTime: 3 },
    text: "Lovely and the length is perfect. Took a few days longer than planned but she told me early.",
    date: "Fri 7 Nov",
    iso: "2026-11-07",
    reply: { text: "Thank you for being so patient, Halima — and for the lovely words.", date: "Fri 7 Nov" },
  },
  {
    id: "ifeoluwa",
    name: "Ifeoluwa O.",
    first: "Ifeoluwa",
    city: "London, UK",
    piece: "coral-collar",
    stars: 5,
    parts: { described: 5, onTime: 5, communication: 5 },
    text: "Absolutely stunning, and Fatima changed the clasp for me without any fuss. The progress photos made the wait exciting. My sister wore it at her wedding!",
    date: "Wed 5 Nov",
    iso: "2026-11-05",
    photos: [beads, hats],
    featured: true,
    reply: { text: "Thank you so much! It was a joy to make — congratulations to your sister! 💛", date: "Wed 5 Nov" },
  },
  {
    id: "kemi",
    name: "Kemi A.",
    first: "Kemi",
    city: "Ibadan",
    piece: "coral-earrings",
    stars: 3,
    text: "The earrings are gorgeous.",
    date: "Mon 3 Nov",
    iso: "2026-11-03",
    hiddenPart: true,
    notCountedOnTime: true,
    reported: { when: "Mon 3 Nov, 19:20", reason: "About something FITS controls" },
  },
  {
    id: "aisha",
    name: "Aisha B.",
    first: "Aisha",
    city: "Kano",
    piece: "waist-beads",
    stars: 5,
    parts: { described: 5, onTime: 5, communication: 5 },
    text: "Bright colours and the knots are tidy. Would buy again.",
    date: "Wed 29 Oct",
    iso: "2026-10-29",
    photos: [beads],
    reply: { text: "Thank you Aisha! Enjoy them.", date: "Wed 29 Oct" },
  },
  {
    id: "funmi",
    name: "Funmi B.",
    first: "Funmi",
    city: "Lagos",
    piece: "coral-short",
    stars: 3,
    parts: { described: 2, onTime: 5, communication: 5 },
    text: "Pretty colours but smaller than I expected, and the clasp came loose after a week.",
    date: "Sun 26 Oct",
    iso: "2026-10-26",
    reply: { text: "I'm sorry, Funmi — I've added the exact length to the listing and sent you a new clasp.", date: "Sun 26 Oct" },
  },
  {
    id: "chioma",
    name: "Chioma O.",
    first: "Chioma",
    city: "Port Harcourt",
    piece: "coral-collar",
    stars: 5,
    parts: { described: 5, onTime: 4, communication: 5 },
    text: "Heavier and richer in colour than the photos. Arrived a day after the date but she told me in advance.",
    date: "Tue 21 Oct",
    iso: "2026-10-21",
  },
  {
    id: "zainab",
    name: "Zainab M.",
    first: "Zainab",
    city: "Kaduna",
    piece: "brass-cuff",
    stars: 4,
    parts: { described: 4, onTime: 5, communication: 5 },
    text: "Lovely work. The clasp is a bit stiff at first but loosens up.",
    date: "Mon 20 Oct",
    iso: "2026-10-20",
    reply: { text: "Thank you Zainab — it softens with wear, and I'm happy to adjust it if not.", date: "Mon 20 Oct" },
  },
  {
    id: "halima-new",
    name: "Halima M.",
    first: "Halima",
    city: "Abuja",
    piece: "waist-beads",
    stars: 5,
    parts: { described: 5, onTime: 5, communication: 5 },
    text: "Worth the extra few days. The cord is so much stronger than my old ones — thank you for telling me honestly when it needed redoing.",
    date: "Just now",
    iso: "2026-11-10",
    photos: [hands],
    order: "FT-20366",
    later: true,
  },
];

/** The shop's whole history. The design's star bars are kept as drawn. */
export type ReviewSummary = {
  average: number;
  count: number;
  described: number;
  onTime: number;
  communication: number;
  buyAgain: number;
  withPhotos: number;
  /** 5★ down to 1★. */
  bars: [number, number, number, number, number];
  topRated: boolean;
};

const fatimaSummary: ReviewSummary = {
  average: 4.88,
  count: 86,
  described: 4.9,
  onTime: 4.8,
  communication: 5,
  buyAgain: 98,
  withPhotos: 24,
  bars: [76, 6, 2, 1, 1],
  topRated: true,
};

/** What buyers say most, for pieces worth a look. */
export const PIECE_THEMES: Record<string, { parts: Parts; themes: { text: string; count: number; good: boolean }[]; mentions: string }> = {
  "coral-short": {
    parts: { described: 3.3, onTime: 4.5, communication: 4.8 },
    themes: [
      { text: "clasp broke", count: 3, good: false },
      { text: "beautiful colour", count: 5, good: true },
      { text: "smaller than expected", count: 2, good: false },
    ],
    mentions: "Three of the reviews mention the clasp.",
  },
};

export const REPORT_REASONS = [
  { id: "other", label: "It's about a different shop or product" },
  { id: "personal", label: "It includes personal details or abuse", sub: "Phone numbers, addresses, insults" },
  { id: "fits", label: "It's about something FITS controls", sub: "Courier delays, customs, website problems" },
  { id: "fake", label: "It's fake or a competitor", sub: "Tell us why you think so" },
] as const;

export const QUICK_REPLIES = [
  { id: "thanks", label: "Thank you!", text: (first: string) => `Thank you ${first}! It means a lot that you took the time to write this.` },
  { id: "sorry", label: "Sorry about this", text: (first: string) => `I'm really sorry about this, ${first}.` },
  { id: "done", label: "Here's what I've done", text: () => "Here's what I've done since:" },
  { id: "safe", label: "Glad it arrived safely", text: (first: string) => `So glad it arrived safely, ${first} — enjoy wearing it!` },
] as const;

export const MAX_REPLY = 500;
/** Replies can be changed or deleted for this long after posting. */
export const REPLY_WINDOW = 24 * 60 * 60 * 1000;
/** Stand-in for the review team: reports sent from this device are decided after this long. */
export const REPORT_DECIDED_AFTER = 45_000;

/** Phone numbers, which can't go in a public reply. */
export const PHONE = /(?:\+?234[\s-]?|0)[789]\d{2}[\s-]?\d{3}[\s-]?\d{4}|\b\d(?:[\s-]?\d){9,}\b/;

export function reviewsFor(email: string): StudioReview[] {
  return email === "fatimabello@gmail.com" ? seedReviews : [];
}

export function summaryFor(email: string): ReviewSummary | null {
  return email === "fatimabello@gmail.com" ? fatimaSummary : null;
}
