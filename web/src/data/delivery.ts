// FITS ops: delivery windows. Orders that are late, about to be late, stuck
// with a courier or held at customs, and what ops can do about each. Times are
// worked out from now so the demo reads the same on any day.

const P = "/ops/";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export type DeliveryKind = "making" | "ship" | "courier" | "customs" | "risk";
export type DeliveryFilter = "late" | "risk" | "courier" | "customs" | "resolved";

export const KIND_LABEL: Record<DeliveryKind, string> = {
  making: "Late · making",
  ship: "Late · not shipped",
  courier: "Courier stuck",
  customs: "Customs hold",
  risk: "At risk",
};
export const ORDER_STAGES = ["Paid", "Accepted", "Making", "Ready", "Shipped", "Delivered"];
export const STAGE_OF: Record<DeliveryKind, number> = { making: 2, risk: 2, ship: 3, courier: 4, customs: 4 };
export const isLate = (kind: DeliveryKind) => kind !== "risk";

export type CreatorStats = { onTime: number; late90: number; replies: string };
export type TimelineStep = { label: string; when: string; state: "done" | "now" | "todo" | "flag" };

export type DeliveryOrder = {
  id: string;
  slug: string;
  piece: string;
  image: string;
  price: number;
  creator: string;
  creatorFirst: string;
  creatorId: string;
  phone: string;
  buyer: { name: string; short: string; first: string; city: string; abroad?: boolean };
  kind: DeliveryKind;
  promisedWord: "Ready by" | "Ship by" | "Arrive by";
  promisedAt: number;
  /** Clay line under the promised date. */
  lateLine: string;
  lateDays: number;
  last: string;
  courier: "DHL" | "GIG" | "Kwik";
  route: "domestic" | "uk" | "canada";
  steps: TimelineStep[];
  note?: { strong: string; rest: string };
  fault?: { who: string; line: string };
  trace?: { ref: string; told: string };
  invoice?: { label: string; value: string }[];
  customsNote?: string;
  reply?: string;
};

export const CREATOR_STATS: Record<string, CreatorStats> = {
  "fatima-bello-beads": { onTime: 92, late90: 2, replies: "within 3 hours" },
  "benin-bronze": { onTime: 71, late90: 5, replies: "within a day" },
  "adaeze-crochet": { onTime: 95, late90: 1, replies: "within 2 hours" },
  "kurmi-leather": { onTime: 96, late90: 1, replies: "within 4 hours" },
  "kofi-ampah": { onTime: 98, late90: 0, replies: "within 6 hours" },
  "yinka-adeyemi": { onTime: 100, late90: 0, replies: "within an hour" },
  "dala-indigo": { onTime: 97, late90: 1, replies: "within 3 hours" },
  "aba-footwear": { onTime: 84, late90: 4, replies: "within 5 hours" },
  "nupe-glass": { onTime: 94, late90: 1, replies: "within 2 hours" },
};

export const dayDate = (at: number) => new Date(at).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
export const clockTime = (at: number) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
export const dayTime = (at: number) => `${dayDate(at)} ${clockTime(at)}`;
function at(daysAgo: number, time: string, now: number) {
  const date = new Date(now - daysAgo * DAY);
  const [h, m] = time.split(":").map(Number);
  date.setHours(h, m, 0, 0);
  return date.getTime();
}
const todayOr = (time: number, now: number) => (new Date(time).toDateString() === new Date(now).toDateString() ? `today, ${clockTime(time)}` : new Date(time).toDateString() === new Date(now + DAY).toDateString() ? `tomorrow, ${clockTime(time)}` : dayTime(time));

