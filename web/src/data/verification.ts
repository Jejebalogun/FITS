// Creator verification: the applications waiting for an ops check, and the
// facts each check shows. Times are kept as hours before now so the queue
// always reads the same whatever day the demo is opened.

export type CheckKey = "id" | "face" | "name" | "craft" | "handmade" | "payout";
export type CheckRow = { label: string; value: string; tone?: "ok" | "flag" };
export type Photo = { image: string; caption: string; label?: string; flag?: string };

export type Applicant = {
  id: string;
  shop: string;
  holder: string;
  first: string;
  city: string;
  craft: string;
  commission: number;
  idType: "NIN" | "BVN";
  /** Hours since the application (or resubmission, or appeal) arrived. */
  waiting: number;
  avatar: string;
  resubmitted?: boolean;
  /** Someone already has it open. */
  heldBy?: { name: string; first: string; minutes: number };
  mine?: boolean;
  /** Ticked in an earlier visit. */
  ticked?: CheckKey[];
  /** Flagged by the automatic checks. */
  flags?: CheckKey[];
  idPhotos: Photo[];
  identity: CheckRow[];
  identityNote?: string;
  craftPhotos: Photo[];
  craftRows: CheckRow[];
  story: string;
  /** Shown with `?demo=flagged` on the craft tab. */
  onlineMatch?: { photo: string; source: string; note: string };
  payout: CheckRow[];
  drafts: number;
  history: { hoursAgo: number; title: string; detail: string }[];
  linked?: { name: string; first: string; line: string; href: string };
  resubmission?: { asked: string; what: string; before: string; after: string; hoursAgo: number; rows: CheckRow[] };
  /** What the ask-for-info form starts with. */
  askFor?: AskKey[];
  nameNote?: string;
  /** What the reject form starts with. */
  reject?: { reason: RejectKey; line: string };
  appeal?: { by: string; on: string; reason: string; quote: string; said: string; photos: Photo[] };
};

export const SLA_HOURS = 24;
/** The whole queue; only the oldest are loaded in this demo. */
export const QUEUE_TOTAL = 34;
export const QUEUE_OVER = 9;
export const QUEUE_RESUBMITTED = 3;
export const QUEUE_DUE = 12;
export const QUEUE_MINE = 4;
export const FEE = 5000;

const P = "/ops/";

const identityRows = (nin: string, record: string, applied: string, match: number, flags: { name?: boolean; face?: boolean } = {}): CheckRow[] => [
  { label: `NIN ${nin} found on the NIMC register`, value: "✓ Valid", tone: "ok" },
  { label: "Name on record", value: record },
  { label: "Name on application", value: applied, tone: flags.name ? "flag" : undefined },
  { label: "Selfie vs NIMC photo", value: flags.face ? `${match}% — LOW` : `${match}% match`, tone: flags.face ? "flag" : undefined },
  { label: "Liveness check (blink and turn)", value: "✓ Passed", tone: "ok" },
  { label: "Phone number registered to this NIN", value: "✓ Same number", tone: "ok" },
];

const idPhotos: Photo[] = [
  { image: `${P}id-slip.jpg`, caption: "", label: "NIN slip · uploaded" },
  { image: `${P}selfie.jpg`, caption: "", label: "Selfie · taken in app" },
  { image: `${P}selfie.jpg`, caption: "", label: "NIN record photo · NIMC" },
];

const craftRows = (first: string, category: string, commission: number, place: string): CheckRow[] => [
  { label: "Reverse image search", value: "No matches online" },
  { label: "Photo metadata", value: `Taken on Tecno Spark 10 · ${place} · Nov` },
  { label: "Same photos used by another FITS creator", value: "None" },
  { label: `Category ${first} applied for`, value: `${category} · ${commission}% commission` },
];

