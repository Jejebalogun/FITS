// FITS operations (ops.fits.ng): the team's accounts, the four queues, the
// day's figures and what search can find. Shaped like the API responses the
// real ops tools will read; sign-in rules here are stand-ins until then.

import { seedOrders } from "@/data/studio-orders";

export type OpsRole = "Support" | "Verification" | "Moderation" | "Disputes" | "Logistics" | "Finance lead" | "Ops lead" | "Admin";

export type OpsAccount = {
  email: string;
  password: string;
  name: string;
  /** Shown under the name in the header. */
  roles: OpsRole[];
  shiftUntil: string;
  avatarTone: string;
};

export const OPS_ACCOUNTS: OpsAccount[] = [
  { email: "chidinma.okafor@fits.ng", password: "opsqueue26", name: "Chidinma Okafor", roles: ["Verification", "Moderation"], shiftUntil: "17:00", avatarTone: "bg-sage" },
  { email: "tunde.bakare@fits.ng", password: "opslead26", name: "Tunde Bakare", roles: ["Ops lead", "Logistics"], shiftUntil: "18:00", avatarTone: "bg-clay-soft" },
  { email: "amaka.eze@fits.ng", password: "opsadmin26", name: "Amaka Eze", roles: ["Admin"], shiftUntil: "16:00", avatarTone: "bg-sage" },
];

export const OPS_DOMAIN = "@fits.ng";
/** Stand-in for the authenticator app's current code, and one backup code. */
export const OPS_CODE = "246810";
export const OPS_BACKUP = "7KQ2-M4XP";
/** Wrong passwords and codes together before the account locks. */
export const OPS_TRIES = 5;
/** Idle time before sign-out, on a shared computer and on a trusted one. */
export const IDLE_SHARED = 30 * 60_000;
export const IDLE_TRUSTED = 12 * 60 * 60_000;
/** Stand-in for an admin unlocking the account after a request. */
export const UNLOCK_AFTER = 30_000;

export function findOpsAccount(email: string) {
  return OPS_ACCOUNTS.find((account) => account.email === email.trim().toLowerCase());
}

export const firstName = (account: OpsAccount) => account.name.split(" ")[0];
export const shortName = (account: OpsAccount) => {
  const [first, last] = account.name.split(" ");
  return `${first} ${last?.charAt(0) ?? ""}.`;
};

/** Who is asked to unlock a locked account. */
export const UNLOCKERS = [
  { name: "Tunde Bakare", role: "Ops lead" },
  { name: "Amaka Eze", role: "Admin" },
];

// --- Queues -----------------------------------------------------------------

export type QueueId = "verification" | "moderation" | "disputes" | "delivery";

export type Queue = {
  id: QueueId;
  title: string;
  nav: string;
  sla: string;
  count: number;
  /** "waiting", "products and posts"… */
  noun: string;
  extra?: string;
  oldest: string;
  oldestLate?: boolean;
  owner: string;
  /** Within, close to and over the SLA, as shares of the bar. */
  split: [number, number, number];
  /** Needs attention: the card is outlined and its button filled. */
  hot?: boolean;
  action: string;
  href: string;
};

const QUEUES: Queue[] = [
  { id: "verification", title: "Creator verification", nav: "Verification", sla: "SLA 24h", count: 34, noun: "waiting", extra: "9 due today", oldest: "3d 4h", owner: "4 with you", split: [60, 25, 15], action: "Open queue", href: "/admin/verification" },
  { id: "moderation", title: "Moderation", nav: "Moderation", sla: "SLA 6h", count: 128, noun: "products and posts", oldest: "5h 10m", owner: "12 with you", split: [80, 20, 0], action: "Open queue", href: "/admin/moderation" },
  { id: "disputes", title: "Disputes", nav: "Disputes", sla: "SLA 48h", count: 7, noun: "open", extra: "3 escalated", oldest: "41h", oldestLate: true, owner: "1 with you", split: [40, 30, 30], hot: true, action: "Open queue", href: "/admin/disputes" },
  { id: "delivery", title: "Delivery windows", nav: "Delivery windows", sla: "SLA —", count: 12, noun: "orders at risk of being late", oldest: "due today", oldestLate: true, owner: "unassigned", split: [0, 70, 30], hot: true, action: "Review", href: "/admin/delivery" },
];

export type DashboardDemo = "normal" | "sla" | "clear";

export function queuesFor(demo: DashboardDemo): Queue[] {
  if (demo === "clear")
    return QUEUES.map((queue) => ({ ...queue, count: 0, noun: "nothing waiting", extra: undefined, oldest: "—", oldestLate: false, owner: "", split: [100, 0, 0], hot: false, action: "Open queue" }));
  if (demo === "sla")
    return QUEUES.map((queue) =>
      queue.id === "verification" ? { ...queue, count: 52, extra: "18 past SLA", oldest: "4d 2h", oldestLate: true, split: [30, 20, 50], hot: true } : queue.id === "moderation" ? queue : { ...queue },
    );
  return QUEUES;
}

