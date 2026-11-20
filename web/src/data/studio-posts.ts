// The creator's posts: making-of videos and photos that appear in the buyer
// feed and on the shop, each tagged with the pieces it shows.

export type PostStatus = "live" | "review" | "sentback" | "draft" | "scheduled" | "removed";
export type PostKind = "making" | "piece" | "restock" | "studio";

export type StudioPost = {
  id: string;
  kind: PostKind;
  /** Video or a set of photos. */
  media: "video" | "photos";
  /** Seconds, for video. */
  seconds?: number;
  /** Cover first; stand-in stills until uploads are real. */
  images: string[];
  /** The short name shown on cards and pages. */
  title: string;
  caption: string;
  pieces: string[];
  tags: string[];
  status: PostStatus;
  posted?: string;
  pinned?: boolean;
  /** Taken out of the feed, or hidden everywhere. */
  hidden?: "feed" | "everywhere";
  views: number;
  likes: number;
  saves: number;
  orders: number;
  /** Naira paid to the creator for orders that came from the post. */
  earned?: number;
  newFollowers?: number;
  watchedToEnd?: number;
  viewsByDay?: number[];
  tapped?: { piece: string; taps: number; orders: number }[];
  where?: [string, number][];
  review?: { line: string; submittedAt?: number; sent?: string };
  sentBack?: { note: string; at: string };
  schedule?: { iso: string; label: string };
  draft?: { line: string; step: "media" | "caption" | "when" };
  removed?: { at: string; why: string; notice: string; appealed?: boolean };
  /** A caption change waiting for review; the old caption stays up. */
  change?: { caption: string; at: number };
  /** Set when review approves it on this device, for the "it's live" moment. */
  approvedAt?: number;
  share?: { pin: boolean; followers: boolean; whatsapp: boolean };
  sound?: boolean;
  /** Video upload: how far it got, and whether it's waiting for Wi-Fi. */
  upload?: { file: string; size: string; progress: number; failed?: boolean; wifi?: boolean; dropAt?: number };
  /** Which video frame is the cover. */
  coverIndex?: number;
  trim?: [number, number];
  /** Saved while offline; sent for review when the connection is back. */
  queued?: boolean;
};

const beads = "/studio/beads.jpg";
const hats = "/studio/waist-beads.jpg";
const hands = "/studio/hands.jpg";

const decay = (peak: number) => Array.from({ length: 14 }, (_, day) => Math.round(day === 0 ? peak * 0.25 : peak * Math.max(0.12, 1.15 - 0.09 * day - (day < 3 ? 0 : 0.15))));

