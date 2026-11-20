// The creator's orders: what each buyer bought, the money, and where the order
// starts in the demo. What the creator does next (accept, photos, shipping)
// is kept on the device and layered on top by useStudioOrders.

export type OrderStage = "accept" | "making" | "ready" | "shipped" | "delivered" | "paid" | "cancelled";

export type OrderPiece = {
  name: string;
  image: string;
  /** Price the buyer paid for this piece, in naira. */
  price: number;
  /** "Standard size M · coral · made in 3 days" for multi-piece orders. */
  line?: string;
};

export type SeedOrder = {
  id: string;
  pieces: OrderPiece[];
  buyer: { name: string; first: string; city: string; country: string; abroad: boolean; history: string };
  /** Short line under the title on the list: "custom length · wedding on 15 Nov". */
  summary: string;
  placed: string;
  due: string;
  /** "Thu 30 Oct", for the order header. */
  dueShort: string;
  /** "6 days, from your listing". */
  dueFrom: string;
  /** "3–6 Nov, by DHL" and why it matters. */
  receives?: { when: string; why: string };
  /** Size, neck, drop, colour… as the order page shows them. */
  spec: { label: string; value: string }[];
  /** Extra rows only the job sheet prints. */
  sheet?: { label: string; value: string }[];
  note?: string;
  /** Pounds the buyer paid, when they paid in pounds. */
  paidGBP?: number;
  stage: OrderStage;
  /** Status line on the list card, e.g. "41 hours to accept". */
  clock: string;
  urgent?: boolean;
  courier: "DHL" | "GIG Logistics";
  /** Seeded later-stage details. */
  waybill?: string;
  tracking?: { label: string; at: string; done: boolean }[];
  arrives?: string;
  confirmsOn?: string;
  paidOn?: string;
  review?: { stars: number; text: string; aspects?: string[] };
  cancelledBy?: "buyer";
  /** Late order with a new date already asked. */
  newDateAsked?: { date: string; asked: string };
  /** The buyer asked to change something mid-make. */
  changeRequest?: { from: string; to: string; quote: string };
  messages?: { from: "buyer" | "creator"; text: string; at: string }[];
  /** First reply a progress photo gets, to show how buyers respond. */
  photoReply?: string;
  /** Wedding, birthday… what the deadline is for. */
  occasion?: string;
};

/** What the creator has done to an order on this device. */
export type OrderLocal = {
  stage?: OrderStage;
  acceptedAt?: number;
  declined?: { reason: string; note?: string };
  /** For a multi-piece order accepted in part: the piece kept. */
  keptPiece?: number;
  photos?: { at: number; count: number; line: string; feed: boolean }[];
  newDate?: { days: number; date: string; reason: string; note: string; askedAt: number };
  /** How the buyer answered a new date. */
  dateAnswer?: "wait" | "cancel" | "none";
  shipping?: {
    weight: string;
    size: string;
    method: "pickup" | "dropoff";
    courier: string;
    slot: string;
    bookedAt?: number;
    handedAt?: number;
    sealed?: boolean;
  };
  change?: { answer: "same" | "extra" | "keep"; extra?: number; date?: string };
  reply?: { text: string; at: number };
  messages?: { from: "creator"; text: string; at: string }[];
};

export const COMMISSION = 0.08;

export function totalOf(order: Pick<SeedOrder, "pieces">) {
  return order.pieces.reduce((sum, piece) => sum + piece.price, 0);
}
export function commissionOf(order: Pick<SeedOrder, "pieces">) {
  return Math.round(totalOf(order) * COMMISSION);
}
export function toYouOf(order: Pick<SeedOrder, "pieces">) {
  return totalOf(order) - commissionOf(order);
}

const collar = "/studio/beads.jpg";
const cuffs = "/studio/hands.jpg";
const waist = "/studio/waist-beads.jpg";

const ifeoluwa = { name: "Ifeoluwa Oladeni", first: "Ifeoluwa", city: "London", country: "United Kingdom", abroad: true, history: "first order with you" };