export const SLA_BREACH = {
  queue: "Creator verification",
  line: "18 creators have waited more than 24 hours.",
  why: "Most arrived after Friday's Instagram campaign. Two people are on this queue today.",
};

export type RangeId = "today" | "7d" | "30d";

export const FIGURES: Record<RangeId, { label: string; value: string; sub: string }[]> = {
  today: [
    { label: "GMV today", value: "₦4.82m", sub: "+12% on last Saturday" },
    { label: "Orders", value: "214", sub: "31 abroad" },
    { label: "New creators", value: "9", sub: "approved today" },
    { label: "Dispute rate", value: "1.8%", sub: "30-day · target < 2%" },
  ],
  "7d": [
    { label: "GMV · 7 days", value: "₦31.6m", sub: "+8% on the week before" },
    { label: "Orders", value: "1,402", sub: "196 abroad" },
    { label: "New creators", value: "57", sub: "approved this week" },
    { label: "Dispute rate", value: "1.8%", sub: "30-day · target < 2%" },
  ],
  "30d": [
    { label: "GMV · 30 days", value: "₦128.4m", sub: "+21% on October" },
    { label: "Orders", value: "5,930", sub: "812 abroad" },
    { label: "New creators", value: "214", sub: "approved in 30 days" },
    { label: "Dispute rate", value: "1.8%", sub: "30-day · target < 2%" },
  ],
};

/** Hours in queue within and over SLA, last 7 days (share of each day's bar). */
export const QUEUE_TIME = [
  { day: "Sun", within: 78, over: 12 },
  { day: "Mon", within: 70, over: 22 },
  { day: "Tue", within: 88, over: 6 },
  { day: "Wed", within: 62, over: 40 },
  { day: "Thu", within: 75, over: 16 },
  { day: "Fri", within: 80, over: 9 },
  { day: "Sat", within: 64, over: 27 },
];

export type Activity = { at: string; who: string; did: string; what: string; area: string };

export const TEAM_ACTIVITY: Activity[] = [
  { at: "09:58", who: "chidinma.okafor@fits.ng", did: "approved", what: "Fatima Bello Beads", area: "Verification" },
  { at: "09:51", who: "tunde.bakare@fits.ng", did: "ruled", what: "case D-1185 · full refund", area: "Dispute" },
  { at: "09:40", who: "amaka.eze@fits.ng", did: "removed", what: "“Kente scarf, factory” · not handmade", area: "Moderation" },
  { at: "09:32", who: "chidinma.okafor@fits.ng", did: "asked for more info", what: "Aba Footwear · blurry ID", area: "Verification" },
  { at: "09:15", who: "monitor", did: "flagged", what: "FT-20410 · 2 days to due, not started", area: "Delivery" },
];

// --- Search -----------------------------------------------------------------

export type SearchKind = "creator" | "person" | "order" | "case" | "log" | "buyer";
export type SearchItem = {
  id: string;
  kind: SearchKind;
  title: string;
  sub: string;
  badge?: { text: string; tone: "green" | "clay" };
  image?: string;
  href: string;
  /** Extra words that find it. */
  words?: string;
};

const stageText: Record<string, { sub: string; badge: SearchItem["badge"] }> = {
  accept: { sub: "waiting to be accepted", badge: { text: "New", tone: "clay" } },
  making: { sub: "being made", badge: { text: "Making", tone: "green" } },
  ready: { sub: "ready to ship", badge: { text: "Ready", tone: "green" } },
  shipped: { sub: "on the way", badge: { text: "Shipped", tone: "green" } },
  delivered: { sub: "delivered", badge: { text: "Delivered", tone: "green" } },
  paid: { sub: "delivered · paid", badge: { text: "Complete", tone: "green" } },
  cancelled: { sub: "cancelled", badge: { text: "Cancelled", tone: "clay" } },
};

const fatimaOrders: SearchItem[] = seedOrders.map((order) => ({
  id: order.id,
  kind: "order",
  title: `${order.id} · ${order.pieces.map((piece) => piece.name).join(" + ")}`,
  sub: `Fatima Bello Beads → ${order.buyer.first} ${order.buyer.name.split(" ")[1]?.charAt(0) ?? ""}. · ${stageText[order.stage].sub}`,
  badge: stageText[order.stage].badge,
  image: order.pieces[0].image,
  href: `/admin/orders/${order.id}`,
  words: `${order.buyer.name} ${order.buyer.city}`,
}));