const payoutRows = (bank: string, name: string): CheckRow[] => [
  { label: "Bank", value: bank },
  { label: "Account name from the bank", value: name },
  { label: "Matches the NIN record", value: "✓ Yes", tone: "ok" },
  { label: "Used by another FITS account", value: "No" },
];

const applied = (hours: number) => ({ hoursAgo: hours, title: "Applied", detail: "NIN, 3 samples, Moniepoint account, ₦5,000 paid" });

export const APPLICANTS: Applicant[] = [
  {
    id: "aba-footwear",
    shop: "Aba Footwear",
    holder: "Chinedu Okoro",
    first: "Chinedu",
    city: "Aba, Abia",
    craft: "Footwear",
    commission: 10,
    idType: "NIN",
    waiting: 76,
    avatar: `${P}av-aba.jpg`,
    resubmitted: true,
    ticked: ["id", "face", "name", "craft", "handmade"],
    idPhotos,
    identity: identityRows("4410 2286 15", "OKORO, CHINEDU", "Chinedu Okoro", 94),
    craftPhotos: [
      { image: "/studio/hands.jpg", caption: "Stitching an upper · in progress" },
      { image: `${P}kaftan.jpg`, caption: "Hand-dyed leather · finished" },
      { image: `${P}workshop.jpg`, caption: "Workshop · Chinedu in shot" },
    ],
    craftRows: craftRows("Chinedu", "Footwear", 10, "Aba"),
    story: "I learnt from my father at Ariaria market. Every pair is cut, stitched and finished by me and one apprentice.",
    payout: payoutRows("Moniepoint MFB", "OKORO CHINEDU"),
    drafts: 6,
    history: [
      { hoursAgo: 2, title: "Resubmitted", detail: "— new ID photo, clearer" },
      { hoursAgo: 57, title: "You asked for more info", detail: "“ID photo is blurred — please retake in daylight”" },
      applied(76),
    ],
    linked: { name: "Ngozi Okoro", first: "Ngozi", line: "Same phone · 6 purchases · no disputes · likely family", href: "/admin/buyers/ngozi" },
    resubmission: {
      asked: "ID photo is blurred — please retake in daylight",
      what: "NIN slip photo",
      before: `${P}id-blurry.jpg`,
      after: `${P}id-slip.jpg`,
      hoursAgo: 2,
      rows: [
        { label: "NIN found on the NIMC register", value: "✓ Valid", tone: "ok" },
        { label: "Selfie vs NIMC photo", value: "94% match" },
      ],
    },
  },
  {
    id: "dala-indigo",
    shop: "Dala Indigo",
    holder: "Musa Abdullahi",
    first: "Musa",
    city: "Kano",
    craft: "Adire and textiles",
    commission: 10,
    idType: "BVN",
    waiting: 49,
    avatar: `${P}av-dala.jpg`,
    heldBy: { name: "Tunde B.", first: "Tunde", minutes: 6 },
    idPhotos,
    identity: identityRows("BVN 2210 4471 903", "ABDULLAHI, MUSA", "Musa Abdullahi", 92).map((row, index) => (index === 0 ? { ...row, label: "BVN 2210 4471 903 matched with the bank" } : row)),
    craftPhotos: [
      { image: `${P}kaftan.jpg`, caption: "Indigo cloth · in the dye pit" },
      { image: `${P}aso-oke.jpg`, caption: "Finished wrapper" },
      { image: `${P}workshop.jpg`, caption: "Dye pits at Kofar Mata · Musa in shot" },
    ],
    craftRows: craftRows("Musa", "Adire and textiles", 10, "Kano"),
    story: "My family has worked the Kofar Mata dye pits for four generations.",
    payout: payoutRows("Jaiz Bank", "ABDULLAHI MUSA"),
    drafts: 3,
    history: [applied(49)],
  },
  {
    id: "yinka-adeyemi",
    shop: "Yinka Adeyemi",
    holder: "Yinka Adeyemi",
    first: "Yinka",
    city: "Ilorin, Kwara",
    craft: "Adire and aso-oke",
    commission: 10,
    idType: "NIN",
    waiting: 46,
    avatar: `${P}av-yinka.jpg`,
    mine: true,
    ticked: ["id", "face", "name"],
    idPhotos,
    identity: identityRows("2841 9930 22", "ADEYEMI, YINKA ABOSEDE", "Yinka Adeyemi", 96),
    craftPhotos: [
      { image: `${P}kaftan.jpg`, caption: "Indigo kaftan · in progress, dye pit" },
      { image: `${P}aso-oke.jpg`, caption: "Aso-oke wrap · finished" },
      { image: `${P}workshop.jpg`, caption: "Workshop · Yinka in shot" },
    ],
    craftRows: craftRows("Yinka", "Adire and aso-oke", 10, "Ilorin"),
    story: "“My aunt had a loom in her compound. I was eight the first time she let me pass the shuttle. I still use her patterns, in colours she'd have called loud.”",
    onlineMatch: { photo: `${P}aso-oke.jpg`, source: "AliExpress · Mar 2025", note: "Same photo, cropped. Yinka's other two samples are clearly Yinka's own." },
    payout: payoutRows("Moniepoint MFB", "ADEYEMI YINKA A."),
    drafts: 4,
    history: [applied(46)],
  },
  {
    id: "nupe-glass",
    shop: "Nupe Glass",
    holder: "Halima Bida",
    first: "Halima",
    city: "Bida, Niger",
    craft: "Beadwork",
    commission: 10,
    idType: "NIN",
    waiting: 32,
    avatar: `${P}av-nupe.jpg`,
    idPhotos,
    identity: identityRows("3102 7745 60", "BIDA, HALIMA", "Halima Bida", 95),
    craftPhotos: [
      { image: "/studio/beads.jpg", caption: "Glass beads · cooling" },
      { image: "/studio/waist-beads.jpg", caption: "Strung beads · finished" },
      { image: `${P}workshop.jpg`, caption: "Furnace · Halima in shot" },
    ],
    craftRows: craftRows("Halima", "Beadwork", 10, "Bida"),
    story: "Bida glass is melted from bottles. I learnt at the Masaga furnaces and still buy my glass there.",
    payout: payoutRows("Access Bank", "BIDA HALIMA"),
    drafts: 5,
    history: [applied(32)],
  },
  {
    id: "lagos-lace",
    shop: "Lagos Lace House",
    holder: "Bisi Coker",
    first: "Bisi",
    city: "Lagos",
    craft: "Fashion",
    commission: 12,
    idType: "NIN",
    waiting: 26,
    avatar: `${P}av-lagos-lace.jpg`,
    ticked: ["id", "face", "name"],
    idPhotos,
    identity: identityRows("1985 3302 47", "COKER, ABISOLA", "Bisi Coker", 93),
    craftPhotos: [
      { image: `${P}aso-oke.jpg`, caption: "Lace panel · finished" },
      { image: `${P}kaftan.jpg`, caption: "Lace kaftan · finished" },
      { image: `${P}workshop.jpg`, caption: "Studio · Bisi in shot" },
    ],
    craftRows: craftRows("Bisi", "Fashion", 12, "Lagos"),
    story: "Lagos Lace House makes party lace for owambe season.",
    payout: payoutRows("GTBank", "COKER ABISOLA"),
    drafts: 8,
    history: [applied(26)],
    reject: { reason: "handmade", line: "The lace in your samples is machine-embroidered. If you also make hand-beaded pieces, you're welcome to apply again with those." },
  },
  {
    id: "sokoto-leather",
    shop: "Sokoto Leather House",
    holder: "Zainab Garba",
    first: "Zainab",
    city: "Sokoto",
    craft: "Bags",
    commission: 10,
    idType: "NIN",
    waiting: 20,
    avatar: `${P}av-kurmi.jpg`,
    idPhotos,
    identity: identityRows("2207 5518 40", "GARBA, ZAINAB", "Zainab Garba", 96),
    craftPhotos: [
      { image: "/studio/hands.jpg", caption: "Tooling a flap · in progress" },
      { image: `${P}kaftan.jpg`, caption: "Goatskin tote · finished" },
      { image: `${P}workshop.jpg`, caption: "Tannery · Zainab in shot" },
    ],
    craftRows: craftRows("Zainab", "Bags", 10, "Sokoto"),
    story: "Red Sokoto goatskin, tanned the old way. I make every bag from the hide up.",
    payout: payoutRows("Moniepoint MFB", "GARBA ZAINAB"),
    drafts: 4,
    history: [applied(20)],
  },
  {
    id: "ijebu-beads",
    shop: "Ijebu Beads",
    holder: "Folake Adebayo",
    first: "Folake",
    city: "Ijebu-Ode, Ogun",
    craft: "Beadwork",
    commission: 10,
    idType: "NIN",
    waiting: 14,
    avatar: `${P}av-ijebu.jpg`,
    ticked: ["id"],
    flags: ["face", "name"],
    idPhotos,
    identity: identityRows("3319 0042 81", "ADEBAYO, FOLASHADE", "Folake Adebayo", 71, { name: true, face: true }),
    identityNote: "“Folake” is a common short form of “Folashade”, and a 71% match is often bad lighting. Ask for a new selfie in daylight and a short note on the name.",
    craftPhotos: [
      { image: "/studio/beads.jpg", caption: "Coral collar · finished" },
      { image: "/studio/waist-beads.jpg", caption: "Waist beads · finished" },
      { image: `${P}workshop.jpg`, caption: "Bench · Folake in shot" },
    ],
    craftRows: craftRows("Folake", "Beadwork", 10, "Ijebu-Ode"),
    story: "I string coral and brass the way my grandmother did for chiefs' wives in Ijebu.",
    payout: payoutRows("Wema Bank", "ADEBAYO FOLASHADE"),
    drafts: 7,
    history: [applied(14)],
    askFor: ["selfie", "name"],
    nameNote: "tell us if “Folake” is short for the Folashade on your NIN — a line is enough",
  },
  {
    id: "udi-crochet",
    shop: "Udi Crochet Studio",
    holder: "Chiamaka Nwosu",
    first: "Chiamaka",
    city: "Enugu",
    craft: "Crochet",
    commission: 10,
    idType: "NIN",
    waiting: 9,
    avatar: `${P}av-adaeze.jpg`,
    idPhotos,
    identity: identityRows("4078 1123 59", "NWOSU, CHIAMAKA", "Chiamaka Nwosu", 97),
    craftPhotos: [
      { image: "/studio/hands.jpg", caption: "Crochet top · in progress" },
      { image: `${P}aso-oke.jpg`, caption: "Two-tone dress · finished" },
      { image: `${P}workshop.jpg`, caption: "Studio · Chiamaka in shot" },
    ],
    craftRows: craftRows("Chiamaka", "Crochet", 10, "Enugu"),
    story: "I crochet every piece by hand with cotton from Kano.",
    payout: payoutRows("Kuda MFB", "NWOSU CHIAMAKA"),
    drafts: 9,
    history: [applied(9)],
  },
  {
    id: "benin-bronze",
    shop: "Benin Bronze Studio",
    holder: "Osas Igbinedion",
    first: "Osas",
    city: "Benin City, Edo",
    craft: "Home and art",
    commission: 12,
    idType: "NIN",
    waiting: 3,
    avatar: `${P}av-benin.jpg`,
    idPhotos,
    identity: identityRows("1650 8890 32", "IGBINEDION, OSARETIN", "Osas Igbinedion", 95),
    craftPhotos: [
      { image: `${P}workshop.jpg`, caption: "Lost-wax mould · in progress" },
      { image: "/studio/hands.jpg", caption: "Finishing a head · in progress" },
      { image: `${P}kaftan.jpg`, caption: "Igun Street workshop · Osas in shot" },
    ],
    craftRows: craftRows("Osas", "Home and art", 12, "Benin City"),
    story: "Our family casts on Igun Street, as it has since the guild began.",
    payout: payoutRows("Zenith Bank", "IGBINEDION OSARETIN"),
    drafts: 2,
    history: [applied(3)],
  },
];

