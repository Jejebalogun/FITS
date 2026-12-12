// FITS ops: the disputes queue. A buyer opens a case, escrow freezes, the
// creator replies, the buyer decides, and only if they can't agree does a
// mediator rule. Shaped like the API response the real tool will read; times
// are worked out from now so the demo reads the same on any day.

const P = "/ops/";

export type DisputeStatus = "mediator" | "creator" | "buyer" | "fix";
export type RuleKind = "full" | "partial" | "remake" | "reject" | "courier";

export const STAGES = ["Opened", "Escrow frozen", "Creator replies", "Buyer decides", "Mediator", "Ruled"];
export const STATUS_LABEL: Record<DisputeStatus | "ruled" | "ruling", string> = {
  mediator: "Needs a mediator",
  creator: "Waiting on creator",
  buyer: "Waiting on buyer",
  fix: "Fix in progress",
  ruling: "Ruling",
  ruled: "Ruled",
};

/** Hours a mediator has to rule once a case is escalated, and a side has to reply. */
export const MEDIATOR_SLA_H = 48;
export const REPLY_H = 48;
export const ASK_H = 24;
export const APPEAL_DAYS = 7;
export const RETURN_POSTAGE = 3800;
export const CLOSED_THIS_WEEK = 18;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** A moment so many days back, at a fixed time of day. */
export function daysAgoAt(days: number, time: string, now = Date.now()) {
  const date = new Date(now - days * DAY);
  const [h, m] = time.split(":").map(Number);
  date.setHours(h, m, 0, 0);
  return date.getTime();
}
export const hoursAgo = (hours: number, now = Date.now()) => now - hours * HOUR;

export type Person = {
  name: string;
  short: string;
  first: string;
  city: string;
  line: string;
  avatar?: string;
  tone?: string;
  href?: string;
};
export type Photo = { image: string; label: string; caption: string };
export type Step = {
  label: string;
  at: number | string;
  state: "done" | "now" | "todo" | "flag";
  note?: string;
};
export type Message = {
  from: "buyer" | "creator" | "fits";
  at: number;
  text: string;
};
export type Past = { id: string; item: string; claim: string; outcome: string };

export type Dispute = {
  id: string;
  slug: string;
  claim: string;
  item: string;
  image: string;
  held: number;
  /** FITS's commission on this order. */
  rate: number;
  order: string;
  card: string;
  status: DisputeStatus;
  buyer: Person;
  creator: Person;
  creatorId: string;
  /** When the case was opened (escrow froze). */
  openedAt: number;
  quote: string;
  claimPhotos?: Photo[];
  askedFor?: string;
  /** Waiting on creator / buyer: when their reply is due. */
  replyBy?: number;
  offer?: {
    at: number;
    title: string;
    tag: string;
    quote: string;
    toBuyer: number;
  };
  fix?: {
    agreedAt: number;
    title: string;
    line: string;
    steps: Step[];
    due: number;
    dueWord: string;
    escrow: { label: string; value: string; tone?: "flag" }[];
    escrowNote: string;
    note: string;
  };
  /** Needs a mediator. */
  escalatedAt?: number;
  escalation?: { label: string; value: string; flag?: boolean }[];
  escalationNote?: string;
  /** Mediation view. */
  ordered?: { label: string; value: string }[];
  evidence?: Photo[];
  evidenceNote?: string;
  messages?: Message[];
  messagesNote?: string;
  timeline?: Step[];
  timelineNote?: { strong: string; rest: string };
  courier?: { name: string; claim: string };
  history?: { buyer: Past[]; creator: Past[] };
  pattern?: { strong: string; rest: string; href: string };
  ask?: {
    buyer: { key: string; label: string }[];
    creator: { key: string; label: string }[];
    picked: string[];
    note: string;
  };
  received?: {
    photos: Photo[];
    strong: string;
    rest: string;
    suggest: RuleKind;
  };
  /** Partial refund: a starting share and the reason the mediator would give. */
  partial?: { pct: number; reason: string; keeps: string };
  fullReason?: string;
};

const now = () => Date.now();