export const SEARCH_INDEX: SearchItem[] = [
  { id: "kurmi-leather", kind: "creator", title: "Kurmi Leather Co.", sub: "Kano · verified · 4.8 ★ · 96 orders", badge: { text: "Verified", tone: "green" }, image: "/studio/hands.jpg", href: "/admin/creators/kurmi-leather" },
  { id: "aisha-kurmi", kind: "person", title: "Aisha Kurmi", sub: "Creator account holder · Kano", href: "/admin/creators/kurmi-leather" },
  { id: "fatima-bello-beads", kind: "creator", title: "Fatima Bello Beads", sub: "Kano · verified · 4.9 ★ · 86 reviews", badge: { text: "Verified", tone: "green" }, image: "/studio/beads.jpg", href: "/admin/creators/fatima-bello-beads", words: "fatima bello beadwork" },
  { id: "adaeze-crochet", kind: "creator", title: "Adaeze Crochet", sub: "Enugu · verified · 4.7 ★ · 41 orders", badge: { text: "Verified", tone: "green" }, href: "/admin/creators/adaeze-crochet" },
  { id: "aba-footwear", kind: "creator", title: "Aba Footwear", sub: "Aba · in verification · resubmitted a clearer ID", badge: { text: "Resubmitted", tone: "clay" }, href: "/admin/verification/aba-footwear" },
  { id: "itoku-adire", kind: "creator", title: "Itoku Adire House", sub: "Abeokuta · verified · new this week", badge: { text: "Verified", tone: "green" }, href: "/admin/creators/itoku-adire", words: "tunde adeyemi adire" },
  { id: "FT-20452", kind: "order", title: "FT-20452 · Tooled leather tote", sub: "Kurmi → Ifeoluwa O. · courier stuck", badge: { text: "Late", tone: "clay" }, href: "/admin/delivery/ft-20452", words: "kurmi leather ifeoluwa dhl" },
  { id: "FT-20367", kind: "order", title: "FT-20367 · Leather satchel", sub: "Kurmi → Chioma O. · delivered", href: "/admin/orders/FT-20367", words: "kurmi leather" },
  ...fatimaOrders,
  { id: "D-1171", kind: "case", title: "D-1171 · Strap came loose", sub: "Kurmi Leather Co. · repair in progress", badge: { text: "Open", tone: "clay" }, href: "/admin/disputes/d-1171", words: "kurmi chioma" },
  { id: "D-1182", kind: "case", title: "D-1182 · Doesn't fit as measured", sub: "Aba Footwear · escalated · needs a ruling", badge: { text: "Escalated", tone: "clay" }, href: "/admin/disputes/d-1182", words: "aba ifeoluwa mules" },
  { id: "D-1190", kind: "case", title: "D-1190 · Never arrived", sub: "Kofi Ampah Studio · no reply in 48h", badge: { text: "Escalated", tone: "clay" }, href: "/admin/disputes/d-1190", words: "kofi tolu gig" },
  { id: "D-1203", kind: "case", title: "D-1203 · Not as described", sub: "Dala Indigo · escalated · needs a ruling", badge: { text: "Escalated", tone: "clay" }, href: "/admin/disputes/d-1203", words: "dala bola adire" },
  { id: "D-1194", kind: "case", title: "D-1194 · Clasp broke", sub: "Fatima Bello Beads · waiting on creator", badge: { text: "Open", tone: "clay" }, href: "/admin/disputes/d-1194", words: "fatima kemi collar" },
  { id: "D-1197", kind: "case", title: "D-1197 · Colour not as shown", sub: "Adaeze Crochet · waiting on buyer", badge: { text: "Open", tone: "clay" }, href: "/admin/disputes/d-1197", words: "adaeze amara crochet" },
  { id: "buyer-ifeoluwa", kind: "buyer", title: "Ifeoluwa Oladeni", sub: "Buyer · London · 9 orders", href: "/admin/buyers/ifeoluwa", words: "ifeoluwa.oladeni@gmail.com" },
  { id: "buyer-amara", kind: "buyer", title: "Amara Obi", sub: "Buyer · Lagos · 4 orders", href: "/admin/buyers/amara", words: "amara.obi@gmail.com" },
];

export const SEARCH_GROUPS: { kinds: SearchKind[]; label: string }[] = [
  { kinds: ["creator", "person"], label: "Creators" },
  { kinds: ["order"], label: "Orders" },
  { kinds: ["case"], label: "Cases" },
  { kinds: ["buyer"], label: "Buyers" },
];

function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