/** An appeal against an earlier rejection. */
export const APPEAL: Applicant = {
  id: "ikorodu-lace",
  shop: "Ikorodu Lace Co.",
  holder: "Bimpe Lawal",
  first: "Bimpe",
  city: "Lagos",
  craft: "Fashion",
  commission: 12,
  idType: "NIN",
  waiting: 5,
  avatar: `${P}av-lagos-lace.jpg`,
  ticked: ["id", "face", "name"],
  idPhotos,
  identity: identityRows("2290 6614 03", "LAWAL, ABIMBOLA", "Bimpe Lawal", 94),
  craftPhotos: [
    { image: `${P}aso-oke.jpg`, caption: "Beaded lace · finished" },
    { image: `${P}selfie.jpg`, caption: "Lace kaftan · finished" },
    { image: `${P}workshop.jpg`, caption: "Studio · Bimpe in shot" },
  ],
  craftRows: craftRows("Bimpe", "Fashion", 12, "Ikorodu"),
  story: "Beaded lace for weddings, sewn in Ikorodu.",
  payout: payoutRows("GTBank", "LAWAL ABIMBOLA"),
  drafts: 6,
  history: [
    { hoursAgo: 5, title: "Appealed", detail: "— added a hand-beading close-up and a 40s video" },
    { hoursAgo: 28 * 24, title: "Amaka E. rejected", detail: "— not handmade" },
    applied(29 * 24),
  ],
  appeal: {
    by: "Amaka E.",
    on: "12 Nov",
    reason: "Rejected — not handmade",
    said: "“The lace in your samples is machine-embroidered.”",
    quote: "“The base lace is bought, yes, but every bead and sequin is sewn by hand by me and two apprentices. I've added a video.”",
    photos: [
      { image: `${P}aso-oke.jpg`, caption: "New · hand-beading close-up" },
      { image: `${P}selfie.jpg`, caption: "New · 40s video of the work", label: "Video" },
      { image: `${P}workshop.jpg`, caption: "Bimpe's workshop" },
    ],
  },
};

