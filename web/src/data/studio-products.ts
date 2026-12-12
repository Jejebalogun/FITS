// The creator's pieces as the studio sees them: price, how they're made,
// stock, how they're doing, and where each one is (live, in review, draft…).
// What the creator changes is kept on the device and layered on top.

export type ProductStatus = "live" | "review" | "sentback" | "draft" | "paused" | "soldout";

export type Colour = {
  name: string;
  swatch: string;
  price: number;
  on: boolean;
  /** Why it's off: "Out of pearls". */
  note?: string;
  /** Ready-to-ship pieces only: how many are finished and packed. */
  stock?: number;
};

export type StudioProduct = {
  id: string;
  name: string;
  photos: string[];
  /** Naira. */
  price: number;
  /** Made to order, or finished pieces ready to ship. */
  mode: "order" | "stock";
  /** Days to make one, for made to order. */
  days?: number;
  /** Ready to ship: start taking orders to make when stock runs out. */
  makeWhenOut?: boolean;
  status: ProductStatus;
  description: string;
  colours: Colour[];
  lengths: string[];
  custom: boolean;
  shipsTo: string[];
  views: number;
  viewsChange?: string;
  saves: number;
  savesThisWeek?: number;
  orders: number;
  sold: number;
  reviews: number;
  rating?: number;
  latestReview?: { stars: number; text: string; by: string };
  since?: string;
  /** Daily views and saves for the last 30 days. */
  trend?: { views: number[]; saves: number[]; note: string };
  /** List line for the status: draft progress, review notes, why paused. */
  draft?: { progress: number; line: string };
  review?: { line: string; submittedAt?: number };
  sentBack?: { note: string; at: string; fix: "photos" | "details" };
  /** A change waiting for review while the live version stays on sale. */
  change?: { what: string; line: string; at?: number };
  paused?: { reason: string; on: string; until?: string; untilISO?: string };
  soldOut?: { since: string; asked: number };
  /** Sold in the last week, for the low-stock warning. */
  soldLastWeek?: number;
};

const beads = "/studio/beads.jpg";
const hats = "/studio/waist-beads.jpg";
const hands = "/studio/hands.jpg";

const wave = (base: number, rise: number, wobble: number) =>
  Array.from({ length: 30 }, (_, day) => Math.round(base + rise * day + wobble * Math.sin(day * 1.3) + (day % 4) * wobble * 0.3));

const NIGERIA_UK = ["Nigeria", "United Kingdom", "United States", "Ghana", "Canada"];