function build(): Dispute[] {
  const t = now();
  return [
    {
      id: "D-1182",
      slug: "d-1182",
      claim: "Doesn't fit as measured",
      item: "Woven leather mules",
      image: `${P}dsp-mules.jpg`,
      held: 78000,
      rate: 0.08,
      order: "FT-20198",
      card: "Visa ••4242",
      status: "mediator",
      buyer: {
        name: "Ifeoluwa Oladeni",
        short: "Ifeoluwa O.",
        first: "Ifeoluwa",
        city: "London",
        line: "London · 9 orders · 1 past case",
        tone: "bg-moss",
      },
      creator: {
        name: "Aba Footwear",
        short: "Aba Footwear",
        first: "Aba Footwear",
        city: "Aba",
        line: "Aba · 4.6 ★ · 2 past cases",
        avatar: `${P}av-aba.jpg`,
      },
      creatorId: "aba-footwear",
      openedAt: daysAgoAt(5, "10:12", t),
      quote: "“These are much too narrow, I can't wear them at all.”",
      escalatedAt: hoursAgo(41, t),
      ordered: [
        { label: "Size", value: "Custom" },
        { label: "Foot", value: "26.5 cm" },
        { label: "Width", value: "10.2 cm" },
        { label: "Colour", value: "Tan" },
      ],
      evidence: [
        {
          image: `${P}dsp-mules.jpg`,
          label: "Buyer · after delivery",
          caption: "“Too narrow — I can't get my foot in.”",
        },
        {
          image: `${P}dsp-bag.jpg`,
          label: "Buyer · measuring",
          caption: "Ifeoluwa's foot: 26.5 × 10.8 cm",
        },
        {
          image: `${P}dsp-mules.jpg`,
          label: "Creator · before shipping",
          caption: `Parcel photo, ${shortDate(daysAgoAt(12, "15:20", t))}`,
        },
      ],
      evidenceNote: "Ifeoluwa's measured width (10.8) is wider than the order (10.2). The shoe may be exactly to spec.",
      messages: [
        {
          from: "buyer",
          at: daysAgoAt(5, "10:12", t),
          text: "These are much too narrow, I can't wear them at all.",
        },
        {
          from: "creator",
          at: daysAgoAt(5, "15:40", t),
          text: "I made them to the 10.2 cm you sent. Could you measure again at the widest part?",
        },
        {
          from: "buyer",
          at: daysAgoAt(5, "18:02", t),
          text: "I measured 10.8 this time. I must have measured wrong before.",
        },
        {
          from: "creator",
          at: daysAgoAt(4, "09:30", t),
          text: "I can stretch them by about 4 mm if you post them back. Or remake at 10.8 for ₦20,000 more.",
        },
        {
          from: "fits",
          at: daysAgoAt(4, "09:31", t),
          text: "Offer sent: remake for ₦20,000 more · buyer declined",
        },
        {
          from: "buyer",
          at: daysAgoAt(3, "12:20", t),
          text: "I don't think I should pay more. I want a refund.",
        },
      ],
      messagesNote: "Both were polite and quick. The creator offered two fixes; the buyer declined because of the extra cost.",
      timeline: [
        {
          label: "Paid · ₦78,000 by card",
          at: daysAgoAt(19, "11:02", t),
          state: "done",
        },
        {
          label: "Accepted by Aba Footwear · made to 10.2 cm",
          at: daysAgoAt(19, "14:30", t),
          state: "done",
        },
        {
          label: "Parcel photo · sealed, label visible",
          at: daysAgoAt(12, "15:20", t),
          state: "done",
        },
        {
          label: "Delivered · signed by Ifeoluwa",
          at: daysAgoAt(6, "12:48", t),
          state: "done",
        },
        {
          label: "Case opened · escrow frozen",
          at: daysAgoAt(5, "10:12", t),
          state: "done",
        },
        {
          label: "Offer declined by Ifeoluwa",
          at: daysAgoAt(3, "12:20", t),
          state: "done",
        },
        {
          label: "Escalated to a mediator",
          at: hoursAgo(41, t),
          state: "flag",
        },
      ],
      history: {
        buyer: [
          {
            id: "D-0934",
            item: "Ankara tote · Lagos Lace House",
            claim: "Wrong colour",
            outcome: "Settled between them",
          },
        ],
        creator: [
          {
            id: "D-1140",
            item: "Leather slides · Bola K.",
            claim: "Wrong size",
            outcome: "Partial refund",
          },
          {
            id: "D-0871",
            item: "Loafers · Emeka N.",
            claim: "Arrived late",
            outcome: "Settled between them",
          },
        ],
      },
      ask: {
        buyer: [
          { key: "tape", label: "A photo of the shoe beside a tape measure" },
          { key: "video", label: "A video trying them on" },
        ],
        creator: [
          { key: "notes", label: "Measurement notes for this order" },
          { key: "last", label: "A photo of the last used" },
        ],
        picked: ["tape", "notes"],
        note: "Thanks both — I'd like to check the width against the 10.2 cm on the order before deciding.",
      },
      received: {
        photos: [
          {
            image: `${P}dsp-bag.jpg`,
            label: "New · Ifeoluwa · today",
            caption: "Inside width at the ball: 10.1 cm",
          },
          {
            image: `${P}dsp-mules.jpg`,
            label: "New · Aba Footwear · today",
            caption: "“Made on my 10.2 last, notes attached”",
          },
          {
            image: `${P}dsp-mules.jpg`,
            label: "Earlier · buyer",
            caption: "“Too narrow”",
          },
        ],
        strong: "The shoe is 10.1 cm — within a millimetre of the order.",
        rest: "Ifeoluwa measured wrong the first time; Aba Footwear made what was asked for.",
        suggest: "partial",
      },
      partial: {
        pct: 25,
        keeps: "Ifeoluwa keeps the mules",
        reason: "The mules were made to the 10.2 cm width on the order, so this isn't a fault in the making. Because custom shoes can't be resold, Ifeoluwa gets 25% back to help with having them stretched locally.",
      },
      fullReason: "The mules don't match the width on the order. Ifeoluwa gets a full refund once they're on their way back.",
    },
    {
      id: "D-1190",
      slug: "d-1190",
      claim: "Never arrived",
      item: "Hand-dyed knit set",
      image: `${P}selfie.jpg`,
      held: 31000,
      rate: 0.08,
      order: "FT-20226",
      card: "Mastercard ••5530",
      status: "mediator",
      buyer: {
        name: "Tolu Adeyemi",
        short: "Tolu A.",
        first: "Tolu",
        city: "Lagos",
        line: "Lagos · 9 orders · no past claims",
        tone: "bg-moss",
      },
      creator: {
        name: "Kofi Ampah Studio",
        short: "Kofi Ampah Studio",
        first: "Kofi",
        city: "Kumasi",
        line: "Kumasi · 4.7 ★ · no past cases",
        avatar: `${P}selfie.jpg`,
      },
      creatorId: "kofi-ampah",
      openedAt: t - 78 * HOUR,
      quote: "“Tracking says delivered on Monday but nothing came. I was home all day.”",
      escalatedAt: t - 30 * HOUR,
      escalation: [
        { label: "Opened", value: longDate(t - 78 * HOUR) },
        { label: "Kofi notified", value: `Push, SMS, email · ${clockTime(t - 78 * HOUR)}` },
        { label: "Reminder at 24h", value: longDate(t - 54 * HOUR) },
        {
          label: "No reply at 48h",
          value: `${longDate(t - 30 * HOUR)} · escalated`,
          flag: true,
        },
      ],
      escalationNote: "Not replying counts against Kofi's response rate. The mediator can still rule either way — silence isn't a ruling.",
      evidence: [
        {
          image: `${P}selfie.jpg`,
          label: "Creator · before shipping",
          caption: `Parcel photo · sealed, label visible · ${shortDate(daysAgoAt(10, "10:05", t))}`,
        },
      ],
      messages: [
        {
          from: "buyer",
          at: t - 78 * HOUR,
          text: "Tracking says delivered on Monday but nothing came. I was home all day.",
        },
        {
          from: "fits",
          at: t - 54 * HOUR,
          text: "Reminder sent to Kofi · no reply",
        },
        {
          from: "fits",
          at: t - 30 * HOUR,
          text: "No reply in 48 hours · escalated to a mediator",
        },
      ],
      timeline: [
        {
          label: "Paid · ₦31,000 by card",
          at: daysAgoAt(15, "11:02", t),
          state: "done",
        },
        {
          label: "Accepted by Kofi",
          at: daysAgoAt(15, "16:40", t),
          state: "done",
        },
        {
          label: "Parcel photo · sealed, label visible",
          at: daysAgoAt(10, "10:05", t),
          state: "done",
        },
        {
          label: "Collected by GIG · GIG-55 3019",
          at: daysAgoAt(10, "14:30", t),
          state: "done",
        },
        { label: "At Lagos hub", at: daysAgoAt(8, "08:12", t), state: "done" },
        {
          label: "Out for delivery · rider Femi A.",
          at: daysAgoAt(6, "09:40", t),
          state: "done",
        },
        {
          label: "Delivered · no signature, no photo",
          at: daysAgoAt(6, "13:02", t),
          state: "flag",
        },
      ],
      timelineNote: {
        strong: "GIG marked it delivered with no photo or signature.",
        rest: "That's a courier failure, not the creator's — Kofi shipped on time with a parcel photo.",
      },
      courier: { name: "GIG", claim: "C-88213" },
      history: { buyer: [], creator: [] },
      fullReason: "The parcel never reached Tolu. Tolu gets a full refund; no return is needed.",
    },
    {
      id: "D-1203",
      slug: "d-1203",
      claim: "Not as described",
      item: "Adire table runner",
      image: `${P}mod-dyepit.jpg`,
      held: 42000,
      rate: 0.08,
      order: "FT-20488",
      card: "Verve ••0917",
      status: "mediator",
      buyer: {
        name: "Bola Kareem",
        short: "Bola K.",
        first: "Bola",
        city: "Abuja",
        line: "Abuja · 11 orders · 4 past cases",
        tone: "bg-clay-soft",
        href: "/admin/disputes/buyers/bola-k",
      },
      creator: {
        name: "Dala Indigo",
        short: "Dala Indigo",
        first: "Musa",
        city: "Kano",
        line: "Kano · 4.9 ★ · no past cases",
        avatar: `${P}av-dala.jpg`,
      },
      creatorId: "dala-indigo",
      openedAt: daysAgoAt(3, "16:20", t),
      quote: "“The pattern is printed, not hand-dyed. You can see the dots from a printer.”",
      escalatedAt: hoursAgo(4, t),
      evidence: [
        {
          image: `${P}mod-dyepit.jpg`,
          label: "Buyer · after delivery",
          caption: "“Look at the edges”",
        },
        {
          image: `${P}mod-room.jpg`,
          label: "Creator · listing",
          caption: "Listing photo",
        },
        {
          image: `${P}mod-dyepit.jpg`,
          label: "Creator · in the vat",
          caption: `Musa's photo of this runner, ${shortDate(daysAgoAt(9, "07:10", t))}`,
        },
      ],
      evidenceNote: "Musa's vat photo shows the same runner with resist ties still on. Printed cloth doesn't show tie marks.",
      messages: [
        {
          from: "buyer",
          at: daysAgoAt(3, "16:20", t),
          text: "This is printed. I want a full refund.",
        },
        {
          from: "creator",
          at: daysAgoAt(3, "18:05", t),
          text: "It's dyed by hand at Kofar Mata — I can send a video of this exact runner in the pit.",
        },
        {
          from: "fits",
          at: daysAgoAt(2, "10:00", t),
          text: "Video of the making shared · buyer declined",
        },
        {
          from: "buyer",
          at: hoursAgo(4, t),
          text: "A video proves nothing. Refund please.",
        },
      ],
      timeline: [
        {
          label: "Paid · ₦42,000 by card",
          at: daysAgoAt(12, "20:14", t),
          state: "done",
        },
        {
          label: "Accepted by Dala Indigo",
          at: daysAgoAt(12, "21:02", t),
          state: "done",
        },
        {
          label: "Parcel photo · sealed, label visible",
          at: daysAgoAt(9, "11:30", t),
          state: "done",
        },
        {
          label: "Delivered · signed by Bola",
          at: daysAgoAt(4, "14:22", t),
          state: "done",
        },
        {
          label: "Case opened · escrow frozen",
          at: daysAgoAt(3, "16:20", t),
          state: "done",
        },
        { label: "Escalated to a mediator", at: hoursAgo(4, t), state: "flag" },
      ],
      history: {
        buyer: [
          {
            id: "D-1165",
            item: "Beaded anklet · Ijebu Beads",
            claim: "Never arrived",
            outcome: "Rejected",
          },
          {
            id: "D-1140",
            item: "Leather slides · Aba Footwear",
            claim: "Wrong size",
            outcome: "Partial refund",
          },
          {
            id: "D-1102",
            item: "Waist beads · Fatima Bello",
            claim: "Broken",
            outcome: "Rejected",
          },
          {
            id: "D-1088",
            item: "Brass cuff · Fatima Bello",
            claim: "Broken",
            outcome: "Full refund",
          },
        ],
        creator: [],
      },
      pattern: {
        strong: "Bola has opened 5 cases from 11 orders.",
        rest: "Two were rejected for photos that didn't match the item.",
        href: "/admin/disputes/buyers/bola-k",
      },
      ask: {
        buyer: [
          { key: "edge", label: "A close photo of the edge, in daylight" },
          { key: "both", label: "A video showing both sides" },
        ],
        creator: [
          { key: "video", label: "The making video for this runner" },
          { key: "ties", label: "A photo of the resist ties" },
        ],
        picked: ["edge", "video"],
        note: "Thanks both — I'd like a closer look at the edge before deciding.",
      },
      received: {
        photos: [
          {
            image: `${P}mod-room.jpg`,
            label: "New · Bola · today",
            caption: "Edge in daylight",
          },
          {
            image: `${P}mod-dyepit.jpg`,
            label: "New · Dala Indigo · today",
            caption: "“Making video, 0:48, this runner”",
          },
          {
            image: `${P}mod-dyepit.jpg`,
            label: "Earlier · buyer",
            caption: "“Look at the edges”",
          },
        ],
        strong: "The edge shows bleed lines from hand-tied resist.",
        rest: "Printed cloth has crisp edges; this doesn't. The making video matches the runner.",
        suggest: "reject",
      },
      fullReason: "The runner doesn't match the listing. Bola gets a full refund once it's on its way back.",
    },
    {
      id: "D-1194",
      slug: "d-1194",
      claim: "Clasp broke",
      item: "Coral collar, short",
      image: `${P}mod-collar.jpg`,
      held: 38640,
      rate: 0.08,
      order: "FT-20301",
      card: "Visa ••8810",
      status: "creator",
      buyer: {
        name: "Kemi Adebayo",
        short: "Kemi A.",
        first: "Kemi",
        city: "Ibadan",
        line: "Ibadan · 4 orders · no past claims",
        tone: "bg-moss",
      },
      creator: {
        name: "Fatima Bello Beads",
        short: "Fatima Bello Beads",
        first: "Fatima",
        city: "Zaria",
        line: "Zaria · 4.9 ★ · no past cases",
        avatar: `${P}av-ijebu.jpg`,
      },
      creatorId: "fatima-bello-beads",
      openedAt: hoursAgo(17, t),
      quote: "“The clasp snapped the second time I wore it. The beads are lovely but I can't wear it now.”",
      claimPhotos: [
        { image: `${P}mod-collar.jpg`, label: "", caption: "The collar" },
        { image: `${P}workshop.jpg`, label: "", caption: "The clasp" },
      ],
      askedFor: "A repair or a new clasp",
      replyBy: hoursAgo(17 - REPLY_H, t),
      evidence: [
        {
          image: `${P}mod-collar.jpg`,
          label: "Buyer · after delivery",
          caption: "“The clasp snapped”",
        },
        {
          image: `${P}workshop.jpg`,
          label: "Buyer · close-up",
          caption: "The broken clasp",
        },
      ],
      messages: [
        {
          from: "buyer",
          at: hoursAgo(17, t),
          text: "The clasp snapped the second time I wore it. The beads are lovely but I can't wear it now.",
        },
      ],
      timeline: [
        {
          label: "Paid · ₦38,640 by card",
          at: daysAgoAt(14, "13:40", t),
          state: "done",
        },
        {
          label: "Accepted by Fatima Bello Beads",
          at: daysAgoAt(14, "15:02", t),
          state: "done",
        },
        {
          label: "Delivered · signed by Kemi",
          at: daysAgoAt(5, "11:18", t),
          state: "done",
        },
        {
          label: "Case opened · escrow frozen",
          at: hoursAgo(17, t),
          state: "done",
        },
        {
          label: "No reply from Fatima in 48 hours",
          at: "demo",
          state: "flag",
        },
      ],
      history: { buyer: [], creator: [] },
      fullReason: "The clasp failed with normal wear. Kemi gets a full refund once the collar is on its way back.",
      partial: {
        pct: 25,
        keeps: "Kemi keeps the collar",
        reason: "The clasp failed but the beads are fine. Kemi keeps the collar and gets 25% back towards a new clasp.",
      },
    },
    {
      id: "D-1197",
      slug: "d-1197",
      claim: "Colour not as shown",
      item: "Crochet throw, sand",
      image: `${P}mod-crochet.jpg`,
      held: 46000,
      rate: 0.1,
      order: "FT-20344",
      card: "Visa ••1206",
      status: "buyer",
      buyer: {
        name: "Amara Obi",
        short: "Amara O.",
        first: "Amara",
        city: "Lagos",
        line: "Lagos · 6 orders · no past claims",
        tone: "bg-moss",
      },
      creator: {
        name: "Adaeze Crochet",
        short: "Adaeze Crochet",
        first: "Adaeze",
        city: "Enugu",
        line: "Enugu · 4.8 ★ · 1 past case",
        avatar: `${P}av-adaeze.jpg`,
      },
      creatorId: "adaeze-crochet",
      openedAt: daysAgoAt(2, "11:05", t),
      quote: "“It's much more orange than the photos. I wanted the sand colour.”",
      offer: {
        at: hoursAgo(19, t),
        title: "Partial refund ₦12,000",
        tag: "Keep the throw",
        quote: "“I'm sorry — the dye lot came out warmer than my sample. I can refund ₦12,000 and you keep it, or you can send it back for a full refund.”",
        toBuyer: 12000,
      },
      replyBy: hoursAgo(19 - REPLY_H, t),
      history: { buyer: [], creator: [] },
    },
    {
      id: "D-1171",
      slug: "d-1171",
      claim: "Strap came loose",
      item: "Tooled leather tote",
      image: `${P}mod-tote.jpg`,
      held: 96000,
      rate: 0.1,
      order: "FT-20117",
      card: "Visa ••3391",
      status: "fix",
      buyer: {
        name: "Chioma Okeke",
        short: "Chioma O.",
        first: "Chioma",
        city: "PH",
        line: "Port Harcourt · 3 orders · no past claims",
        tone: "bg-moss",
      },
      creator: {
        name: "Kurmi Leather Co.",
        short: "Kurmi Leather Co.",
        first: "Aisha",
        city: "Kano",
        line: "Kano · 4.7 ★ · 1 past case",
        avatar: `${P}av-kurmi.jpg`,
      },
      creatorId: "kurmi-leather",
      openedAt: daysAgoAt(9, "08:40", t),
      quote: "“The strap came away from the bag on the first day.”",
      fix: {
        agreedAt: daysAgoAt(7, "12:00", t),
        title: "Repair — Kurmi re-stitches the strap and posts it back",
        line: "Chioma sends the tote to Kano on FITS's label; Kurmi pays postage both ways because the stitching failed.",
        steps: [
          {
            label: "Return label sent",
            at: daysAgoAt(7, "12:00", t),
            state: "done",
          },
          {
            label: "Tote collected from Chioma",
            at: daysAgoAt(6, "10:30", t),
            state: "done",
          },
          {
            label: "Received by Kurmi",
            at: daysAgoAt(4, "15:10", t),
            state: "done",
          },
          {
            label: "Repaired and posted back",
            at: daysAgoAt(-2, "17:00", t),
            state: "now",
          },
          { label: "Chioma confirms it's fixed", at: "", state: "todo" },
        ],
        due: daysAgoAt(-2, "17:00", t),
        dueWord: "repair due",
        escrow: [
          { label: "Order total", value: "₦96,000" },
          {
            label: "Return postage",
            value: "−₦8,400 from Kurmi",
            tone: "flag",
          },
        ],
        escrowNote: "Released to Kurmi when Chioma confirms the repair.",
        note: "If the repair is late or Chioma isn't happy, it reopens and comes to a mediator.",
      },
      history: { buyer: [], creator: [] },
    },
    {
      id: "D-1179",
      slug: "d-1179",
      claim: "Chipped rim",
      item: "Glass bowl pair",
      image: `${P}av-nupe.jpg`,
      held: 27000,
      rate: 0.08,
      order: "FT-20152",
      card: "Visa ••7765",
      status: "fix",
      buyer: {
        name: "Halima Sule",
        short: "Halima S.",
        first: "Halima",
        city: "Abuja",
        line: "Abuja · 7 orders · no past claims",
        tone: "bg-moss",
      },
      creator: {
        name: "Nupe Glass",
        short: "Nupe Glass",
        first: "Nupe Glass",
        city: "Bida",
        line: "Bida · 4.8 ★ · no past cases",
        avatar: `${P}av-nupe.jpg`,
      },
      creatorId: "nupe-glass",
      openedAt: daysAgoAt(4, "19:30", t),
      quote: "“One of the bowls arrived with a chip on the rim.”",
      fix: {
        agreedAt: daysAgoAt(3, "09:15", t),
        title: "Replacement — Nupe Glass blows a new bowl and posts it",
        line: "Broken glass isn't safe to post back, so Halima keeps the chipped bowl. Nupe Glass pays the new postage.",
        steps: [
          {
            label: "Photo of the chip accepted",
            at: daysAgoAt(3, "09:15", t),
            state: "done",
          },
          {
            label: "New bowl made",
            at: daysAgoAt(1, "16:00", t),
            state: "done",
          },
          {
            label: "Posted to Halima",
            at: daysAgoAt(-5, "17:00", t),
            state: "now",
          },
          { label: "Halima confirms it arrived whole", at: "", state: "todo" },
        ],
        due: daysAgoAt(-5, "17:00", t),
        dueWord: "replacement due",
        escrow: [
          { label: "Order total", value: "₦27,000" },
          {
            label: "New postage",
            value: "−₦2,900 from Nupe Glass",
            tone: "flag",
          },
        ],
        escrowNote: "Released to Nupe Glass when Halima confirms the new bowl.",
        note: "If the bowl is late or arrives damaged, it reopens and comes to a mediator.",
      },
      history: { buyer: [], creator: [] },
    },
  ];
}