export const ALL_CASES = [APPEAL, ...APPLICANTS];

export function findApplicant(id: string) {
  return ALL_CASES.find((item) => item.id === id);
}

// --- Asking for more info --------------------------------------------------

export type AskKey = "selfie" | "id" | "name" | "making" | "payout" | "other";

export const ASK_OPTIONS: { id: AskKey; label: (first: string) => string; short: string }[] = [
  { id: "selfie", label: () => "A new selfie in daylight", short: "a new selfie" },
  { id: "id", label: (first) => `A clearer photo of ${first}'s ID`, short: "a clearer ID photo" },
  { id: "name", label: (first) => `Proof the name is ${first}'s`, short: "proof of name" },
  { id: "making", label: () => "A photo of a piece being made", short: "a making photo" },
  { id: "payout", label: () => "A different payout account", short: "a payout account in their name" },
  { id: "other", label: () => "Something else", short: "more info" },
];

const ASK_LINES: Record<AskKey, string> = {
  selfie: "please take a new selfie facing a window",
  id: "please send a clearer photo of your ID, taken in daylight",
  name: "tell us how the name on your application matches your ID — a line is enough",
  making: "send a photo of one of your pieces being made",
  payout: "add a payout account in your own name",
  other: "",
};

const COUNT = ["", "One quick thing", "Two quick things", "Three quick things", "Four quick things", "Five quick things"];