function build(now: number): DeliveryOrder[] {
  const due366 = at(3, "18:00", now);
  const due371 = at(4, "18:00", now);
  const stuckSince = at(4, "06:20", now);
  const arriveBy = at(1, "18:00", now);
  const risk = (hours: number) => now + hours * HOUR;
  return [
    {
      id: "FT-20366",
      slug: "ft-20366",
      piece: "Waist beads, custom length",
      image: `${P}mod-cuffs.jpg`,
      price: 7500,
      creator: "Fatima Bello Beads",
      creatorFirst: "Fatima",
      creatorId: "fatima-bello-beads",
      phone: "0806 ••• 3149",
      buyer: { name: "Halima Musa", short: "Halima M.", first: "Halima", city: "Abuja" },
      kind: "making",
      promisedWord: "Ready by",
      promisedAt: due366,
      lateLine: "3 days late",
      lateDays: 3,
      last: "Nudged 2 days ago · no reply",
      courier: "GIG",
      route: "domestic",
      steps: [
        { label: "Paid · ₦7,500", when: dayDate(at(13, "10:20", now)), state: "done" },
        { label: "Accepted by Fatima", when: dayTime(at(13, "14:02", now)), state: "done" },
        { label: "Progress photo", when: dayDate(at(11, "16:40", now)), state: "done" },
        { label: "Ready by — promised", when: dayDate(due366), state: "flag" },
        { label: "Auto-reminder to Fatima", when: dayTime(at(3, "09:00", now)), state: "done" },
        { label: "Halima told it's running late", when: dayTime(at(2, "09:00", now)), state: "done" },
        { label: "Nudge from ops", when: dayTime(at(2, "10:15", now)), state: "done" },
      ],
      note: { strong: "Halima has already been told", rest: "it's running late and can cancel for a full refund at any time. No request to cancel yet." },
      reply: "+2 days — one strand snapped when I tested it, restringing with stronger cord.",
    },
    {
      id: "FT-20371",
      slug: "ft-20371",
      piece: "Bronze mask, small",
      image: `${P}av-benin.jpg`,
      price: 64000,
      creator: "Benin Bronze Studio",
      creatorFirst: "Osas",
      creatorId: "benin-bronze",
      phone: "0802 ••• 5518",
      buyer: { name: "Uche Madu", short: "Uche M.", first: "Uche", city: "Lagos" },
      kind: "making",
      promisedWord: "Ready by",
      promisedAt: due371,
      lateLine: "4 days late",
      lateDays: 4,
      last: "Auto-reminder sent · no reply",
      courier: "GIG",
      route: "domestic",
      steps: [
        { label: "Paid · ₦64,000", when: dayDate(at(12, "19:10", now)), state: "done" },
        { label: "Accepted by Osas", when: dayTime(at(11, "08:30", now)), state: "done" },
        { label: "Ready by — promised", when: dayDate(due371), state: "flag" },
        { label: "Auto-reminder to Osas", when: dayTime(at(4, "09:00", now)), state: "done" },
        { label: "Uche told it's running late", when: dayTime(at(3, "09:00", now)), state: "done" },
      ],
      note: { strong: "Uche has been told", rest: "it's running late and can cancel for a full refund at any time. No request to cancel yet." },
      reply: "+3 days — the cast cracked in the kiln, re-casting tomorrow.",
    },
    {
      id: "FT-20395",
      slug: "ft-20395",
      piece: "Crochet throw, sand",
      image: `${P}mod-crochet.jpg`,
      price: 46000,
      creator: "Adaeze Crochet",
      creatorFirst: "Adaeze",
      creatorId: "adaeze-crochet",
      phone: "0803 ••• 7720",
      buyer: { name: "Ngozi Eze", short: "Ngozi E.", first: "Ngozi", city: "Enugu" },
      kind: "ship",
      promisedWord: "Ship by",
      promisedAt: at(1, "18:00", now),
      lateLine: "1 day late to ship",
      lateDays: 1,
      last: "Pickup booked for tomorrow",
      courier: "GIG",
      route: "domestic",
      steps: [
        { label: "Paid · ₦46,000", when: dayDate(at(9, "12:00", now)), state: "done" },
        { label: "Accepted by Adaeze", when: dayTime(at(9, "13:15", now)), state: "done" },
        { label: "Marked ready", when: dayTime(at(2, "17:40", now)), state: "done" },
        { label: "Ship by — promised", when: dayDate(at(1, "18:00", now)), state: "flag" },
        { label: "Pickup booked with GIG", when: `tomorrow, 10:00`, state: "now" },
      ],
      note: { strong: "GIG missed the first pickup.", rest: "Adaeze marked it ready on time, so this won't count against the shop." },
      reply: "Ready and packed — waiting on GIG.",
    },
    {
      id: "FT-20452",
      slug: "ft-20452",
      piece: "Tooled leather tote",
      image: `${P}mod-tote.jpg`,
      price: 96000,
      creator: "Kurmi Leather Co.",
      creatorFirst: "Kurmi",
      creatorId: "kurmi-leather",
      phone: "0809 ••• 2210",
      buyer: { name: "Ifeoluwa Oladeni", short: "Ifeoluwa O.", first: "Ifeoluwa", city: "London", abroad: true },
      kind: "courier",
      promisedWord: "Arrive by",
      promisedAt: arriveBy,
      lateLine: "no scan for 4 days",
      lateDays: 1,
      last: `DHL · Lagos hub since ${new Date(stuckSince).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`,
      courier: "DHL",
      route: "uk",
      steps: [
        { label: "Collected from Kurmi · DHL 48 2210 9012", when: dayTime(at(6, "11:40", now)), state: "done" },
        { label: "At DHL Kano hub", when: dayTime(at(6, "18:05", now)), state: "done" },
        { label: "Arrived DHL Lagos hub", when: dayTime(stuckSince), state: "done" },
        { label: "No scan since", when: "4 days", state: "flag" },
        { label: "Expected in London", when: dayDate(arriveBy), state: "todo" },
      ],
      note: { strong: "", rest: `DHL's status page reports a sorting delay at Lagos since ${new Date(stuckSince).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}. 2 other FITS parcels are held at the same hub.` },
      fault: { who: "The courier", line: "Kurmi shipped a day early with a parcel photo. This won't count against the shop's record." },
      trace: { ref: "TR-55 0391", told: "“Your tote is held at DHL's Lagos hub because of a sorting delay. We've asked DHL to find it and will update you within 2 days. If it's lost you'll get a full refund.”" },
    },
    {
      id: "FT-20399",
      slug: "ft-20399",
      piece: "Coral and brass collar",
      image: `${P}mod-collar.jpg`,
      price: 84000,
      creator: "Fatima Bello Beads",
      creatorFirst: "Fatima",
      creatorId: "fatima-bello-beads",
      phone: "0806 ••• 3149",
      buyer: { name: "Adaku Eke", short: "Adaku E.", first: "Adaku", city: "Leeds", abroad: true },
      kind: "courier",
      promisedWord: "Arrive by",
      promisedAt: arriveBy,
      lateLine: "no scan for 4 days",
      lateDays: 1,
      last: `DHL · Lagos hub since ${new Date(stuckSince).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`,
      courier: "DHL",
      route: "uk",
      steps: [
        { label: "Collected from Fatima · DHL 48 2210 8874", when: dayTime(at(5, "10:15", now)), state: "done" },
        { label: "Arrived DHL Lagos hub", when: dayTime(stuckSince), state: "done" },
        { label: "No scan since", when: "4 days", state: "flag" },
        { label: "Expected in Leeds", when: dayDate(arriveBy), state: "todo" },
      ],
      fault: { who: "The courier", line: "Fatima shipped on time with a parcel photo. This won't count against the shop's record." },
      trace: { ref: "TR-55 0392", told: "“Your collar is held at DHL's Lagos hub because of a sorting delay. We've asked DHL to find it and will update you within 2 days.”" },
    },
    {
      id: "FT-20404",
      slug: "ft-20404",
      piece: "Hand-dyed knit set",
      image: `${P}selfie.jpg`,
      price: 31000,
      creator: "Kofi Ampah Studio",
      creatorFirst: "Kofi",
      creatorId: "kofi-ampah",
      phone: "0805 ••• 9901",
      buyer: { name: "Bisi Kolade", short: "Bisi K.", first: "Bisi", city: "Toronto", abroad: true },
      kind: "courier",
      promisedWord: "Arrive by",
      promisedAt: arriveBy,
      lateLine: "no scan for 4 days",
      lateDays: 1,
      last: `DHL · Lagos hub since ${new Date(stuckSince).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`,
      courier: "DHL",
      route: "canada",
      steps: [
        { label: "Collected from Kofi · DHL 48 2210 9230", when: dayTime(at(5, "15:30", now)), state: "done" },
        { label: "Arrived DHL Lagos hub", when: dayTime(stuckSince), state: "done" },
        { label: "No scan since", when: "4 days", state: "flag" },
        { label: "Expected in Toronto", when: dayDate(arriveBy), state: "todo" },
      ],
      fault: { who: "The courier", line: "Kofi shipped on time with a parcel photo. This won't count against the shop's record." },
      trace: { ref: "TR-55 0393", told: "“Your knit set is held at DHL's Lagos hub because of a sorting delay. We've asked DHL to find it and will update you within 2 days.”" },
    },
    {
      id: "FT-20393",
      slug: "ft-20393",
      piece: "Aso-oke wrap dress",
      image: `${P}mod-aso.jpg`,
      price: 68000,
      creator: "Yinka Adeyemi",
      creatorFirst: "Yinka",
      creatorId: "yinka-adeyemi",
      phone: "0807 ••• 4402",
      buyer: { name: "Tolu Ogun", short: "Tolu O.", first: "Tolu", city: "Manchester", abroad: true },
      kind: "customs",
      promisedWord: "Arrive by",
      promisedAt: at(0, "18:00", now),
      lateLine: "held at customs 2 days",
      lateDays: 0,
      last: "HMRC asked for an invoice",
      courier: "DHL",
      route: "uk",
      steps: [
        { label: "Shipped · duty prepaid at checkout", when: dayDate(at(5, "12:00", now)), state: "done" },
        { label: "Arrived UK · Heathrow", when: dayTime(at(3, "07:10", now)), state: "done" },
        { label: "Held by HMRC · invoice requested", when: dayTime(at(3, "09:40", now)), state: "flag" },
        { label: "Release expected after invoice", when: "1–2 days", state: "todo" },
      ],
      invoice: [
        { label: "Item", value: "Aso-oke wrap dress, handwoven cotton" },
        { label: "Value", value: "£34.00" },
        { label: "Duty and VAT paid", value: "£7.80 · FITS ref UKD-20393" },
        { label: "Origin", value: "Ilorin, Nigeria · HS 6204.44" },
      ],
      customsNote: "Tolu won't be asked to pay anything — duty was prepaid. Tolu has been told it's a paperwork check, not a charge.",
    },
    ...[
      { id: "FT-20410", piece: "Brass collar, plain", image: `${P}mod-collar.jpg`, price: 32000, creator: "Fatima Bello Beads", first: "Fatima", cid: "fatima-bello-beads", buyer: { name: "Aisha Bello", short: "Aisha B.", first: "Aisha", city: "Kano" }, hours: 6, last: "No progress photo yet" },
      { id: "FT-20426", piece: "Glass bead strand", image: `${P}av-nupe.jpg`, price: 18500, creator: "Nupe Glass", first: "Nupe Glass", cid: "nupe-glass", buyer: { name: "Musa Tanko", short: "Musa T.", first: "Musa", city: "Abuja" }, hours: 9, last: "Progress photo yesterday" },
      { id: "FT-20423", piece: "Leather sandals", image: `${P}dsp-mules.jpg`, price: 41000, creator: "Aba Footwear", first: "Aba Footwear", cid: "aba-footwear", buyer: { name: "Ada Nwosu", short: "Ada N.", first: "Ada", city: "London", abroad: true }, hours: 14, last: "Making · not marked ready" },
      { id: "FT-20437", piece: "Brass bangles, set of 3", image: `${P}av-benin.jpg`, price: 27000, creator: "Benin Bronze Studio", first: "Osas", cid: "benin-bronze", buyer: { name: "Kemi Adebayo", short: "Kemi A.", first: "Kemi", city: "Ibadan" }, hours: 19, last: "No progress photo yet" },
      { id: "FT-20412", piece: "Indigo cushion pair", image: `${P}mod-room.jpg`, price: 38000, creator: "Dala Indigo", first: "Musa", cid: "dala-indigo", buyer: { name: "Fola Ajayi", short: "Fola A.", first: "Fola", city: "Ibadan" }, hours: 22, last: "Last photo 4 days ago" },
    ].map(
      (row): DeliveryOrder => ({
        id: row.id,
        slug: row.id.toLowerCase(),
        piece: row.piece,
        image: row.image,
        price: row.price,
        creator: row.creator,
        creatorFirst: row.first,
        creatorId: row.cid,
        phone: "0801 ••• 6620",
        buyer: row.buyer,
        kind: "risk",
        promisedWord: "Ready by",
        promisedAt: risk(row.hours),
        lateLine: `due in ${row.hours}h · no update`,
        lateDays: 0,
        last: row.last,
        courier: row.buyer.abroad ? "DHL" : "GIG",
        route: row.buyer.abroad ? "uk" : "domestic",
        steps: [
          { label: `Paid · ₦${row.price.toLocaleString("en-NG")}`, when: dayDate(at(8, "10:00", now)), state: "done" },
          { label: `Accepted by ${row.first}`, when: dayTime(at(8, "15:20", now)), state: "done" },
          { label: row.last, when: "", state: "now" },
          { label: "Ready by — promised", when: todayOr(risk(row.hours), now), state: "todo" },
        ],
        note: { strong: `Due in ${row.hours} hours with no ready mark.`, rest: "A friendly check-in now usually saves it; the buyer hasn't been told anything yet." },
        reply: "On track — finishing it today.",
      }),
    ),
  ];
}