export const seedProducts: StudioProduct[] = [
  {
    id: "waist-beads",
    name: "Waist beads, custom length",
    photos: [hands, hats],
    price: 7500,
    mode: "order",
    days: 2,
    status: "live",
    description: "Glass waist beads strung to your waist measurement, with a tie or clasp.",
    colours: [{ name: "Mixed glass", swatch: "#C9962E", price: 7500, on: true }],
    lengths: [],
    custom: true,
    shipsTo: NIGERIA_UK,
    views: 3020,
    saves: 210,
    orders: 48,
    sold: 48,
    reviews: 31,
    rating: 4.9,
    since: "3 Mar",
  },
  {
    id: "stacking-cuffs",
    name: "Stacking cuffs, set of 3",
    photos: [hands, beads],
    price: 36000,
    mode: "order",
    days: 3,
    status: "live",
    description: "Three beaded cuffs to wear together or apart.",
    colours: [{ name: "Coral", swatch: "#D9583B", price: 36000, on: true }],
    lengths: ["S", "M", "L"],
    custom: false,
    shipsTo: NIGERIA_UK,
    views: 2310,
    saves: 140,
    orders: 21,
    sold: 21,
    reviews: 18,
    rating: 5,
    since: "18 May",
  },
  {
    id: "coral-collar",
    name: "Coral and brass collar",
    photos: [beads, hats, hands],
    price: 84000,
    mode: "order",
    days: 6,
    status: "live",
    description: "Hand-strung coral and brass, finished with a brass hook clasp. Made to order in Kano in 6 days.",
    colours: [
      { name: "Coral and brass", swatch: "#D9583B", price: 84000, on: true },
      { name: "Malachite and brass", swatch: "#1F4A3A", price: 92000, on: true },
      { name: "Pearl and brass", swatch: "#E8DCC8", price: 84000, on: false, note: "Out of pearls" },
    ],
    lengths: ["36 cm", "40 cm", "45 cm"],
    custom: true,
    shipsTo: NIGERIA_UK,
    views: 1240,
    viewsChange: "+18% on September",
    saves: 86,
    savesThisWeek: 6,
    orders: 12,
    sold: 12,
    reviews: 8,
    rating: 4.9,
    latestReview: { stars: 5, text: "Absolutely stunning, and Fatima changed the clasp for me without any fuss.", by: "Ifeoluwa O. · London" },
    since: "12 Aug",
    trend: {
      views: wave(28, 1.1, 6),
      saves: wave(2, 0.08, 1),
      note: "Most views come from the UK (41%), Lagos (22%) and the “Wedding jewellery” search.",
    },
    change: { what: "new photos", line: "You changed the cover photo. Buyers see the old photo until the new one is approved." },
  },
  {
    id: "brass-cuff",
    name: "Brass and bead cuff, pair",
    photos: [hats, hands],
    price: 24000,
    mode: "order",
    days: 4,
    status: "live",
    description: "A pair of brass cuffs wrapped in seed beads.",
    colours: [{ name: "Brass", swatch: "#B8862E", price: 24000, on: true }],
    lengths: ["One size"],
    custom: false,
    shipsTo: NIGERIA_UK,
    views: 860,
    saves: 41,
    orders: 9,
    sold: 9,
    reviews: 9,
    rating: 4.8,
    since: "2 Sep",
  },
  {
    id: "coral-short",
    name: "Coral collar, short",
    photos: [beads, hands],
    price: 42000,
    mode: "order",
    days: 5,
    status: "live",
    description: "A shorter coral and brass collar that sits at the base of the neck. Made to order in Kano.",
    colours: [{ name: "Coral and brass", swatch: "#D9583B", price: 42000, on: true }],
    lengths: ["One size"],
    custom: false,
    shipsTo: NIGERIA_UK,
    views: 540,
    saves: 22,
    orders: 6,
    sold: 6,
    reviews: 6,
    rating: 3.7,
    latestReview: { stars: 2, text: "Beautiful beads but the clasp broke on the second day.", by: "Tolu A. · Lagos" },
    since: "20 Aug",
  },
  {
    id: "coral-earrings",
    name: "Coral drop earrings",
    photos: [beads, hats],
    price: 20000,
    mode: "stock",
    makeWhenOut: false,
    status: "live",
    description: "Coral drops on brass hooks. Finished and ready to ship.",
    colours: [
      { name: "Coral and brass", swatch: "#D9583B", price: 20000, on: true, stock: 3 },
      { name: "Malachite and brass", swatch: "#1F4A3A", price: 20000, on: true, stock: 0 },
      { name: "Pearl and brass", swatch: "#E8DCC8", price: 20000, on: true, stock: 0 },
    ],
    lengths: [],
    custom: false,
    shipsTo: NIGERIA_UK,
    views: 540,
    saves: 22,
    orders: 6,
    sold: 6,
    soldLastWeek: 4,
    reviews: 5,
    rating: 4.6,
    since: "20 Sep",
  },
  {
    id: "brass-hoops",
    name: "Brass hoop earrings",
    photos: [hats],
    price: 10500,
    mode: "stock",
    makeWhenOut: false,
    status: "soldout",
    description: "Hammered brass hoops, light enough for all day.",
    colours: [{ name: "Brass", swatch: "#B8862E", price: 10500, on: true, stock: 0 }],
    lengths: [],
    custom: false,
    shipsTo: NIGERIA_UK,
    views: 410,
    saves: 18,
    orders: 14,
    sold: 14,
    reviews: 7,
    rating: 4.6,
    since: "1 Jul",
    soldOut: { since: "Sun 2 Nov", asked: 9 },
  },
  {
    id: "coral-layered",
    name: "Coral layered necklace",
    photos: [beads],
    price: 68000,
    mode: "order",
    days: 7,
    status: "paused",
    description: "Five strands of coral, graduated in length.",
    colours: [{ name: "Coral", swatch: "#D9583B", price: 68000, on: true }],
    lengths: ["45 cm"],
    custom: false,
    shipsTo: NIGERIA_UK,
    views: 320,
    saves: 31,
    orders: 4,
    sold: 4,
    reviews: 2,
    rating: 5,
    since: "6 Jun",
    paused: { reason: "Out of coral beads", on: "24 Oct" },
  },
  {
    id: "brass-twist",
    name: "Brass collar, twisted",
    photos: [hats, beads, hands],
    price: 30000,
    mode: "order",
    days: 5,
    status: "review",
    description: "Twisted brass wire collar with a single coral bead.",
    colours: [{ name: "Brass", swatch: "#B8862E", price: 30000, on: true }],
    lengths: ["40 cm"],
    custom: false,
    shipsTo: NIGERIA_UK,
    views: 0,
    saves: 0,
    orders: 0,
    sold: 0,
    reviews: 0,
    review: { line: "We're checking it's handmade, the photos are clear and the category is right. Usually done within 6 hours." },
  },
  {
    id: "beaded-anklet",
    name: "Beaded anklet, pair",
    photos: [hands, hats, beads],
    price: 9000,
    mode: "order",
    days: 2,
    status: "sentback",
    description: "Two anklets in glass seed beads.",
    colours: [{ name: "Mixed glass", swatch: "#C9962E", price: 9000, on: true }],
    lengths: ["One size"],
    custom: false,
    shipsTo: NIGERIA_UK,
    views: 0,
    saves: 0,
    orders: 0,
    sold: 0,
    reviews: 0,
    sentBack: {
      note: "The cover photo is too dark to see the bead colours. Try daylight, on a plain background.",
      at: "today 09:12",
      fix: "photos",
    },
  },
  {
    id: "coral-choker",
    name: "Coral choker, short",
    photos: [],
    price: 0,
    mode: "order",
    status: "draft",
    description: "",
    colours: [],
    lengths: [],
    custom: false,
    shipsTo: ["Nigeria"],
    views: 0,
    saves: 0,
    orders: 0,
    sold: 0,
    reviews: 0,
    draft: { progress: 20, line: "No photos yet · started on your phone, Tue 4 Nov" },
  },
  {
    id: "bridal-set",
    name: "Bridal bead set, 5 pieces",
    photos: [hands, beads, hats],
    price: 145000,
    mode: "order",
    status: "draft",
    description: "Collar, earrings, cuffs and a hair piece in matching coral.",
    colours: [{ name: "Coral and gold", swatch: "#D9583B", price: 145000, on: true }],
    lengths: ["Custom"],
    custom: true,
    shipsTo: NIGERIA_UK,
    views: 0,
    saves: 0,
    orders: 0,
    sold: 0,
    reviews: 0,
    draft: { progress: 80, line: "Only the making time is missing · last edited yesterday" },
  },
];