/** The message the creator gets, written from what's ticked. */
export function askMessage(applicant: Applicant, picked: AskKey[]) {
  const lines = picked
    .map((key) => (key === "name" && applicant.nameNote ? applicant.nameNote : ASK_LINES[key]))
    .filter(Boolean);
  if (!lines.length) return `Hi ${applicant.first}, thanks for applying. Before we can approve you, `;
  const joined = lines.length === 1 ? lines[0] : `${lines.slice(0, -1).join(", ")}, and ${lines[lines.length - 1]}`;
  return `Hi ${applicant.first}, thanks for applying. ${COUNT[lines.length]} before we can approve you: ${joined}.`;
}

export const WAITING_SEEDS: { id: string; shop: string; holder: string; avatar: string; askedFor: string; daysAgo: number }[] = [
  { id: "oyo-drums", shop: "Oyo Talking Drums", holder: "Kunle Ajayi", avatar: `${P}av-oyo.jpg`, askedFor: "Photo of a drum being made", daysAgo: 1 },
  { id: "onitsha-brass", shop: "Onitsha Brass Works", holder: "Emeka Obi", avatar: `${P}av-onitsha.jpg`, askedFor: "Clearer ID photo", daysAgo: 12 },
  { id: "ikot-raffia", shop: "Ikot Raffia", holder: "Ime Udo", avatar: `${P}av-ikot.jpg`, askedFor: "Payout account in Ime's name", daysAgo: 14 },
];
export const CLOSE_AFTER_DAYS = 14;

