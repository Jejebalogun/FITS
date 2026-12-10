// What the studio dashboard shows: figures, orders that need the creator, best
// sellers, reviews and notifications. Shaped like the API response the real
// dashboard will read, one per shop.

export type RangeId = "today" | "7d" | "30d" | "90d" | "year";

export const RANGES: { id: RangeId; label: string; before: string }[] = [
  { id: "today", label: "Today", before: "yesterday" },
  { id: "7d", label: "Last 7 days", before: "the 7 days before" },
  { id: "30d", label: "Last 30 days", before: "the 30 days before" },
  { id: "90d", label: "Last 90 days", before: "the 90 days before" },
  { id: "year", label: "This year", before: "last year" },
];

export type RangeFigures = {
  /** Naira. */
  sales: number;
  /** Percent against the period before. */
  change: number;
  bars: number[];
  /** First, middle and last axis labels; the last bar is always the current one. */
  axis: [string, string, string];
  orders: number;
  ordersChange: string;
  views: number;
  viewsNote: string;
};

/** A piece on the dashboard: a photo where we have one, a colour tile otherwise. */
export type Piece = { name: string; image?: string; tone?: string };

export type OrderStatus = "accept" | "making" | "late" | "ready";

export type DashOrder = {
  id: string;
  piece: Piece;
  buyer: string;
  city: string;
  status: OrderStatus;
  /** Right-hand column: time left, ship-by or the next thing to do. */
  due: string;
  urgent?: boolean;
};

export type NeedCard = {
  eyebrow: string;
  title: string;
  body: string;
  action: string;
  href: string;
  urgent?: boolean;
};

export type NoticeKind = "orders" | "money" | "reviews" | "shop";

export type Notice = {
  id: string;
  kind: NoticeKind;
  icon: "new" | "problem" | "payout" | "pending" | "message" | "review" | "post" | "stock";
  title: string;
  body: string;
  /** Shorter line for the header dropdown, where space is tight. */
  short?: string;
  when: string;
  /** Heading it sits under on the notifications page. */
  group: "Today" | "Yesterday" | "Earlier";
  unread: boolean;
  href: string;
  /** The one thing to do about it, shown while unread. */
  action?: string;
};

export type ShopDashboard = {
  available: number;
  pending: number;
  ranges: Record<RangeId, RangeFigures>;
  needs: NeedCard[];
  urgentNeeds: NeedCard[];
  orders: DashOrder[];
  urgentOrders: DashOrder[];
  /** For the paused shop: work already placed that still needs finishing. */
  stillToFinish: NeedCard[];
  paused: { until: number; savedThisWeek: number; newFollowers: number };
  bestSellers: { piece: Piece; sold: number; revenue: number }[];
  rating: { average: number; count: number };
  reviews: { name: string; city: string; stars: number; text: string }[];
  /** Live pieces for the just-opened shop. */
  live: { piece: Piece; price: number; views: number }[];
  drafts: number;
  unreadMessages: number;
  /** Shop views since going live, for the just-opened shop. */
  firstDayViews: number;
  notices: Notice[];
};

const DAY = 24 * 60 * 60 * 1000;

const collar: Piece = { name: "Coral and brass collar", image: "/studio/beads.jpg" };
const cuffs: Piece = { name: "Stacking cuffs, set of 3", image: "/studio/hands.jpg" };
const waist: Piece = { name: "Glass waist beads, custom length", image: "/studio/waist-beads.jpg" };
const bridal: Piece = { name: "Bridal bead set", image: "/studio/beads.jpg" };

