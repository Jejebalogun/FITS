// Moderation: new pieces, edits to live pieces, feed posts and buyer reports,
// each checked against the standards before it goes live. Times are minutes
// before now.

export type ModKind = "product" | "change" | "post" | "report" | "live-report";
export type Fact = { label: string; value: string; tone?: "ok" | "flag" };

export type Creator = {
  id: string;
  shop: string;
  first: string;
  avatar: string;
  status: string;
  trusted?: boolean;
};

export type ModItem = {
  id: string;
  kind: ModKind;
  title: string;
  /** "Kente scarf" — for messages. */
  name: string;
  creator: string;
  price?: number;
  category: string;
  /** Minutes waiting. */
  waiting: number;
  tags?: { text: string; tone: "green" | "clay" | "plain" }[];
  thumb: string;
  /** SLA in minutes when not the usual 6h. */
  sla?: number;
  photos?: string[];
  description?: string;
  facts: Fact[];
  /** Checklist items the automatic checks flagged. */
  flags?: string[];
  ticked?: string[];
  note?: string;
  /** Posts */
  video?: { poster: string; length: string };
  caption?: string;
  captionFlag?: string;
  tagged?: { name: string; price: number; image: string }[];
  /** Changes */
  diff?: { edited: string; cover: [string, string]; description: [string, string, string] };
  /** Reports */
  report?: { by: string; order: string; delivered: string; quote: string; photos: { image: string; caption: string; flag?: boolean }[] };
  /** Only category and tags can be fixed by ops. */
  fix?: { from: string; to: string; tell: string };
  sendBack?: string[];
  sendNote?: string;
  /** Bulk publish is offered for these. */
  bulk?: boolean;
};

const P = "/ops/";

export const CREATORS: Creator[] = [
  { id: "accra-weave", shop: "Accra Weave House", first: "Kofi", avatar: `${P}av-yinka.jpg`, status: "Verified · 9 published · 1 report" },
  { id: "yinka-adeyemi", shop: "Yinka Adeyemi", first: "Yinka", avatar: `${P}av-yinka.jpg`, status: "Verified Thu · first listing" },
  { id: "fatima-bello-beads", shop: "Fatima Bello Beads", first: "Fatima", avatar: `${P}av-ijebu.jpg`, status: "Trusted · 86 published · 0 removed · 4.9 ★", trusted: true },
  { id: "dala-indigo", shop: "Dala Indigo", first: "Musa", avatar: `${P}av-dala.jpg`, status: "Verified · 31 published · 0 removed", trusted: true },
  { id: "ijebu-beads", shop: "Ijebu Beads", first: "Folake", avatar: `${P}av-ijebu.jpg`, status: "Verified Mon · 3 published · 0 removed" },
  { id: "adaeze-crochet", shop: "Adaeze Crochet", first: "Adaeze", avatar: `${P}av-adaeze.jpg`, status: "Verified · 58 published · 1 sent back", trusted: true },
  { id: "kurmi-leather", shop: "Kurmi Leather Co.", first: "Aisha", avatar: `${P}av-kurmi.jpg`, status: "Verified · 12 published · 0 removed" },
];

export const creatorFor = (id: string) => CREATORS.find((creator) => creator.id === id)!;

export const PRODUCT_CHECKS = [
  { key: "photos", label: "Photos are real and clear" },
  { key: "title", label: "Title and description are accurate" },
  { key: "price", label: "Price fits the category" },
  { key: "making", label: "Making time is realistic" },
  { key: "contact", label: "No contact details or outside links" },
];
export const POST_CHECKS = (first: string) => [
  { key: "own", label: `Shows ${first}'s own work or process` },
  { key: "caption", label: "Caption is accurate" },
  { key: "tagged", label: `Tagged pieces are live and ${first}'s` },
  { key: "contact", label: "No contact details or outside links" },
  { key: "consent", label: "No one shown without consent" },
];
export const CRAFT_CHECK = { key: "craft", label: "Handmade, indigenous, by this creator" };