export const seedPosts: StudioPost[] = [
  {
    id: "coral-collar-stringing",
    kind: "making",
    media: "video",
    seconds: 40,
    images: [beads, hats, beads, hands],
    title: "Stringing the coral collar",
    caption: "Stringing the coral collar — 400 beads, one at a time. This one is going to a wedding in London.",
    pieces: ["coral-collar", "brass-cuff"],
    tags: ["beadwork", "coral", "bridal", "Kano"],
    status: "live",
    posted: "Tue 28 Oct",
    pinned: true,
    views: 8420,
    likes: 1106,
    saves: 312,
    orders: 7,
    earned: 540960,
    newFollowers: 148,
    watchedToEnd: 62,
    viewsByDay: decay(1400),
    tapped: [
      { piece: "coral-collar", taps: 452, orders: 5 },
      { piece: "brass-cuff", taps: 188, orders: 2 },
    ],
    where: [
      ["United Kingdom", 38],
      ["Nigeria", 34],
      ["United States", 17],
      ["Elsewhere", 11],
    ],
  },
  {
    id: "brass-cuffs-polished",
    kind: "piece",
    media: "photos",
    images: [hats, hands, beads, hats],
    title: "New brass cuffs, just polished",
    caption: "New brass cuffs, just polished. Two left in this finish.",
    pieces: ["brass-cuff"],
    tags: ["brass", "Kano"],
    status: "live",
    posted: "Sat 25 Oct",
    views: 3180,
    likes: 402,
    saves: 96,
    orders: 3,
    earned: 66240,
    newFollowers: 41,
    viewsByDay: decay(560),
    tapped: [{ piece: "brass-cuff", taps: 210, orders: 3 }],
    where: [
      ["Nigeria", 52],
      ["United Kingdom", 27],
      ["United States", 12],
      ["Elsewhere", 9],
    ],
  },
  {
    id: "stacking-colours",
    kind: "making",
    media: "video",
    seconds: 40,
    images: [hands, beads, hats],
    title: "How I match colours for a stacking set",
    caption: "How I match colours for a stacking set — I lay every bead out first.",
    pieces: ["stacking-cuffs", "waist-beads", "brass-cuff"],
    tags: ["beadwork", "colour"],
    status: "live",
    posted: "Wed 22 Oct",
    views: 5640,
    likes: 790,
    saves: 188,
    orders: 5,
    earned: 165600,
    newFollowers: 92,
    watchedToEnd: 54,
    viewsByDay: decay(900),
    tapped: [
      { piece: "stacking-cuffs", taps: 301, orders: 4 },
      { piece: "waist-beads", taps: 120, orders: 1 },
    ],
    where: [
      ["United Kingdom", 41],
      ["Nigeria", 30],
      ["United States", 20],
      ["Elsewhere", 9],
    ],
  },
  {
    id: "kofar-mata-friday",
    kind: "studio",
    media: "photos",
    images: [hands, hats, beads, hands],
    title: "Our Friday in Kofar Mata",
    caption: "Our Friday in Kofar Mata — four of us, one long table.",
    pieces: [],
    tags: ["Kano", "studio"],
    status: "live",
    posted: "Fri 17 Oct",
    views: 2210,
    likes: 366,
    saves: 41,
    orders: 0,
    newFollowers: 37,
    viewsByDay: decay(380),
    where: [
      ["Nigeria", 48],
      ["United Kingdom", 31],
      ["Elsewhere", 21],
    ],
  },
  {
    id: "coral-drops",
    kind: "making",
    media: "video",
    seconds: 40,
    images: [beads, hats],
    title: "Coral drops, start to finish in 40 seconds",
    caption: "Coral drops, start to finish in 40 seconds.",
    pieces: ["coral-earrings"],
    tags: ["coral", "earrings"],
    status: "live",
    posted: "Mon 13 Oct",
    views: 6900,
    likes: 944,
    saves: 205,
    orders: 6,
    earned: 110400,
    newFollowers: 120,
    watchedToEnd: 71,
    viewsByDay: decay(1100),
    tapped: [{ piece: "coral-earrings", taps: 390, orders: 6 }],
    where: [
      ["United Kingdom", 36],
      ["Nigeria", 35],
      ["United States", 18],
      ["Elsewhere", 11],
    ],
  },
  {
    id: "hoops-back",
    kind: "restock",
    media: "photos",
    images: [hats, beads],
    title: "Back in stock: brass hoops",
    caption: "Back in stock: brass hoops. Seven ready to ship this week.",
    pieces: ["brass-hoops"],
    tags: ["brass", "earrings"],
    status: "live",
    posted: "Thu 9 Oct",
    views: 1480,
    likes: 190,
    saves: 18,
    orders: 4,
    earned: 38640,
    newFollowers: 12,
    viewsByDay: decay(260),
    tapped: [{ piece: "brass-hoops", taps: 140, orders: 4 }],
    where: [
      ["Nigeria", 61],
      ["United Kingdom", 22],
      ["Elsewhere", 17],
    ],
  },
  {
    id: "polishing-brass",
    kind: "making",
    media: "video",
    seconds: 35,
    images: [hats, hands],
    title: "Polishing brass — the part nobody sees",
    caption: "Polishing brass — the part nobody sees. Twenty minutes per cuff.",
    pieces: ["brass-cuff"],
    tags: ["brass"],
    status: "review",
    views: 0,
    likes: 0,
    saves: 0,
    orders: 0,
    review: { line: "We check it's your own work, the video is clear, and tagged pieces match. Usually live within 6 hours.", sent: "40 minutes ago" },
  },
  {
    id: "bridal-whatsapp",
    kind: "piece",
    media: "video",
    seconds: 30,
    images: [hands, beads],
    title: "Bridal set — order yours on WhatsApp",
    caption: "Bridal set — order yours on WhatsApp, message me for prices.",
    pieces: [],
    tags: ["bridal"],
    status: "sentback",
    views: 0,
    likes: 0,
    saves: 0,
    orders: 0,
    sentBack: {
      note: "The caption asks buyers to order on WhatsApp. Orders need to go through FITS so the buyer is protected. Edit the caption and resend.",
      at: "today 10:02",
    },
  },
  {
    id: "wedding-season",
    kind: "piece",
    media: "photos",
    images: [beads, hats, hands],
    title: "Wedding season: three collars, three brides",
    caption: "Wedding season: three collars, three brides.",
    pieces: ["coral-collar"],
    tags: ["bridal", "coral"],
    status: "scheduled",
    views: 0,
    likes: 0,
    saves: 0,
    orders: 0,
    schedule: { iso: "2026-11-29T09:00", label: "Sat 29 Nov, 9:00am UK time" },
  },
  {
    id: "untitled-video",
    kind: "making",
    media: "video",
    seconds: 52,
    images: [hands],
    title: "Untitled video",
    caption: "",
    pieces: [],
    tags: [],
    status: "draft",
    views: 0,
    likes: 0,
    saves: 0,
    orders: 0,
    draft: { line: "Video uploaded on your phone on Mon 3 Nov · 0:52", step: "caption" },
    upload: { file: "VID_20251103.mp4", size: "61 MB", progress: 100 },
  },
  {
    id: "bridal-set-removed",
    kind: "piece",
    media: "video",
    seconds: 28,
    images: [hands],
    title: "Bridal set",
    caption: "Bridal set for this season.",
    pieces: [],
    tags: ["bridal"],
    status: "removed",
    posted: "Mon 3 Nov",
    views: 640,
    likes: 41,
    saves: 9,
    orders: 0,
    removed: {
      at: "Wed 5 Nov",
      why: "Two buyers reported it, and the review team found the bead set in it is also sold by another shop with the same photos.",
      notice: "this is a first notice — nothing else changes",
    },
  },
];

