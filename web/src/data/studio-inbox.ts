// The creator's inbox: one conversation per buyer, each tied to one or more
// orders. Buyers can only write after ordering, so every thread has an order.

export type InboxMessage = {
  id: string;
  from: "buyer" | "creator" | "system";
  text: string;
  /** Heading it sits under: "Today", "Yesterday", "Sat 25 Oct". */
  day: string;
  at: string;
  /** Which order it's about, when the buyer has several. */
  order?: string;
  photos?: string[];
  /** The buyer asked to pay or talk outside FITS. */
  flag?: "outside";
  /** Sent from this device: still going, waiting for a connection, or failed. */
  status?: "waiting" | "failed";
};

export type InboxOrder = {
  id: string;
  label: string;
  /** "being made · due Thu 30 Oct" */
  status: string;
  /** Short name on the order chips: "Stacking cuffs". */
  chip?: string;
  /** To-accept orders link to the review, the rest to the job sheet. */
  toAccept?: boolean;
  image?: string;
};

export type InboxThread = {
  id: string;
  name: string;
  first: string;
  place: string;
  /** "3rd order with you" */
  history?: string;
  /** Under the name in the list: "Coral and brass collar · London". */
  listLine: string;
  /** Time shown in the list. */
  lastAt: string;
  orders: InboxOrder[];
  messages: InboxMessage[];
  unread?: number;
  /** Hours the buyer has been waiting for a reply. */
  waiting?: number;
  archived?: boolean;
  /** Order finished more than 30 days ago: no more messages. */
  closed?: boolean;
};

const beads = "/studio/beads.jpg";
const hats = "/studio/waist-beads.jpg";
const hands = "/studio/hands.jpg";