let cache: { at: number; list: Dispute[] } | null = null;
/** The open cases, with times worked out from now (kept for a minute). */
export function disputes(): Dispute[] {
  const t = now();
  if (!cache || t - cache.at > 60_000) cache = { at: t, list: build() };
  return cache.list;
}
export const findDispute = (slug: string) => disputes().find((item) => item.slug === slug.toLowerCase());
export const DISPUTE_SLUGS = ["d-1182", "d-1190", "d-1203", "d-1194", "d-1197", "d-1171", "d-1179"];

/** Closed this week: a few of the 18, newest first. */
export const CLOSED_SEED = [
  {
    id: "D-1188",
    item: "Indigo kaftan",
    creator: "Dala Indigo",
    buyer: "Ngozi E.",
    held: 56000,
    outcome: "Settled between them",
    daysAgo: 1,
  },
  {
    id: "D-1185",
    item: "Aso-oke cap",
    creator: "Yinka Adeyemi",
    buyer: "Seyi B.",
    held: 14500,
    outcome: "Full refund · ruled by Tunde B.",
    daysAgo: 2,
  },
  {
    id: "D-1176",
    item: "Brass bangles",
    creator: "Benin Bronze Works",
    buyer: "Uche M.",
    held: 22000,
    outcome: "Settled between them",
    daysAgo: 3,
  },
  {
    id: "D-1165",
    item: "Beaded anklet",
    creator: "Ijebu Beads",
    buyer: "Bola K.",
    held: 12000,
    outcome: "Rejected · ruled by Tunde B.",
    daysAgo: 4,
  },
  {
    id: "D-1161",
    item: "Crochet bag",
    creator: "Adaeze Crochet",
    buyer: "Ruth A.",
    held: 31000,
    outcome: "Settled between them",
    daysAgo: 5,
  },
];