let cache: { at: number; list: DeliveryOrder[] } | null = null;
export function deliveryOrders(): DeliveryOrder[] {
  const now = Date.now();
  if (!cache || now - cache.at > 60_000) cache = { at: now, list: build(now) };
  return cache.list;
}
export const findOrder = (slug: string) => deliveryOrders().find((order) => order.slug === slug.toLowerCase());
export const promisedLabel = (order: DeliveryOrder, now = Date.now()) => `${order.promisedWord} ${order.kind === "risk" ? todayOr(order.promisedAt, now) : dayDate(order.promisedAt)}`;

export const ON_TIME_30 = 94.2;
export const RESOLVED_THIS_WEEK = 24;
export const RESOLVED_SEED = [
  { id: "FT-20359", piece: "Indigo kaftan", creator: "Dala Indigo", buyer: "Ruth A. · Lagos", outcome: "Delivered 1 day late · creator asked in time" },
  { id: "FT-20348", piece: "Aso-oke cap", creator: "Yinka Adeyemi", buyer: "Seyi B. · London", outcome: "Released by HMRC after invoice" },
  { id: "FT-20341", piece: "Crochet bag", creator: "Adaeze Crochet", buyer: "Chika O. · Enugu", outcome: "Shipped after nudge" },
  { id: "FT-20333", piece: "Bronze bangle", creator: "Benin Bronze Studio", buyer: "Tobi L. · Abuja", outcome: "Cancelled and refunded · no reply in 48h" },
];