export const inboxThreads: InboxThread[] = [
  {
    id: "ifeoluwa",
    name: "Ifeoluwa Oladeni",
    first: "Ifeoluwa",
    place: "London, United Kingdom",
    listLine: "Coral and brass collar · London",
    lastAt: "11:31",
    orders: [{ id: "FT-20391", image: beads, label: "Coral and brass collar", status: "being made · due Thu 30 Oct" }],
    unread: 2,
    messages: [
      { id: "i1", from: "buyer", day: "Sat 25 Oct", at: "09:12", text: "Hi Fatima! Is a hook clasp possible? The magnet ones fall off on me." },
      { id: "i2", from: "creator", day: "Sat 25 Oct", at: "10:40", text: "Yes, of course. I'll use a brass hook to match, with 2 cm of extension chain." },
      { id: "i3", from: "buyer", day: "Sat 25 Oct", at: "10:52", text: "Oh yes please, that's perfect 🙏" },
      { id: "i4", from: "system", day: "Today", at: "11:20", text: "You posted a progress photo · seen" },
      { id: "i5", from: "creator", day: "Today", at: "11:20", text: "The front is strung. Clasp goes on tomorrow.", photos: [beads] },
      { id: "i6", from: "buyer", day: "Today", at: "11:24", text: "It's beautiful!! My sister is going to cry 😭" },
      { id: "i7", from: "buyer", day: "Today", at: "11:31", text: "Could the drops hang like this one? My sister saw it and loved it", photos: [hats] },
    ],
  },
  {
    id: "ngozi",
    name: "Ngozi Eze",
    first: "Ngozi",
    place: "Enugu, Nigeria",
    history: "3rd order with you",
    listLine: "2 orders · Enugu",
    lastAt: "Yesterday",
    waiting: 19,
    orders: [
      { id: "FT-20415", image: hats, label: "2 pieces · Stacking cuffs + Brass and bead cuff", chip: "Cuffs + pair", status: "to accept · 46 hours left", toAccept: true },
      { id: "FT-20402", image: hands, label: "Stacking cuffs, set of 3", chip: "Stacking cuffs", status: "to accept · 9 hours left", toAccept: true },
    ],
    messages: [
      { id: "n1", from: "buyer", day: "Mon 13 Oct", at: "14:20", order: "FT-20402", text: "Is the coral set still available in size M?" },
      { id: "n2", from: "creator", day: "Mon 13 Oct", at: "15:05", order: "FT-20402", text: "Yes it is — made to order in 3 days." },
      {
        id: "n3",
        from: "buyer",
        day: "Yesterday",
        at: "16:02",
        order: "FT-20415",
        text: "Hi Fatima, I ordered the cuffs and the pair. Can both come in one parcel? Saves my brother collecting twice.",
      },
    ],
  },
  {
    id: "amara",
    name: "Amara Obi",
    first: "Amara",
    place: "Lagos, Nigeria",
    listLine: "Brass and bead cuff · Lagos",
    lastAt: "Yesterday",
    waiting: 22,
    orders: [{ id: "FT-20377", image: hats, label: "Brass and bead cuff, pair", status: "ready · pickup tomorrow 10am–2pm" }],
    messages: [{ id: "a1", from: "buyer", day: "Yesterday", at: "17:40", text: "Is the rider coming today? I'm out after 4." }],
  },
  {
    id: "halima",
    name: "Halima Musa",
    first: "Halima",
    place: "Abuja, Nigeria",
    listLine: "Waist beads, custom · Abuja",
    lastAt: "09:40",
    orders: [{ id: "FT-20366", image: hands, label: "Waist beads, custom length", status: "being made · new date Mon 3 Nov" }],
    messages: [
      { id: "h1", from: "buyer", day: "Today", at: "08:55", text: "No rush — I'd rather it's strong. Thank you for telling me!" },
      { id: "h2", from: "creator", day: "Today", at: "09:40", text: "Restringing now, photo tonight" },
    ],
  },
  {
    id: "kemi",
    name: "Kemi Ade",
    first: "Kemi",
    place: "Ibadan, Nigeria",
    listLine: "Coral drop earrings · Ibadan",
    lastAt: "Mon",
    orders: [{ id: "FT-20355", image: hats, label: "Coral drop earrings", status: "delivered · confirms 8 Nov" }],
    messages: [
      { id: "k1", from: "buyer", day: "Mon 3 Nov", at: "12:10", text: "Delivered, thank you so much! They're perfect." },
      { id: "k2", from: "creator", day: "Mon 3 Nov", at: "12:44", text: "So glad! Thank you Kemi 💛" },
    ],
  },
  {
    id: "zainab",
    name: "Zainab Musa",
    first: "Zainab",
    place: "Kaduna, Nigeria",
    listLine: "Stacking cuffs · Kaduna",
    lastAt: "10:02",
    orders: [{ id: "FT-20388", image: hands, label: "Stacking cuffs, set of 3", status: "ready · courier not booked" }],
    messages: [
      { id: "z1", from: "creator", day: "Yesterday", at: "18:10", text: "Your cuffs are ready — booking the courier for Friday 👍" },
      { id: "z2", from: "buyer", day: "Today", at: "09:44", text: "Thank you! I love them already from the photos." },
      { id: "z3", from: "creator", day: "Today", at: "09:50", text: "Thank you Zainab! Glad you love them." },
      {
        id: "z4",
        from: "buyer",
        day: "Today",
        at: "10:02",
        flag: "outside",
        text: "Can I just send the money to your bank directly next time? It's cheaper for both of us 🙂",
      },
    ],
  },
  {
    id: "tolu",
    name: "Tolu Ade",
    first: "Tolu",
    place: "Lagos, Nigeria",
    listLine: "Coral collar, short · Lagos",
    lastAt: "12 Sep",
    archived: true,
    closed: true,
    orders: [{ id: "FT-20198", image: beads, label: "Coral collar, short", status: "complete · paid 2 Oct" }],
    messages: [
      { id: "t1", from: "buyer", day: "12 Sep", at: "10:15", text: "Could the clasp be gold instead of brass?" },
      { id: "t2", from: "creator", day: "12 Sep", at: "11:02", text: "Yes — gold it is, no extra cost." },
    ],
  },
  {
    id: "chioma",
    name: "Chioma Obi",
    first: "Chioma",
    place: "Port Harcourt, Nigeria",
    listLine: "Brass hoop earrings · Port Harcourt",
    lastAt: "20 Oct",
    archived: true,
    orders: [{ id: "FT-20322", image: hats, label: "Brass hoop earrings", status: "complete · paid 20 Oct" }],
    messages: [
      { id: "c1", from: "buyer", day: "20 Oct", at: "09:30", text: "Got them today, they're lovely." },
      { id: "c2", from: "creator", day: "20 Oct", at: "10:05", text: "Thank you Chioma!" },
    ],
  },
  {
    id: "aisha",
    name: "Aisha Bello",
    first: "Aisha",
    place: "Kano, Nigeria",
    listLine: "Brass collar, plain · Kano",
    lastAt: "31 Oct",
    archived: true,
    orders: [{ id: "FT-20410", image: hats, label: "Brass collar, plain", status: "being made · due 6 Nov" }],
    messages: [
      { id: "s1", from: "creator", day: "31 Oct", at: "16:00", text: "Started yours today — ready by Thursday." },
      { id: "s2", from: "buyer", day: "31 Oct", at: "16:12", text: "Perfect, see you Friday" },
    ],
  },
];

export function inboxFor(email: string): InboxThread[] {
  return email === "fatimabello@gmail.com" ? inboxThreads : [];
}

export type SavedReply = { id: string; label: string; text: string };

export const DEFAULT_REPLIES: SavedReply[] = [
  { id: "r1", label: "Started it today", text: "Thank you! I've started making your piece today — I'll send a photo as it comes together." },
  { id: "r2", label: "It's ready to ship", text: "Your piece is finished and packed. The courier collects it tomorrow and you'll get tracking straight away." },
  { id: "r3", label: "I need a few more days", text: "I'm so sorry — I need a little more time to get this right. I'll send you a new date to agree." },
  { id: "r4", label: "Thank you! 💛", text: "Thank you so much for your order — it was a joy to make." },
  { id: "r5", label: "Sizing question", text: "Could you tell me if that measurement is around your neck or the length of the piece?" },
];

export const OUTSIDE_REPLY =
  "Thank you for thinking of me! I keep all orders on FITS so you're always protected — just order like last time 💛";

export const REPORT_REASONS = [
  "Asked to pay or talk outside FITS",
  "Rude, threatening or harassing",
  "Trying to get a refund dishonestly",
  "Spam, or not about an order",
  "Something else",
];

export type AwayReply = { on: boolean; text: string; afterHours: boolean };

export function defaultAway(first: string, until?: string): AwayReply {
  return {
    on: false,
    afterHours: false,
    text: `Thank you for your message! I'm away${until ? ` until ${until}` : " for a few days"} and will reply as soon as I'm back. Your order is safe and on schedule. — ${first}`,
  };
}