// --- Rejecting ------------------------------------------------------------------

export type RejectKey = "handmade" | "resold" | "fake" | "outside";

export const REJECT_REASONS: { id: RejectKey; label: string; line: string; refund: boolean; badge: string; sent: string }[] = [
  { id: "handmade", label: "Not handmade", line: "Machine-made or factory work — not what FITS sells", refund: true, badge: "Not handmade", sent: "FITS only sells handmade work" },
  { id: "resold", label: "Resold work", line: "Pieces bought from someone else and resold", refund: false, badge: "Resold", sent: "FITS only sells work made by the person who lists it" },
  { id: "fake", label: "Documents fake or someone else's", line: "Blocks this NIN and phone from applying again", refund: false, badge: "Documents", sent: "the documents you sent didn't check out" },
  { id: "outside", label: "Outside what we sell", line: "e.g. food, cosmetics without NAFDAC number", refund: true, badge: "Outside FITS", sent: "what you make is outside what FITS sells" },
];

export function rejectMessage(reason: RejectKey, line: string) {
  const picked = REJECT_REASONS.find((item) => item.id === reason)!;
  const fee = picked.refund ? `Your ₦${FEE.toLocaleString("en-NG")} fee is on its way back to you.` : `The ₦${FEE.toLocaleString("en-NG")} fee isn't refunded for this reason.`;
  return `We couldn't approve your shop this time — ${picked.sent}. ${line.trim() ? `${line.trim()} ` : ""}${fee}`;
}

// --- Time -----------------------------------------------------------------------

export function waitLabel(hours: number) {
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return days ? `${days}d ${rest}h` : `${hours}h`;
}

export function waitWords(hours: number) {
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  const part = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;
  return days ? `${part(days, "day")} ${part(rest, "hour")}` : part(rest, "hour");
}

export function slaLabel(hours: number) {
  if (hours < SLA_HOURS) return { text: `${SLA_HOURS - hours}h left`, over: false };
  const over = hours - SLA_HOURS;
  return { text: `over by ${over >= 24 ? `${Math.floor(over / 24)}d` : `${over}h`}`, over: true };
}

export function hoursAgo(hours: number, now = Date.now()) {
  return new Date(now - hours * 3_600_000);
}

export const dayLabel = (date: Date) => date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
export const timeLabel = (date: Date) => date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