export const NUDGES = [
  { key: "checkin", label: "Friendly check-in" },
  { key: "newdate", label: "Ask for a new date" },
  { key: "last", label: "Last reminder before cancelling" },
] as const;
export type NudgeKey = (typeof NUDGES)[number]["key"];

export function nudgeText(order: DeliveryOrder, key: NudgeKey) {
  const what = `${order.buyer.first}'s ${order.piece.toLowerCase()} (${order.id})`;
  if (key === "checkin") return `Hi ${order.creatorFirst}, just checking in on ${what}. How is it coming along? A progress photo helps ${order.buyer.first} too.`;
  if (key === "last") return `Hi ${order.creatorFirst}, this is the last reminder about ${what}. If we don't hear back within 48 hours, the order will be cancelled and ${order.buyer.first} refunded.`;
  return `Hi ${order.creatorFirst}, ${what} ${order.kind === "risk" ? "is" : "was"} due ${dayDate(order.promisedAt)}. Can you tell us a new ready date? Reply 1 for 2 more days, 2 for 4 more days, or call us.`;
}
export const CREATOR_REPLIES = ["+2 days", "+4 days", "Call me", "I can't make it"];

export function buyerText(order: DeliveryOrder, newDate?: number) {
  return `Hi ${order.buyer.first}, your ${order.piece.toLowerCase()} from ${order.creator} is running late. ${newDate ? `${order.creatorFirst} expects it ready by ${dayDate(newDate)}.` : `We're chasing ${order.creatorFirst} for a new date.`} Would you like to wait, or cancel for a full refund?`;
}
export const BUYER_REPLIES = ["I'll wait", "Cancel and refund me"];