export const ITEMS: ModItem[] = [
  {
    id: "kente-scarf",
    kind: "report",
    title: "“Kente scarf” — reported by a buyer",
    name: "Kente scarf",
    creator: "accra-weave",
    price: 18000,
    category: "Fashion",
    waiting: 220,
    tags: [{ text: "Report", tone: "clay" }],
    thumb: `${P}selfie.jpg`,
    facts: [
      { label: "Reverse image search", value: "Exact match — Alibaba supplier", tone: "flag" },
      { label: "Other listings from this creator", value: "6 of 9 also match supplier photos", tone: "flag" },
      { label: "Verified as", value: "Kente weaving · Accra · 4 months ago" },
    ],
    flags: ["title", "craft"],
    ticked: ["photos", "price", "contact"],
    note: "This is the line that's never relaxed. Factory goods sold as handmade are removed, not sent back.",
    report: {
      by: "Ama O., London",
      order: "FT-20377",
      delivered: "delivered Thu",
      quote: "“Arrived with a factory tag inside saying 'Made in China'. This is not hand-woven kente.”",
      photos: [
        { image: `${P}selfie.jpg`, caption: "Listing photo" },
        { image: `${P}selfie.jpg`, caption: "Supplier page · Alibaba · ₦3,200", flag: true },
        { image: `${P}mod-tote.jpg`, caption: "Ama's photo of the tag" },
      ],
    },
  },
  {
    id: "aso-oke-wrap",
    kind: "product",
    title: "Hand-woven aso-oke wrap",
    name: "Hand-woven aso-oke wrap",
    creator: "yinka-adeyemi",
    price: 52000,
    category: "Fashion",
    waiting: 310,
    sla: 5 * 60,
    tags: [{ text: "Product", tone: "plain" }, { text: "First listing", tone: "green" }],
    thumb: `${P}mod-aso.jpg`,
    photos: [`${P}mod-aso.jpg`, `${P}workshop.jpg`, `${P}mod-cuffs.jpg`],
    description: "Woven on my aunt's loom in Ilorin, 3 days per piece. Cotton warp, silk weft. Fully lined, ties at the waist.",
    facts: [
      { label: "Price", value: "₦52,000 · range ₦30k–₦90k" },
      { label: "Making time", value: "5 days · Yinka's average 4" },
      { label: "Ships to", value: "NG, UK, Ghana" },
      { label: "Category", value: "Fashion · 12%" },
    ],
  },
  {
    id: "coral-collar-photos",
    kind: "change",
    title: "Coral and brass collar — new photos",
    name: "Coral and brass collar",
    creator: "fatima-bello-beads",
    price: 84000,
    category: "Jewellery",
    waiting: 242,
    tags: [{ text: "Change", tone: "green" }],
    thumb: `${P}mod-collar.jpg`,
    facts: [],
    note: "Publishing replaces the live version. Sending back keeps the old one on sale.",
    diff: {
      edited: "07:58",
      cover: [`${P}mod-collar-old.jpg`, `${P}workshop.jpg`],
      description: ["Hand-strung coral and brass.", "Hand-strung coral and brass, finished with a brass hook clasp and ", "2 cm extension chain"],
    },
  },
  {
    id: "dye-pit-dawn",
    kind: "post",
    title: "Making-of: dye pit at dawn",
    name: "Making-of: dye pit at dawn",
    creator: "dala-indigo",
    category: "Post · video 0:42",
    waiting: 135,
    tags: [{ text: "Post", tone: "clay" }],
    thumb: `${P}mod-dyepit.jpg`,
    video: { poster: `${P}mod-dyepit.jpg`, length: "0:42" },
    caption: "Dawn at the Kofar Mata pits. Three dips for the deep indigo on Thursday's kaftans — the ones in my shop are from this batch.",
    tagged: [
      { name: "Indigo kaftan", price: 56000, image: `${P}mod-dyepit.jpg` },
      { name: "Adire cushion pair", price: 38000, image: `${P}mod-room.jpg` },
    ],
    facts: [
      { label: "Speech in video", value: "Hausa · auto-transcribed" },
      { label: "Music", value: "Original sound" },
      { label: "Faces shown", value: "Only Musa · consent on file" },
    ],
    bulk: true,
  },
  {
    id: "stacking-cuffs",
    kind: "product",
    title: "Stacking cuffs, set of 5",
    name: "Stacking cuffs, set of 5",
    creator: "ijebu-beads",
    price: 9000,
    category: "Jewellery",
    waiting: 110,
    tags: [{ text: "Product", tone: "plain" }, { text: "Price low", tone: "clay" }],
    thumb: `${P}mod-cuffs.jpg`,
    photos: [`${P}mod-cuffs.jpg`, `${P}workshop.jpg`, `${P}mod-cuffs.jpg`],
    description: "Glass and brass seed beads, strung by hand. Set of 5 in coral, indigo, sand, black and gold.",
    facts: [
      { label: "Price", value: "₦9,000 · range ₦25k–₦60k", tone: "flag" },
      { label: "Making time", value: "1 day for 5 cuffs", tone: "flag" },
      { label: "Ships to", value: "NG only" },
      { label: "Category", value: "Jewellery · 8%" },
    ],
    flags: ["price", "making"],
    ticked: ["photos", "title", "contact"],
    note: "₦9,000 for five is a third of similar sets, and 1 day is fast. Likely meant ₦90,000 or 5 days — send it back to check rather than remove.",
    sendBack: ["price", "making"],
    sendNote: "Please check the price — ₦9,000 for five cuffs is much lower than similar sets (₦25,000–₦60,000). Also check the making time: is 1 day right for all five?",
  },
  {
    id: "new-colours",
    kind: "post",
    title: "New colours this week",
    name: "New colours this week",
    creator: "adaeze-crochet",
    category: "Post · video 0:28",
    waiting: 65,
    tags: [{ text: "Post", tone: "clay" }],
    thumb: `${P}mod-crochet.jpg`,
    video: { poster: `${P}mod-crochet.jpg`, length: "0:28" },
    caption: "Sand, clay and moss are back! DM me on WhatsApp 0803 412 7720 for custom sizes 💛",
    captionFlag: "DM me on WhatsApp 0803 412 7720",
    tagged: [{ name: "Crochet throw, sand", price: 46000, image: `${P}mod-crochet.jpg` }],
    facts: [
      { label: "Contact details", value: "Phone number in caption", tone: "flag" },
      { label: "Speech in video", value: "English · “message me on WhatsApp”", tone: "flag" },
      { label: "Faces shown", value: "None" },
    ],
    flags: ["contact"],
    ticked: ["own", "caption", "tagged", "consent"],
    note: "Contact details take buyers outside protection. First time is a send-back with a reminder; a third time pauses posting.",
    sendBack: ["contact"],
    sendNote: "Please take the WhatsApp number out of the caption and video — buyers are only protected when they order through FITS. Everything else is lovely.",
  },
  {
    id: "tooled-tote",
    kind: "product",
    title: "Tooled leather tote",
    name: "Tooled leather tote",
    creator: "kurmi-leather",
    price: 96000,
    category: "Bags",
    waiting: 40,
    tags: [{ text: "Product", tone: "plain" }],
    thumb: `${P}mod-tote.jpg`,
    photos: [`${P}mod-tote.jpg`, `${P}workshop.jpg`, `${P}mod-cuffs.jpg`],
    description: "Vegetable-tanned cowhide from the Kurmi market, tooled by hand with a Hausa knot pattern. Brass buckle, cotton lining.",
    facts: [
      { label: "Price", value: "₦96,000 · range ₦60k–₦140k" },
      { label: "Making time", value: "7 days · Aisha's average 6" },
      { label: "Category", value: "Home · 8%", tone: "flag" },
      { label: "Should be", value: "Bags · 10%" },
    ],
    fix: { from: "Home · 8%", to: "Bags · 10%", tell: "Aisha is told the commission is 10% for bags, not 8%." },
  },
];