const fatima: ShopDashboard = {
  available: 318400,
  pending: 96000,
  ranges: {
    today: {
      sales: 24000,
      change: 9,
      bars: [0, 0, 0, 6, 0, 12, 0, 0, 18, 0, 0, 24],
      axis: ["7am", "1pm", "Now"],
      orders: 1,
      ordersChange: "same as yesterday",
      views: 96,
      viewsNote: "38% from the feed",
    },
    "7d": {
      sales: 132000,
      change: 14,
      bars: [14, 22, 9, 31, 18, 24, 36],
      axis: ["Fri", "Mon", "Today"],
      orders: 4,
      ordersChange: "+1 on last week",
      views: 610,
      viewsNote: "44% from the feed",
    },
    "30d": {
      sales: 486500,
      change: 22,
      bars: [21, 27, 17, 33, 26, 37, 30, 40, 19, 45, 35, 31, 38, 50],
      axis: ["7 Oct", "21 Oct", "Today"],
      orders: 14,
      ordersChange: "+3 on last month",
      views: 2180,
      viewsNote: "41% from the feed",
    },
    "90d": {
      sales: 1214000,
      change: 31,
      bars: [62, 70, 55, 81, 77, 90, 84, 102, 96, 110, 104, 121, 128],
      axis: ["Aug", "Sep", "This week"],
      orders: 37,
      ordersChange: "+11 on the 90 days before",
      views: 5940,
      viewsNote: "39% from the feed",
    },
    year: {
      sales: 3420000,
      change: 48,
      bars: [120, 140, 165, 150, 210, 240, 230, 280, 310, 360, 390],
      axis: ["Jan", "Jun", "Nov"],
      orders: 102,
      ordersChange: "+33 on last year",
      views: 18400,
      viewsNote: "36% from the feed",
    },
  },
  needs: [
    {
      eyebrow: "2 new orders",
      title: "Accept within 48 hours",
      body: "Glass waist beads for Amara and stacking cuffs for Kemi.",
      action: "Review orders",
      href: "/studio/orders",
    },
    {
      eyebrow: "Ship by Saturday",
      title: "1 order to send",
      body: "Coral collar for Ifeoluwa, London. FITS books the courier.",
      action: "Book pickup",
      href: "/studio/orders",
    },
    {
      eyebrow: "3 unread",
      title: "Messages from buyers",
      body: "Amara asked about the length of the waist beads.",
      action: "Reply",
      href: "/studio/messages",
    },
  ],
  urgentNeeds: [
    {
      eyebrow: "Auto-cancels in 3 hours",
      title: "Accept Amara's order",
      body: "Glass waist beads, custom length · £24. If you don't answer, Amara is refunded.",
      action: "Accept or decline",
      href: "/studio/orders",
      urgent: true,
    },
    {
      eyebrow: "Case · reply by Sat",
      title: "Kemi reported a problem",
      body: "“One cuff arrived with a loose clasp” — 2 photos attached.",
      action: "Open the case",
      href: "/studio/orders",
      urgent: true,
    },
    {
      eyebrow: "2 days late",
      title: "Coral collar for Ifeoluwa",
      body: "Promised Sat 1 Nov. Send Ifeoluwa a new date so the order isn't cancelled.",
      action: "Send a new date",
      href: "/studio/orders",
      urgent: true,
    },
  ],
  orders: [
    { id: "FT-2041", piece: waist, buyer: "Amara", city: "London", status: "accept", due: "41h left" },
    { id: "FT-2040", piece: cuffs, buyer: "Kemi", city: "Houston", status: "accept", due: "30h left" },
    { id: "FT-2033", piece: collar, buyer: "Ifeoluwa", city: "London", status: "making", due: "Ship by Sat" },
    { id: "FT-2029", piece: bridal, buyer: "Tolu", city: "Lagos", status: "ready", due: "Book pickup" },
  ],
  urgentOrders: [
    { id: "FT-2041", piece: waist, buyer: "Amara", city: "London", status: "accept", due: "3h left", urgent: true },
    { id: "FT-2040", piece: cuffs, buyer: "Kemi", city: "Houston", status: "accept", due: "30h left" },
    { id: "FT-2033", piece: collar, buyer: "Ifeoluwa", city: "London", status: "late", due: "2 days over", urgent: true },
    { id: "FT-2029", piece: bridal, buyer: "Tolu", city: "Lagos", status: "ready", due: "Book pickup" },
  ],
  stillToFinish: [
    {
      eyebrow: "Ship by Saturday",
      title: "Coral collar for Ifeoluwa",
      body: "London · FITS books the courier.",
      action: "Book pickup",
      href: "/studio/orders",
    },
    {
      eyebrow: "Making · due 14 Nov",
      title: "Bridal bead set for Tolu",
      body: "Lagos · you sent a progress photo on Mon.",
      action: "Open order",
      href: "/studio/orders",
    },
    {
      eyebrow: "New orders",
      title: "None while paused",
      body: "Buyers can follow you and save pieces until you're back.",
      action: "Change dates",
      href: "/studio/settings",
    },
  ],
  paused: { until: 14 * DAY, savedThisWeek: 47, newFollowers: 12 },
  bestSellers: [
    { piece: collar, sold: 9, revenue: 342000 },
    { piece: cuffs, sold: 6, revenue: 108000 },
    { piece: { ...waist, name: "Glass waist beads" }, sold: 4, revenue: 36000 },
  ],
  rating: { average: 4.9, count: 86 },
  reviews: [
    { name: "Ifeoluwa", city: "London", stars: 5, text: "Even more beautiful in person. Fatima sent photos as she strung it." },
    { name: "Kemi", city: "Houston", stars: 4, text: "Lovely work, took a week longer than quoted." },
  ],
  live: [
    { piece: collar, price: 85000, views: 21 },
    { piece: cuffs, price: 18000, views: 15 },
  ],
  drafts: 2,
  unreadMessages: 3,
  firstDayViews: 36,
  notices: [
    {
      id: "n1",
      kind: "orders",
      icon: "new",
      title: "New order from Amara, London",
      body: "Glass waist beads, custom length · £24 · 41 hours to accept",
      short: "Glass waist beads, custom · 41h to accept",
      when: "8 min",
      group: "Today",
      unread: true,
      href: "/studio/orders",
      action: "Review",
    },
    {
      id: "n2",
      kind: "orders",
      icon: "problem",
      title: "Kemi reported a problem",
      body: "Stacking cuffs · “one clasp arrived loose” · reply by Sat 8 Nov",
      short: "Stacking cuffs · reply by Sat 8 Nov",
      when: "1 h",
      group: "Today",
      unread: true,
      href: "/studio/orders",
      action: "Open case",
    },
    {
      id: "n3",
      kind: "money",
      icon: "payout",
      title: "Payout sent — ₦72,450",
      body: "To GTBank ••21 · for the bridal set, order FT-20322",
      short: "To GTBank ••21 · for the bridal set",
      when: "3 h",
      group: "Today",
      unread: true,
      href: "/studio/earnings",
      action: "View",
    },
    {
      id: "n4",
      kind: "orders",
      icon: "message",
      title: "Ifeoluwa sent a photo",
      body: "“Could the drops hang like this one?”",
      when: "4 h",
      group: "Today",
      unread: true,
      href: "/studio/messages?c=ifeoluwa",
      action: "Reply",
    },
    {
      id: "n5",
      kind: "reviews",
      icon: "review",
      title: "New 5★ review from Ifeoluwa",
      body: "“Even more beautiful in person…”",
      when: "Wed",
      group: "Yesterday",
      unread: true,
      href: "/studio/reviews/ifeoluwa",
    },
    {
      id: "n6",
      kind: "shop",
      icon: "post",
      title: "Your post is live",
      body: "“Stringing coral for a bride” · 1,240 views so far",
      short: "“Stringing coral for a bride” · 1,240 views",
      when: "Wed",
      group: "Yesterday",
      unread: false,
      href: "/studio/posts",
    },
    {
      id: "n7",
      kind: "shop",
      icon: "stock",
      title: "Coral collar is back in stock",
      body: "You set 3 more as available",
      when: "3 Nov",
      group: "Earlier",
      unread: false,
      href: "/studio/products",
    },
    {
      id: "n8",
      kind: "money",
      icon: "payout",
      title: "Payout sent — ₦156,000",
      body: "To GTBank ••21 · 2 orders",
      when: "30 Oct",
      group: "Earlier",
      unread: false,
      href: "/studio/earnings",
    },
    {
      id: "n9",
      kind: "money",
      icon: "pending",
      title: "₦96,000 is pending",
      body: "Released as Ifeoluwa and Tolu confirm delivery",
      when: "29 Oct",
      group: "Earlier",
      unread: false,
      href: "/studio/earnings",
    },
    {
      id: "n10",
      kind: "money",
      icon: "payout",
      title: "Payout sent — ₦18,400",
      body: "To GTBank ••21 · stacking cuffs",
      when: "27 Oct",
      group: "Earlier",
      unread: false,
      href: "/studio/earnings",
    },
  ],
};

// A shop that opened today: the same shape with almost nothing in it.
const tunde: ShopDashboard = {
  ...fatima,
  available: 0,
  pending: 0,
  needs: [],
  urgentNeeds: [],
  orders: [],
  urgentOrders: [],
  bestSellers: [],
  reviews: [],
  rating: { average: 0, count: 0 },
  live: [
    { piece: { name: "Indigo adire kaftan", tone: "bg-[#1C2A4A]" }, price: 62000, views: 9 },
    { piece: { name: "Adire cushion covers, pair", tone: "bg-[#2E3F66]" }, price: 24000, views: 4 },
  ],
  drafts: 1,
  unreadMessages: 0,
  firstDayViews: 13,
  notices: [],
};

const dashboards: Record<string, ShopDashboard> = {
  "fatimabello@gmail.com": fatima,
  "tunde.adeyemi@gmail.com": tunde,
};

export function getDashboard(email: string) {
  return dashboards[email.trim().toLowerCase()];
}