export const CALL_OUTCOMES = ["Answered", "No answer", "Number off", "Wrong number"];

/** Goodwill credit options: pounds abroad, naira at home. */
export function creditOptions(order: DeliveryOrder) {
  return order.buyer.abroad
    ? { currency: "£", options: [3, 5, 10], free: "Free delivery next time", max: 10, used: 140, budget: 500, rate: 2040 }
    : { currency: "₦", options: [1000, 2000, 5000], free: "Free delivery next time", max: 8000, used: 285600, budget: 1020000, rate: 1 };
}

export const OUTAGE = {
  slug: "gig-lagos",
  courier: "GIG Logistics",
  title: "GIG Logistics · Lagos outage",
  affected: 38,
  waiting: 22,
  inHubs: 16,
  creators: 31,
  rows: [
    { id: "FT-20444", piece: "Brass and bead cuff, pair", buyer: "Amara O. · Lagos", where: "waiting for pickup" },
    { id: "FT-20446", piece: "Coral collar", buyer: "Kemi A. · Ibadan", where: "GIG Ikeja hub" },
    { id: "FT-20406", piece: "Adire table runner", buyer: "Femi O. · Lagos", where: "waiting for pickup" },
    { id: "FT-20409", piece: "Leather slides", buyer: "Zainab M. · Abuja", where: "GIG Ikeja hub" },
  ],
};