/** Posts from trusted creators, offered for bulk publishing. */
export const BULK_POSTS: ModItem[] = [
  {
    id: "behind-the-loom",
    kind: "post",
    title: "Behind the loom, part 2",
    name: "Behind the loom, part 2",
    creator: "yinka-adeyemi",
    category: "Post · video 1:10",
    waiting: 55,
    tags: [{ text: "Post", tone: "clay" }],
    thumb: `${P}av-yinka.jpg`,
    video: { poster: `${P}mod-aso.jpg`, length: "1:10" },
    caption: "Part two: setting up the warp for the next wrap.",
    tagged: [{ name: "Hand-woven aso-oke wrap", price: 52000, image: `${P}mod-aso.jpg` }],
    facts: [
      { label: "Speech in video", value: "Yoruba · auto-transcribed" },
      { label: "Music", value: "Original sound" },
      { label: "Faces shown", value: "Only Yinka · consent on file" },
    ],
    bulk: true,
  },
  {
    id: "thank-you-notes",
    kind: "post",
    title: "Thank-you notes going out",
    name: "Thank-you notes going out",
    creator: "fatima-bello-beads",
    category: "Post · 3 photos",
    waiting: 30,
    tags: [{ text: "Post", tone: "clay" }],
    thumb: `${P}mod-collar.jpg`,
    video: { poster: `${P}mod-collar.jpg`, length: "3 photos" },
    caption: "Every parcel this week gets a handwritten note 💛",
    tagged: [{ name: "Coral collar", price: 84000, image: `${P}mod-collar.jpg` }],
    facts: [
      { label: "Contact details", value: "None" },
      { label: "Faces shown", value: "None" },
    ],
    bulk: true,
  },
];