/** A buyer whose cases are worth weighing. */
export const BUYER_PATTERN = {
  slug: "bola-k",
  name: "Bola K.",
  first: "Bola",
  line: "Abuja · 11 orders · 5 cases in 3 months · 2 rejected",
  strong: "5 cases from 11 orders is well above normal",
  rest: "(platform average: 1 in 55). Two were rejected for photos that didn't match the item. Rule on the evidence, but weigh it.",
  back: "d-1203",
  cases: [
    {
      id: "D-1203",
      item: "Adire table runner · Dala Indigo",
      claim: "Not as described",
      outcome: "Open — with a mediator",
      flag: false,
      slug: "d-1203",
    },
    {
      id: "D-1165",
      item: "Beaded anklet · Ijebu Beads",
      claim: "Never arrived",
      outcome: "Rejected — photo showed it being worn",
      flag: true,
    },
    {
      id: "D-1140",
      item: "Leather slides · Aba Footwear",
      claim: "Wrong size",
      outcome: "Partial refund",
      flag: false,
    },
    {
      id: "D-1102",
      item: "Waist beads · Fatima Bello",
      claim: "Broken",
      outcome: "Rejected — same photo as D-1088",
      flag: true,
    },
    {
      id: "D-1088",
      item: "Brass cuff · Fatima Bello",
      claim: "Broken",
      outcome: "Full refund",
      flag: false,
    },
  ],
};