export const RELIABILITY = [
  { id: "benin-bronze", shop: "Benin Bronze Studio", first: "Osas", avatar: `${P}av-benin.jpg`, onTime: 71, late: 5, orders: 17, asked: 1 },
  { id: "aba-footwear", shop: "Aba Footwear", first: "Aba Footwear", avatar: `${P}av-aba.jpg`, onTime: 84, late: 4, orders: 25, asked: 2 },
  { id: "fatima-bello-beads", shop: "Fatima Bello Beads", first: "Fatima", avatar: `${P}av-ijebu.jpg`, onTime: 92, late: 2, orders: 26, asked: 2 },
  { id: "adaeze-crochet", shop: "Adaeze Crochet", first: "Adaeze", avatar: `${P}av-adaeze.jpg`, onTime: 95, late: 1, orders: 21, asked: 1 },
  { id: "kofi-ampah", shop: "Kofi Ampah Studio", first: "Kofi", avatar: `${P}selfie.jpg`, onTime: 98, late: 0, orders: 40, asked: 0 },
];
export const WARN_BELOW = 85;
export const PAUSE_BELOW = 75;

export const WARNINGS: Record<string, { line: string; message: string; fix: string }> = {
  "benin-bronze": {
    line: "71% on time over 90 days. 4 of the 5 late orders had no new date asked for.",
    message:
      "Hi Osas, 5 of your last 17 orders were late, and buyers weren't told in 4 of them. Could you add 3 days to your making times, and use “Ask for a new date” as soon as you know you'll be late? If on-time stays below 75% for two months, your verified badge will be paused until it recovers.",
    fix: "Bronze casts average 9 days; the listings say 6. Raising them to 9 would have made 4 of the 5 on time.",
  },
  "aba-footwear": {
    line: "84% on time over 90 days. 2 of the 4 late orders had no new date asked for.",
    message:
      "Hi Aba Footwear, 4 of your last 25 orders were late, and buyers weren't told in 2 of them. Custom sizes seem to take longer than your listings say — could you add 2 days to custom orders, and use “Ask for a new date” as soon as you know you'll be late?",
    fix: "Custom-size orders average 8 days; the listings say 6. Raising custom orders to 8 would have made 3 of the 4 on time.",
  },
};

export type Rules = {
  atRisk: string;
  reminder: string;
  tellBuyer: string;
  cancelAfter: string;
  lateShip: string;
  stuck: string;
  lost: string;
  on: Record<string, boolean>;
};
export const DEFAULT_RULES: Rules = {
  atRisk: "24 hours",
  reminder: "09:00",
  tellBuyer: "1 day",
  cancelAfter: "48 hours",
  lateShip: "2 days",
  stuck: "72 hours",
  lost: "5 days",
  on: { atRisk: true, reminder: true, tellBuyer: true, cancelAfter: true, lateShip: true, stuck: true, lost: true },
};
export const RULE_ROWS: { group: string; key: keyof Omit<Rules, "on">; label: string; line: string; options: string[] }[] = [
  { group: "Making", key: "atRisk", label: "At risk if not marked ready", line: "before the promised date", options: ["12 hours", "24 hours", "48 hours"] },
  { group: "Making", key: "reminder", label: "Auto-reminder to the creator", line: "on the due date", options: ["07:00", "09:00", "12:00"] },
  { group: "Making", key: "tellBuyer", label: "Tell the buyer it's late", line: "after the due date passes", options: ["Same day", "1 day", "2 days"] },
  { group: "Making", key: "cancelAfter", label: "Ops can cancel for the creator", line: "after no reply to a nudge", options: ["24 hours", "48 hours", "72 hours"] },
  { group: "Shipping", key: "lateShip", label: "Late to ship", line: "after marked ready", options: ["1 day", "2 days", "3 days"] },
  { group: "Shipping", key: "stuck", label: "Courier stuck", line: "no scan for", options: ["48 hours", "72 hours", "96 hours"] },
  { group: "Shipping", key: "lost", label: "Treat as lost", line: "trace with no answer for", options: ["3 days", "5 days", "7 days"] },
];
export const RULES_CHANGED = { by: "Tunde B.", daysAgo: 26 };