/** A live post a buyer reported. */
export const LIVE_REPORT: ModItem = {
  id: "packing-london",
  kind: "live-report",
  title: "“Packing orders for London” — reported",
  name: "Packing orders for London",
  creator: "fatima-bello-beads",
  category: "Post · video 0:35",
  waiting: 65,
  tags: [{ text: "Report", tone: "clay" }],
  thumb: `${P}mod-collar.jpg`,
  video: { poster: `${P}mod-collar.jpg`, length: "0:35" },
  caption: "Packing four orders for London today! Thank you all 💛",
  tagged: [{ name: "Coral collar", price: 84000, image: `${P}mod-collar.jpg` }],
  facts: [
    { label: "Reported for", value: "Shows a buyer's name and address", tone: "flag" },
    { label: "Seen", value: "1,240 views since 21:00" },
    { label: "Faces shown", value: "None" },
  ],
  report: { by: "a buyer", order: "", delivered: "", quote: "“At 0:18 you can read my full name and address on the label.”", photos: [] },
  note: "Not Fatima's intention — but private details must come down now. Hide it, and Fatima can repost with the label blurred.",
};

export const SPOT_CHECKS: { id: string; title: string; creator: string; image: string; live: number }[] = [
  { id: "coral-drop-earrings", title: "Coral drop earrings", creator: "fatima-bello-beads", image: `${P}mod-collar.jpg`, live: 14 * 60 + 30 },
  { id: "crochet-cushion", title: "Crochet cushion cover", creator: "adaeze-crochet", image: `${P}mod-crochet.jpg`, live: 15 * 60 + 2 },
  { id: "indigo-runner", title: "Indigo table runner", creator: "dala-indigo", image: `${P}mod-dyepit.jpg`, live: 23 * 60 + 37 },
  { id: "waist-beads-custom", title: "Waist beads, custom", creator: "fatima-bello-beads", image: "/studio/waist-beads.jpg", live: 24 * 60 + 12 },
];

export const ALL_ITEMS = [...ITEMS, ...BULK_POSTS, LIVE_REPORT];
export const findItem = (id: string) => ALL_ITEMS.find((item) => item.id === id);

export const COUNTS = { all: 128, products: 81, posts: 39, changes: 6, reports: 2, spot: 14 };
export const SLA_MINUTES = 6 * 60;