export const seedOrders: SeedOrder[] = [
  {
    id: "FT-20391",
    pieces: [{ name: "Coral and brass collar", image: collar, price: 84000 }],
    buyer: ifeoluwa,
    summary: "custom length · wedding on 15 Nov",
    placed: "24 Oct",
    due: "Thu 30 Oct",
    dueShort: "Thu 30 Oct",
    dueFrom: "6 days, from your listing",
    receives: { when: "3–6 Nov, by DHL", why: "In time for the 15 Nov wedding" },
    spec: [
      { label: "Size", value: "Custom" },
      { label: "Neck", value: "36 cm" },
      { label: "Drop", value: "45 cm" },
      { label: "Colour", value: "Coral · brass" },
    ],
    sheet: [
      { label: "Length", value: "38 cm (piece)" },
      { label: "Clasp", value: "Brass hook, not magnet" },
      { label: "Extra", value: "2 cm extension chain" },
    ],
    note: "It's for my sister's wedding on 15 Nov — could the clasp be the hook kind, not a magnet? Thank you!",
    paidGBP: 41,
    stage: "accept",
    clock: "41 hours to accept",
    courier: "DHL",
    waybill: "DHL 48 2210 7731",
    changeRequest: { from: "Coral and brass", to: "Coral, brass and gold drops", quote: "Could you add a few small gold drops at the front? Happy to pay extra." },
    messages: [
      { from: "buyer", text: "Hi Fatima! Just checking — is a hook clasp possible? The magnet ones fall off on me.", at: "Sat 25 Oct, 09:12" },
      { from: "creator", text: "Yes, of course. I'll use a brass hook to match. Do you want 2 cm of extension chain so it can sit higher or lower?", at: "Sat 25 Oct, 10:40" },
      { from: "buyer", text: "Oh yes please, that's perfect 🙏", at: "Sat 25 Oct, 10:52" },
    ],
    photoReply: "It's beautiful!! My sister is going to cry 😭",
    occasion: "wedding",
    review: {
      stars: 5,
      text: "Absolutely stunning, and Fatima changed the clasp for me without any fuss. The progress photos made the wait exciting. My sister wore it at her wedding!",
      aspects: ["As described ★5", "On time ★5", "Communication ★5"],
    },
  },
  {
    id: "FT-20402",
    pieces: [{ name: "Stacking cuffs, set of 3", image: cuffs, price: 36000 }],
    buyer: { name: "Ngozi Eze", first: "Ngozi", city: "Enugu", country: "Nigeria", abroad: false, history: "bought from you twice" },
    summary: "size M · coral",
    placed: "today",
    due: "Mon 10 Nov",
    dueShort: "Mon 10 Nov",
    dueFrom: "3 days, from your listing",
    receives: { when: "12–13 Nov, by GIG", why: "Delivered to Enugu" },
    spec: [
      { label: "Size", value: "M" },
      { label: "Colour", value: "Coral" },
      { label: "Pieces", value: "3 cuffs" },
    ],
    stage: "accept",
    clock: "9 hours to accept",
    urgent: true,
    courier: "GIG Logistics",
  },
  {
    id: "FT-20415",
    pieces: [
      { name: "Stacking cuffs, set of 3", image: cuffs, price: 36000, line: "Standard size M · coral · made in 3 days" },
      { name: "Brass and bead cuff, pair", image: waist, price: 24000, line: "One size · made in 4 days" },
    ],
    buyer: { name: "Ngozi Eze", first: "Ngozi", city: "Enugu", country: "Nigeria", abroad: false, history: "bought from you twice" },
    summary: "2 pieces · one parcel",
    placed: "today",
    due: "Tue 4 Nov",
    dueShort: "Tue 4 Nov",
    dueFrom: "the later of the two",
    spec: [],
    stage: "accept",
    clock: "46 hours to accept",
    courier: "GIG Logistics",
  },
  {
    id: "FT-20377",
    pieces: [{ name: "Brass and bead cuff, pair", image: waist, price: 24000 }],
    buyer: { name: "Amara Obi", first: "Amara", city: "Lagos", country: "Nigeria", abroad: false, history: "first order with you" },
    summary: "started 27 Oct",
    placed: "26 Oct",
    due: "tomorrow",
    dueShort: "Sat 1 Nov",
    dueFrom: "4 days, from your listing",
    spec: [
      { label: "Size", value: "One size" },
      { label: "Finish", value: "Brass" },
    ],
    stage: "making",
    clock: "due tomorrow",
    urgent: true,
    courier: "GIG Logistics",
    waybill: "GIG-55 3019",
  },
  {
    id: "FT-20366",
    pieces: [{ name: "Waist beads, custom length", image: cuffs, price: 7500 }],
    buyer: { name: "Halima Musa", first: "Halima", city: "Abuja", country: "Nigeria", abroad: false, history: "bought from you twice" },
    summary: "waiting for an answer",
    placed: "22 Oct",
    due: "today",
    dueShort: "Fri 31 Oct",
    dueFrom: "5 days, from your listing",
    spec: [
      { label: "Waist", value: "74 cm" },
      { label: "Colour", value: "Gold · white" },
    ],
    stage: "making",
    clock: "running late",
    urgent: true,
    courier: "GIG Logistics",
    newDateAsked: { date: "Mon 3 Nov", asked: "today at 09:30" },
  },
  {
    id: "FT-20410",
    pieces: [{ name: "Brass collar, plain", image: waist, price: 32000 }],
    buyer: { name: "Aisha Bello", first: "Aisha", city: "Kano", country: "Nigeria", abroad: false, history: "first order with you" },
    summary: "started 31 Oct",
    placed: "30 Oct",
    due: "6 Nov",
    dueShort: "Thu 6 Nov",
    dueFrom: "7 days, from your listing",
    spec: [{ label: "Size", value: "Standard" }],
    stage: "making",
    clock: "due 6 Nov",
    courier: "GIG Logistics",
  },
  {
    id: "FT-20388",
    pieces: [{ name: "Stacking cuffs, set of 3", image: cuffs, price: 36000 }],
    buyer: { name: "Zainab Musa", first: "Zainab", city: "Kaduna", country: "Nigeria", abroad: false, history: "first order with you" },
    summary: "marked ready 2 hours ago",
    placed: "27 Oct",
    due: "Fri 31 Oct",
    dueShort: "Fri 31 Oct",
    dueFrom: "3 days, from your listing",
    spec: [{ label: "Size", value: "L" }],
    stage: "ready",
    clock: "courier not booked",
    urgent: true,
    courier: "GIG Logistics",
  },
  {
    id: "FT-20355",
    pieces: [{ name: "Coral drop earrings", image: waist, price: 20000 }],
    buyer: { name: "Kemi Ade", first: "Kemi", city: "Ibadan", country: "Nigeria", abroad: false, history: "bought from you twice" },
    summary: "delivered Sat 1 Nov",
    placed: "21 Oct",
    due: "Tue 28 Oct",
    dueShort: "Tue 28 Oct",
    dueFrom: "5 days",
    spec: [{ label: "Colour", value: "Coral" }],
    stage: "delivered",
    clock: "waiting for Kemi to confirm",
    courier: "GIG Logistics",
    waybill: "GIG-55 2871",
    confirmsOn: "8 Nov",
  },
  {
    id: "FT-20340",
    pieces: [{ name: "Waist beads, set of 2", image: cuffs, price: 15000 }],
    buyer: { name: "Halima Musa", first: "Halima", city: "Abuja", country: "Nigeria", abroad: false, history: "bought from you twice" },
    summary: "paid Thu 23 Oct",
    placed: "14 Oct",
    due: "20 Oct",
    dueShort: "Mon 20 Oct",
    dueFrom: "5 days",
    spec: [],
    stage: "paid",
    clock: "paid",
    courier: "GIG Logistics",
    paidOn: "Thu 23 Oct",
    review: { stars: 5, text: "Exactly the colours I asked for. Thank you!" },
  },
  {
    id: "FT-20322",
    pieces: [{ name: "Brass hoop earrings", image: waist, price: 10500 }],
    buyer: { name: "Chioma Obi", first: "Chioma", city: "Port Harcourt", country: "Nigeria", abroad: false, history: "first order with you" },
    summary: "paid Mon 20 Oct",
    placed: "10 Oct",
    due: "16 Oct",
    dueShort: "Thu 16 Oct",
    dueFrom: "5 days",
    spec: [],
    stage: "paid",
    clock: "paid",
    courier: "GIG Logistics",
    paidOn: "Mon 20 Oct",
  },
  {
    id: "FT-20198",
    pieces: [{ name: "Coral collar, short", image: collar, price: 42000 }],
    buyer: { name: "Tolu Ade", first: "Tolu", city: "Lagos", country: "Nigeria", abroad: false, history: "first order with you" },
    summary: "paid 2 Oct",
    placed: "20 Sep",
    due: "28 Sep",
    dueShort: "Sun 28 Sep",
    dueFrom: "7 days",
    spec: [],
    stage: "paid",
    clock: "paid",
    courier: "GIG Logistics",
    paidOn: "Thu 2 Oct",
    review: { stars: 4, text: "Beautiful, a little shorter than I expected." },
  },
  {
    id: "FT-20384",
    pieces: [{ name: "Coral and brass collar", image: collar, price: 84000 }],
    buyer: { name: "Bisi Adeyemi", first: "Bisi", city: "London", country: "United Kingdom", abroad: true, history: "first order with you" },
    summary: "confirmed today 09:14",
    placed: "24 Oct",
    due: "Thu 30 Oct",
    dueShort: "Thu 30 Oct",
    dueFrom: "6 days",
    spec: [{ label: "Neck", value: "38 cm" }],
    paidGBP: 41,
    stage: "paid",
    clock: "paid",
    courier: "DHL",
    paidOn: "today",
  },
  {
    id: "FT-20359",
    pieces: [{ name: "Waist beads, custom length", image: cuffs, price: 7500 }],
    buyer: { name: "Rukayya Bala", first: "Rukayya", city: "Zaria", country: "Nigeria", abroad: false, history: "first order with you" },
    summary: "paid Fri 7 Nov",
    placed: "27 Oct",
    due: "Fri 31 Oct",
    dueShort: "Fri 31 Oct",
    dueFrom: "2 days",
    spec: [{ label: "Waist", value: "71 cm" }],
    stage: "paid",
    clock: "paid",
    courier: "GIG Logistics",
    paidOn: "Fri 7 Nov",
  },
  {
    id: "FT-20349",
    pieces: [{ name: "Coral drop earrings", image: waist, price: 20000 }],
    buyer: { name: "Chiamaka Nwosu", first: "Chiamaka", city: "Owerri", country: "Nigeria", abroad: false, history: "first order with you" },
    summary: "paid Thu 6 Nov",
    placed: "25 Oct",
    due: "Mon 27 Oct",
    dueShort: "Mon 27 Oct",
    dueFrom: "ready to ship",
    spec: [{ label: "Colour", value: "Coral" }],
    stage: "paid",
    clock: "paid",
    courier: "GIG Logistics",
    paidOn: "Thu 6 Nov",
  },
  {
    id: "FT-20301",
    pieces: [{ name: "Coral collar, long", image: collar, price: 78000 }],
    buyer: { name: "Ngozi Eze", first: "Ngozi", city: "Enugu", country: "Nigeria", abroad: false, history: "bought from you twice" },
    summary: "paid Fri 17 Oct",
    placed: "6 Oct",
    due: "Mon 13 Oct",
    dueShort: "Mon 13 Oct",
    dueFrom: "7 days",
    spec: [{ label: "Length", value: "55 cm" }],
    stage: "paid",
    clock: "paid",
    courier: "GIG Logistics",
    paidOn: "Fri 17 Oct",
    review: { stars: 5, text: "Heavier than I expected, in a good way." },
  },
  {
    id: "FT-20419",
    pieces: [{ name: "Coral drop earrings", image: waist, price: 20000 }],
    buyer: { name: "Kemi Ade", first: "Kemi", city: "Ibadan", country: "Nigeria", abroad: false, history: "bought from you twice" },
    summary: "cancelled before you accepted",
    placed: "today",
    due: "—",
    dueShort: "—",
    dueFrom: "",
    spec: [],
    stage: "cancelled",
    clock: "cancelled by the buyer",
    courier: "GIG Logistics",
    cancelledBy: "buyer",
  },
];