/** The appeal on D-1182, decided by a lead who wasn't part of the first ruling. */
export const APPEAL = {
  slug: "d-1182",
  quote: "“A cobbler in London says the left shoe is 4 mm narrower than the right. Photo attached.”",
  photos: [
    {
      image: `${P}dsp-mules.jpg`,
      label: "New · left vs right",
      caption: "Left 9.7 cm · right 10.1 cm",
    },
    {
      image: `${P}workshop.jpg`,
      label: "New · cobbler's note",
      caption: "Stamped and dated",
    },
  ],
  hoursLeft: 46,
  options: [
    { key: "uphold", label: "Uphold the partial refund" },
    { key: "full", label: "Change to a full refund" },
    { key: "remake", label: "Change to a remake" },
  ],
};

// --- Money --------------------------------------------------------------

export type Postage = "creator" | "fits" | "none";
export type Ruling = {
  kind: RuleKind;
  toBuyer: number;
  /** Before commission. */
  toCreator: number;
  postage?: Postage;
  remake?: { type: "remake" | "repair"; days: number };
  reason: string;
  by: string;
  at: number;
};

export const afterFee = (amount: number, rate: number) => Math.round(amount * (1 - rate));

export function money(item: Dispute, kind: RuleKind, options: { pct?: number; postage?: Postage } = {}) {
  if (kind === "partial") {
    const toBuyer = Math.round((item.held * (options.pct ?? 25)) / 100);
    return { toBuyer, toCreator: item.held - toBuyer };
  }
  if (kind === "full" || kind === "courier")
    return {
      toBuyer: item.held,
      toCreator: kind === "courier" ? item.held : 0,
    };
  if (kind === "reject") return { toBuyer: 0, toCreator: item.held };
  return { toBuyer: 0, toCreator: item.held };
}

// --- Labels -------------------------------------------------------------

export const shortDate = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export const dayDate = (at: number) =>
  new Date(at)
    .toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
    })
    .replace(",", "");
export const clockTime = (at: number) =>
  new Date(at).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
export const longDate = (at: number) => `${dayDate(at)}, ${clockTime(at)}`;
export function hoursLabel(ms: number) {
  const minutes = Math.max(0, Math.round(ms / 60_000));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h${minutes % 60 ? ` ${minutes % 60}m` : ""}` : `${minutes}m`;
}
/** "today 18:40", "yesterday 18:40", or "Tue 2 Dec". */
export function whenLabel(at: number, now = Date.now()) {
  const day = (time: number) => new Date(time).toDateString();
  if (day(at) === day(now)) return `today ${clockTime(at)}`;
  if (day(at) === day(now - DAY)) return `yesterday ${clockTime(at)}`;
  return dayDate(at);
}