export function productsFor(email: string): StudioProduct[] {
  return email === "fatimabello@gmail.com" ? seedProducts : [];
}

export const PAUSE_REASONS = ["Out of materials", "Too many orders", "Changing the design", "Seasonal", "Other"];

export const SWATCHES = ["#D9583B", "#1F4A3A", "#E8DCC8", "#B8862E", "#2E3F66", "#6E2434", "#111111"];

export const COUNTRIES = ["Nigeria", "United Kingdom", "United States", "Ghana", "Canada"];

/** Days in transit after making, for the "arrives in" line. */
export const TRANSIT = { min: 6, max: 10 };

export const NAIRA_PER_GBP = 2049;

/** Ready-to-ship stock across colours that are on. */
export function stockOf(product: StudioProduct) {
  return product.colours.filter((colour) => colour.on).reduce((sum, colour) => sum + (colour.stock ?? 0), 0);
}

/** What's still missing before a piece can go for review. */
export function missingFor(product: StudioProduct) {
  const missing: string[] = [];
  if (product.photos.length < 3) missing.push(`${3 - product.photos.length} more ${product.photos.length === 2 ? "photo" : "photos"}`);
  if (!product.name.trim()) missing.push("a title");
  if (!product.description.trim()) missing.push("a description");
  if (!product.price) missing.push("a price");
  if (product.mode === "order" && !product.days) missing.push("the making time");
  return missing;
}