export function ordersFor(email: string) {
  return email === "fatimabello@gmail.com" ? seedOrders : [];
}

export const DECLINE_REASONS = [
  { id: "time", title: "I can't make it in time", sub: "tells them the date doesn't work for you", says: "can't make it in time" },
  { id: "materials", title: "I've run out of the materials", sub: "suggests they save it for when you restock", says: "has run out of the materials" },
  { id: "custom", title: "I can't do the custom request", sub: "they can order the standard version instead", says: "can't do the custom request" },
  { id: "other", title: "Something else", sub: "write a short note", says: "can't take this one on" },
];

export const LATE_REASONS = ["Waiting for materials", "I've been unwell", "Redoing it to get it right", "Lots of orders at once"];

export const PICKUP_SLOTS = [
  { id: "tomorrow-am", day: "Tomorrow", time: "10am–2pm" },
  { id: "tomorrow-pm", day: "Tomorrow", time: "2pm–6pm" },
  { id: "mon-am", day: "Mon 3 Nov", time: "10am–2pm" },
  { id: "mon-pm", day: "Mon 3 Nov", time: "2pm–6pm" },
  { id: "tue-am", day: "Tue 4 Nov", time: "10am–2pm" },
  { id: "tue-pm", day: "Tue 4 Nov", time: "2pm–6pm" },
];