export const SEND_BACK_PRODUCT = [
  { key: "price", label: "Price looks wrong", line: "check the price" },
  { key: "making", label: "Making time looks too short", line: "check the making time" },
  { key: "cover", label: "Cover photo unclear", line: "add a clearer cover photo" },
  { key: "description", label: "Description doesn't match photos", line: "make the description match the photos" },
  { key: "category", label: "Wrong category", line: "pick the right category" },
  { key: "contact", label: "Contact details", line: "take out the phone number or link" },
];
export const SEND_BACK_POST = [
  { key: "contact", label: "Contact details", line: "take out the phone number or link" },
  { key: "caption", label: "Caption doesn't match", line: "make the caption match what's shown" },
  { key: "tagged", label: "Tagged pieces wrong", line: "tag only live pieces from your shop" },
  { key: "consent", label: "Someone shown without consent", line: "remove anyone who hasn't agreed to be shown" },
  { key: "private", label: "Private details visible", line: "blur any names or addresses" },
  { key: "cover", label: "Video or photos unclear", line: "upload a clearer video or photos" },
];

export function sendBackNote(item: ModItem, picked: string[]) {
  const list = item.kind === "product" || item.kind === "change" ? SEND_BACK_PRODUCT : SEND_BACK_POST;
  const lines = picked.map((key) => list.find((option) => option.key === key)?.line).filter(Boolean) as string[];
  if (!lines.length) return "";
  const joined = lines.length === 1 ? lines[0] : `${lines.slice(0, -1).join(", ")} and ${lines[lines.length - 1]}`;
  return `Please ${joined} on “${item.name}”, then send it again — it'll come straight back to the front of the queue.`;
}

/** What happens to the shop when a piece is removed. */
export const REMOVE_OPTIONS = [
  { key: "warn", label: "Warn only", line: "Keep selling — for a first, minor issue" },
  { key: "pause", label: "Pause selling and escalate", line: "All pieces hidden, no new orders, a lead decides within 24h" },
  { key: "suspend", label: "Suspend now", line: "Only for clear fraud — needs a lead to confirm" },
];

export const ACCRA_ORDERS = [
  { id: "FT-20377", who: "Ama O. · delivered", action: "Refund in full now", amount: 18000 },
  { id: "FT-20419", who: "not shipped", action: "Cancel and refund", amount: 18000 },
  { id: "FT-20431", who: "not shipped", action: "Cancel and refund", amount: 18000 },
];

export const LEAD_CASE = {
  creator: "accra-weave",
  pieces: 9,
  matches: 6,
  orders: 23,
  reports: 3,
  own: 3,
  reply: "“Some pieces I weave, some I buy to sell beside them. I didn't know this wasn't allowed.”",
  photos: [`${P}selfie.jpg`, `${P}aso-oke.jpg`, `${P}selfie.jpg`, `${P}mod-tote.jpg`, `${P}workshop.jpg`, `${P}selfie.jpg`, `${P}aso-oke.jpg`, `${P}mod-room.jpg`, `${P}selfie.jpg`],
  matched: [0, 1, 2, 3, 4, 5],
};

export const RECORDS: Record<string, { stats: { published: number; sentBack: number; removed: number; contact: number }; rows: { daysAgo: number; time?: string; decision: string; item: string; reason: string; by: string }[]; note: string }> = {
  "adaeze-crochet": {
    stats: { published: 58, sentBack: 2, removed: 0, contact: 1 },
    rows: [
      { daysAgo: 19, decision: "Published", item: "Crochet cushion cover", reason: "spot check", by: "Amaka E." },
      { daysAgo: 36, decision: "Sent back", item: "Sand throw, large", reason: "cover photo too dark", by: "Chidinma O." },
      { daysAgo: 53, decision: "Published", item: "Moss blanket", reason: "", by: "Tunde B." },
    ],
    note: "A third contact-details send-back pauses Adaeze's posting for 7 days. Product listings aren't affected.",
  },
};

/** First listings get a tighter 5h window; everything else 6h. */
export function slaFor(minutes: number, limit = SLA_MINUTES) {
  const left = limit - minutes;
  const fmt = (value: number) => {
    const hours = Math.floor(value / 60);
    const rest = value % 60;
    return hours ? `${hours}h ${String(rest).padStart(2, "0")}m` : `${rest}m`;
  };
  return left >= 0 ? { text: `${fmt(left)} left`, over: false, soon: left < 150 } : { text: `over by ${fmt(-left)}`, over: true, soon: true };
}