export function postsFor(email: string): StudioPost[] {
  return email === "fatimabello@gmail.com" ? seedPosts : [];
}

export const POST_KINDS: { id: PostKind; title: string; sub: string; media: "video" | "photos"; image: string }[] = [
  { id: "making", title: "Making-of video", sub: "Your hands at work, 15–60 seconds", media: "video", image: beads },
  { id: "piece", title: "New piece", sub: "Photos of something just finished", media: "photos", image: hats },
  { id: "restock", title: "Back in stock", sub: "Let followers know it's available again", media: "photos", image: hands },
  { id: "studio", title: "Your studio", sub: "The place and the people behind the work", media: "photos", image: hands },
];

export const CRAFT_TAGS = ["beadwork", "coral", "bridal", "Kano", "brass", "made to order", "earrings", "colour", "studio"];
export const FOLLOWERS = 1840;
export const MAX_SECONDS = 60;

/** Things a caption can't contain, with why. */
export function captionProblem(caption: string) {
  if (/https?:\/\/|www\.|\.(com|ng|co)\b/i.test(caption)) return "Links aren't allowed — buyers tap the tagged pieces instead.";
  if (/(\+?\d[\d\s().-]{6,}\d)/.test(caption) && (caption.match(/(\+?\d[\d\s().-]{6,}\d)/)?.[0].replace(/\D/g, "").length ?? 0) >= 7)
    return "Phone numbers aren't allowed — buyers message you through FITS.";
  if (/whats\s?app|dm (me|to order)|order (on|via) (ig|instagram)/i.test(caption)) return "Asking buyers to order on WhatsApp or elsewhere isn't allowed — orders go through FITS so they're protected.";
  return null;
}

/** "Stringing the coral collar — 400 beads…" → "Stringing the coral collar" */
export function titleFrom(caption: string) {
  const first = caption.split(/ — |\. |\n/)[0].trim();
  return first.length > 48 ? `${first.slice(0, 46).trim()}…` : first || "Untitled post";
}