export function searchOps(query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return { exact: undefined, results: [] as SearchItem[], suggestion: undefined as string | undefined };
  const exact = SEARCH_INDEX.find((item) => item.id.toLowerCase() === needle);
  const results = SEARCH_INDEX.filter((item) => `${item.id} ${item.title} ${item.sub} ${item.words ?? ""}`.toLowerCase().includes(needle));
  let suggestion: string | undefined;
  if (!results.length) {
    const scored = SEARCH_INDEX.filter((item) => item.kind === "creator" || item.kind === "buyer")
      .map((item) => ({ item, score: distance(needle, item.title.toLowerCase().slice(0, needle.length + 2)) }))
      .sort((a, b) => a.score - b.score);
    if (scored[0] && scored[0].score <= Math.max(3, Math.floor(needle.length / 3))) suggestion = scored[0].item.title;
  }
  return { exact, results, suggestion };
}

/** For an order: its log and buyer. */
export function relatedTo(item: SearchItem): SearchItem[] {
  if (item.kind !== "order") return [];
  const order = seedOrders.find((seed) => seed.id === item.id);
  const buyer = order ? SEARCH_INDEX.find((entry) => entry.kind === "buyer" && entry.title === order.buyer.name) : undefined;
  return [
    { id: `${item.id}-log`, kind: "log", title: "14 audit log entries", sub: "Everything that happened to this order", href: `/admin/audit?order=${item.id}` },
    ...(buyer ? [buyer] : order ? [{ id: `buyer-${order.buyer.first}`, kind: "buyer" as const, title: order.buyer.name, sub: `Buyer · ${order.buyer.city}`, href: `/admin/buyers/${order.buyer.first.toLowerCase()}` }] : []),
  ];
}

// --- Notifications ----------------------------------------------------------

export type OpsNotice = {
  id: string;
  kind: "urgent" | "approval" | "mention" | "alert" | "report";
  title: string;
  sub: string;
  ago: string;
  forMe: boolean;
  action?: { label: string; href: string; tone: "clay" | "dark" };
};

// Things for the whole team, then what's addressed to each person.
const TEAM_NOTICES: OpsNotice[] = [
  { id: "n4", kind: "alert", title: "GIG Lagos is back up", sub: "22 pickups moved back · nothing to do", ago: "3h", forMe: false },
  { id: "n5", kind: "report", title: "Weekly report is ready", sub: "Mon 1 Dec · PDF", ago: "Mon", forMe: false },
];

const MY_NOTICES: Record<string, OpsNotice[]> = {
  "tunde.bakare@fits.ng": [
    { id: "n1", kind: "urgent", title: "D-1182 needs a ruling in 7 hours", sub: "Escalated to you · mediator SLA", ago: "10m", forMe: true, action: { label: "Open case", href: "/admin/disputes/d-1182", tone: "clay" } },
    { id: "n2", kind: "approval", title: "Chidinma asked you to approve a rate change", sub: "Jewellery 8% → 9% · from 11 Jan", ago: "42m", forMe: true, action: { label: "Review", href: "/admin/fees/approvals/jewellery-jan", tone: "dark" } },
    { id: "n3", kind: "mention", title: "Amaka mentioned you on MQ-8830", sub: "“@Tunde is this mud-cloth authentic?”", ago: "1h", forMe: true },
  ],
  "chidinma.okafor@fits.ng": [
    { id: "c1", kind: "urgent", title: "9 verifications are due today", sub: "Your queue · oldest waiting 3d 4h", ago: "10m", forMe: true, action: { label: "Open queue", href: "/admin/verification", tone: "clay" } },
    { id: "c2", kind: "approval", title: "Aba Footwear sent a clearer ID", sub: "You asked for more info at 09:32", ago: "25m", forMe: true, action: { label: "Review", href: "/admin/verification/aba-footwear", tone: "dark" } },
    { id: "c3", kind: "mention", title: "Tunde mentioned you on MQ-8830", sub: "“@Chidinma can you check the seller’s other listings?”", ago: "1h", forMe: true },
  ],
  "amaka.eze@fits.ng": [
    { id: "a1", kind: "approval", title: "Chidinma asked for a rate change", sub: "Jewellery 8% → 9% · from 11 Jan · needs an ops lead", ago: "42m", forMe: true, action: { label: "Review", href: "/admin/fees/approvals/jewellery-jan", tone: "dark" } },
    { id: "a2", kind: "mention", title: "Chidinma mentioned you on MQ-8830", sub: "“@Amaka the seller has two more like it”", ago: "1h", forMe: true },
  ],
};

/** Notifications for one ops person: theirs first, then the team's. */
export function opsNotices(email?: string): OpsNotice[] {
  return [...(email ? MY_NOTICES[email.toLowerCase()] ?? [] : []), ...TEAM_NOTICES];
}
