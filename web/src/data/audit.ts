// The audit log: every ops action, creators' payout changes and what the
// system did on its own. Entries are fixed clock times on days counted back
// from today, so they agree with the dashboard's "today" activity.

export type AuditType = "money" | "personal" | "verification" | "order" | "moderation" | "settings" | "signin" | "undo";
export type PersonId = "tunde" | "chidinma" | "amaka" | "system";

export const PEOPLE: Record<PersonId, { short: string; full: string; email: string; role: string; tone: string }> = {
  tunde: { short: "Tunde B.", full: "Tunde Bakare", email: "tunde.bakare@fits.ng", role: "Ops lead", tone: "bg-clay-soft" },
  chidinma: { short: "Chidinma O.", full: "Chidinma Okafor", email: "chidinma.okafor@fits.ng", role: "Verification · moderation", tone: "bg-sage" },
  amaka: { short: "Amaka E.", full: "Amaka Eze", email: "amaka.eze@fits.ng", role: "Admin", tone: "bg-forest/15" },
  system: { short: "System", full: "System", email: "system", role: "Automatic", tone: "bg-forest/[0.07]" },
};
export const personByEmail = (email: string | null) => (Object.keys(PEOPLE) as PersonId[]).find((id) => PEOPLE[id].email === email || id === email) ?? null;

export const TYPE_LABEL: Record<AuditType, string> = {
  money: "Money",
  personal: "Personal data",
  verification: "Verification",
  order: "Order",
  moderation: "Moderation",
  settings: "Settings",
  signin: "Sign-in",
  undo: "Undo",
};
export const TYPE_FILTERS: { id: AuditType; label: string }[] = [
  { id: "money", label: "Money moved" },
  { id: "settings", label: "Settings changes" },
  { id: "verification", label: "Verification" },
  { id: "moderation", label: "Moderation" },
  { id: "personal", label: "Personal data" },
  { id: "order", label: "Orders and cases" },
  { id: "signin", label: "Sign-ins" },
];
export const clayTypes: AuditType[] = ["money", "personal"];

/** Entries today, by person and by type — more than the sample below shows. */
export const TODAY_TOTAL = 214;
export const TODAY_BY_PERSON: Record<PersonId, number> = { chidinma: 61, tunde: 38, amaka: 52, system: 63 };
export const TODAY_BY_TYPE: Record<AuditType, number> = { money: 18, personal: 46, verification: 31, moderation: 52, settings: 9, order: 40, signin: 18, undo: 0 };
export const MONEY_TODAY = 212_400;
export const PER_DAY = 205;

export type Row = { label: string; value: string; tone?: "clay" };
export type AuditEntry = {
  id: string;
  /** Days before today. */
  day: number;
  time: string;
  who: PersonId;
  action: string;
  subject: string;
  detail: string;
  type: AuditType;
  /** Words that find it besides the text shown. */
  words?: string;
  /** Undone afterwards: shown crossed out. */
  undone?: boolean;
  rows?: Row[];
  reason?: { title: string; text: string };
  related?: { label: string; href: string }[];
  /** A settings change shown as before → after. */
  change?: { label: string; before: string; after: string }[];
  changeNote?: string;
  device?: { device: string; location: string; signin: string };
  /** For "Who opened personal data". */
  because?: string;
  inCase?: boolean;
  /** What was opened, for "Who opened personal data". */
  opened?: string;
};

const SIGNED = { device: "Chrome · macOS", location: "Lagos, NG", signin: "password + 2-step" };

export const ENTRIES: AuditEntry[] = [
  { id: "AL-7730231", day: 0, time: "10:42:18", who: "tunde", action: "Released escrow early", subject: "FT-20355 · Coral drop earrings", detail: "Kemi confirmed by phone · ₦18,400 to Fatima", type: "money", words: "kemi fatima bello beads", rows: [{ label: "Order", value: "FT-20355 · Coral drop earrings" }, { label: "Buyer", value: "Kemi Ade · Ibadan" }, { label: "Why early", value: "Kemi confirmed by phone it arrived" }, { label: "To Fatima Bello Beads", value: "₦18,400 · Moniepoint MNP-8817", tone: "clay" }, { label: "Escrow after", value: "₦0 held" }] },
  { id: "AL-7730229", day: 0, time: "10:31:04", who: "chidinma", action: "Opened ID document", subject: "Lagos Lace House · NIN", detail: "Verification queue", type: "personal", opened: "Lagos Lace House · NIN document", because: "Verification · Lagos Lace House", inCase: true },
  { id: "AL-7730228", day: 0, time: "10:30:51", who: "chidinma", action: "Opened payout account", subject: "Lagos Lace House", detail: "Verification queue", type: "personal", opened: "Lagos Lace House · payout account", because: "Verification · Lagos Lace House", inCase: true },
  { id: "AL-7730226", day: 0, time: "10:18:22", who: "system", action: "Auto-escalated case", subject: "D-1190 · Never arrived", detail: "No creator reply in 48h", type: "order", words: "kofi ampah studio tolu", related: [{ label: "Open case D-1190", href: "/admin/disputes/d-1190" }] },
  { id: "AL-7730224", day: 0, time: "10:02:11", who: "tunde", action: "Opened delivery address", subject: "Ifeoluwa O.", detail: "Dispute D-1182", type: "personal", opened: "Ifeoluwa O. · delivery address", words: "ifeoluwa oladeni", because: "Dispute D-1182", inCase: true },
  { id: "AL-7730222", day: 0, time: "09:58:21", who: "chidinma", action: "Approved creator", subject: "Fatima Bello Beads", detail: "Re-check after new payout account · badge kept", type: "verification" },
  { id: "AL-7730220", day: 0, time: "09:51:37", who: "tunde", action: "Ruled full refund", subject: "D-1185 · Ankara two-piece", detail: "₦24,000 to buyer · return postage by FITS", type: "money", words: "case d-1185" },
  { id: "AL-7730219", day: 0, time: "09:47:55", who: "amaka", action: "Opened phone number", subject: "Bisi K.", detail: "— opened from search", type: "personal", opened: "Bisi K. · phone number", words: "bisi", because: "— opened from search", inCase: false },
  { id: "AL-7730217", day: 0, time: "09:44:10", who: "chidinma", action: "Added goodwill credit", subject: "Ifeoluwa O. · FT-20452", detail: "£5 from FITS", type: "money", words: "ifeoluwa tote kurmi" },
  { id: "AL-7730215", day: 0, time: "09:40:31", who: "system", action: "Paused courier", subject: "GIG Logistics · Lagos", detail: "Outage detected · due dates paused", type: "settings", related: [{ label: "The outage", href: "/admin/delivery/outages/gig-lagos" }] },
  { id: "AL-7730214", day: 0, time: "09:40:12", who: "amaka", action: "Removed listing", subject: "“Kente scarf” · Accra Weave", detail: "Not handmade · creator notified", type: "moderation", words: "kente scarf factory accra weave" },
  { id: "AL-7730212", day: 0, time: "09:32:05", who: "chidinma", action: "Asked for more info", subject: "Aba Footwear", detail: "Blurry ID · new photo asked for", type: "verification" },
  { id: "AL-7730211", day: 0, time: "09:20:30", who: "tunde", action: "Opened bank account", subject: "Kofi Ampah", detail: "Dispute D-1190", type: "personal", opened: "Kofi Ampah · bank account", words: "kofi ampah studio", because: "Dispute D-1190", inCase: true },
  { id: "AL-7730209", day: 0, time: "09:15:44", who: "system", action: "Flagged at risk", subject: "FT-20410", detail: "2 days to due, not started", type: "order", words: "fatima bello beads" },
  { id: "AL-7730206", day: 0, time: "08:50:02", who: "system", action: "Refunded buyer", subject: "FT-20333 · cancelled", detail: "₦7,500 · creator didn't reply in 48h", type: "money", words: "benin bronze bangle tobi" },
  { id: "AL-7730204", day: 0, time: "08:31:19", who: "amaka", action: "Approved credit over £10", subject: "Tolu O. · FT-20393", detail: "£15 · lead approval", type: "money", words: "tolu yinka customs" },
  { id: "AL-7730201", day: 0, time: "08:02:14", who: "chidinma", action: "Signed in", subject: "Chrome · Lagos", detail: "2-step code ✓", type: "signin" },
  { id: "AL-7730199", day: 0, time: "07:58:40", who: "chidinma", action: "Asked for more info", subject: "Ijebu Beads", detail: "New selfie · name note", type: "verification" },
  { id: "AL-7730197", day: 0, time: "07:55:02", who: "tunde", action: "Signed in", subject: "Safari · Lagos", detail: "Trusted device", type: "signin" },
  { id: "AL-7730195", day: 0, time: "07:41:12", who: "chidinma", action: "Approved creator", subject: "Nsukka Pottery", detail: "Badge issued · selling unlocked", type: "verification" },
  { id: "AL-7730193", day: 0, time: "07:30:48", who: "amaka", action: "Signed in", subject: "Chrome · Lagos", detail: "2-step code ✓", type: "signin" },

  // Yesterday evening: the unusual activity.
  { id: "AL-7729960", day: 1, time: "21:52:01", who: "amaka", action: "Opened ID document", subject: "64th today", detail: "Not in a queue", type: "personal", because: "— no queue item", inCase: false },
  { id: "AL-7729958", day: 1, time: "21:40:22", who: "amaka", action: "Exported report", subject: "Creators and leaderboard · CSV", detail: "Analytics", type: "settings" },
  { id: "AL-7729931", day: 1, time: "21:12:04", who: "amaka", action: "Signed in", subject: "New device · Chrome on Windows · Abuja", detail: "Password + 2-step", type: "signin" },
  { id: "AL-7729870", day: 1, time: "16:04:40", who: "system", action: "Appeal received", subject: "D-1182 · Mules", detail: "Ifeoluwa O. · cobbler's measurements attached", type: "order", words: "aba footwear ifeoluwa", related: [{ label: "The appeal", href: "/admin/disputes/d-1182/appeal" }] },

  // Two days ago: the D-1182 ruling that's now under appeal.
  { id: "AL-7729614", day: 2, time: "10:42:18", who: "tunde", action: "Ruled partial refund", subject: "D-1182 · Mules", detail: "₦19,500 to buyer · ₦53,820 to creator", type: "money", words: "aba footwear ifeoluwa woven leather mules ft-20198", rows: [{ label: "Case", value: "D-1182 · Woven leather mules" }, { label: "Ruling", value: "Partial refund · 25%" }, { label: "To Ifeoluwa O.", value: "₦19,500 · Stripe re_3Q…x2a", tone: "clay" }, { label: "To Aba Footwear", value: "₦53,820 · Moniepoint MNP-8813" }, { label: "Escrow before", value: "₦78,000 held" }, { label: "Escrow after", value: "₦0 held" }], reason: { title: "Reason both sides saw", text: "The mules were made to the 10.2 cm width on the order, so this isn't a fault in the making. Because custom shoes can't be resold, Ifeoluwa gets 25% back to help with having them stretched locally." }, related: [{ label: "Open case D-1182", href: "/admin/disputes/d-1182" }, { label: "Order FT-20198 history", href: "/admin/audit?q=FT-20198" }, { label: "3 earlier entries on this case", href: "/admin/audit?q=D-1182" }], device: SIGNED },
  { id: "AL-7729502", day: 3, time: "11:20:09", who: "tunde", action: "Opened mediation", subject: "D-1182 · Mules", detail: "Escalated after 48h", type: "order", words: "aba footwear ifeoluwa" },
  { id: "AL-7729388", day: 4, time: "15:30:12", who: "system", action: "Creator replied", subject: "D-1182 · Mules", detail: "Aba Footwear · made to the measurements given", type: "order", words: "aba footwear ifeoluwa" },
  { id: "AL-7729201", day: 5, time: "10:12:44", who: "system", action: "Froze escrow", subject: "D-1182 · ₦78,000", detail: "Case opened by Ifeoluwa O.", type: "money", words: "aba footwear ifeoluwa" },

  // 26 days ago: the delivery rule change.
  { id: "AL-7724198", day: 26, time: "09:58:03", who: "tunde", action: "Changed delivery rule", subject: "Courier stuck threshold", detail: "96h → 72h", type: "settings", words: "delivery rules lost", change: [{ label: "Courier stuck after", before: "96 hours", after: "72 hours" }, { label: "Treat as lost after", before: "7 days", after: "5 days" }], changeNote: "DHL Lagos delays — catching stuck parcels a day sooner." },

  // 28 days ago: a rejection, undone and done again.
  { id: "AL-7723905", day: 28, time: "14:24:05", who: "amaka", action: "Rejected creator", subject: "Ikorodu Lace Co.", detail: "Not handmade · fee refunded · re-done", type: "verification", words: "bimpe lawal" },
  { id: "AL-7723902", day: 28, time: "14:22:31", who: "amaka", action: "Undid rejection", subject: "Ikorodu Lace Co.", detail: "8 seconds after · “wrong case”", type: "undo", words: "bimpe lawal" },
  { id: "AL-7723901", day: 28, time: "14:22:23", who: "amaka", action: "Rejected creator", subject: "Ikorodu Lace Co.", detail: "Not handmade · fee refunded", type: "verification", undone: true, words: "bimpe lawal" },
];

/** FT-20391's whole life, as the order history view shows it. */
export const ORDER_HISTORY: Record<string, { title: string; entries: { when: string; by: "buyer" | "creator" | "system" | "ops"; who: string; text: string }[] }> = {
  "FT-20391": {
    title: "FT-20391 · Coral and brass collar · Ifeoluwa O. → Fatima Bello Beads",
    entries: [
      { when: "24 Oct 18:02", by: "buyer", who: "Ifeoluwa", text: "paid ₦84,000 · Stripe pi_3Q…8kd" },
      { when: "24 Oct 19:10", by: "creator", who: "Fatima", text: "accepted the order" },
      { when: "25 Oct 10:40", by: "creator", who: "Fatima", text: "agreed a brass hook clasp and 2 cm extension" },
      { when: "27 Oct 11:20", by: "creator", who: "Fatima", text: "posted a progress photo" },
      { when: "29 Oct 16:05", by: "creator", who: "Fatima", text: "marked it ready" },
      { when: "31 Oct 11:42", by: "system", who: "System", text: "DHL collected · 48 2210 7731" },
      { when: "02 Nov 06:15", by: "system", who: "System", text: "cleared UK customs · duty paid by FITS" },
      { when: "04 Nov 13:02", by: "system", who: "System", text: "delivered" },
      { when: "05 Nov 09:14", by: "buyer", who: "Ifeoluwa", text: "confirmed it arrived" },
      { when: "05 Nov 14:02", by: "system", who: "System", text: "paid Fatima ₦77,280 · Moniepoint ref MNP-7730-21" },
      { when: "05 Nov 14:03", by: "system", who: "System", text: "released escrow · ₦0 held" },
      { when: "06 Nov 08:30", by: "buyer", who: "Ifeoluwa", text: "left a 5★ review with a photo" },
      { when: "06 Nov 10:30", by: "ops", who: "Amaka E.", text: "approved the review photo for display" },
      { when: "06 Nov 10:31", by: "system", who: "System", text: "closed the order" },
    ],
  },
};

export const MONEY_NOTE = "Every money entry links to the payment reference at Paystack or Stripe, so finance can match it to the bank statement.";

// ── Unusual activity ──────────────────────────────────────

export const UNUSUAL = {
  slug: "amaka-id-documents",
  who: "amaka" as PersonId,
  title: "Amaka E. opened 64 creator ID documents in 40 minutes",
  line: "Amaka's usual is 6 an hour. 58 weren't in a verification queue Amaka was working. 2 reports were also exported, from a new device in Abuja at 21:12.",
  flagged: "21:54",
  window: "21:12–21:52",
  steps: [
    { time: "21:12:04", action: "Signed in", detail: "new device · Chrome on Windows · Abuja" },
    { time: "21:14:30", action: "Opened ID document", detail: "Adaeze Nwosu · not in queue" },
    { time: "21:14:52", action: "Opened ID document", detail: "Fatima Bello · not in queue" },
    { time: "21:15:10", action: "Opened ID document", detail: "Kofi Ampah · not in queue" },
    { time: "21:40:22", action: "Exported report", detail: "Creators and leaderboard · CSV" },
    { time: "21:52:01", action: "Opened ID document", detail: "64th today" },
  ],
};

export const PERSONAL_TODAY = 46;
export const AMAKA_REASON = "Bisi rang support about parcel FT-20399 and the call dropped — I looked up the number to ring back. Ticket S-4471.";

// ── Export for an audit ───────────────────────────────────

export const AUDIT_SECTIONS: { key: string; label: string; entries: number }[] = [
  { key: "money", label: "Money moved — rulings, refunds, credits, payouts", entries: 12_600 },
  { key: "settings", label: "Settings changes", entries: 1_120 },
  { key: "verification", label: "Verification decisions", entries: 4_700 },
  { key: "moderation", label: "Moderation decisions", entries: 21_300 },
  { key: "personal", label: "Personal data access", entries: 8_950 },
];
export const AUDIT_DEFAULT = ["money", "settings", "verification"];
export const WHAT_THEY_GET = ["A signed CSV and a PDF summary", "Names of ops staff, not buyers", "Buyer and creator names shortened to initials", "A checksum so it can't be altered unseen"];
export const APPROVAL_DEMO_MS = 3000;

/** Rough size: about a quarter of a kilobyte per entry. */
export const exportSize = (entries: number) => `${((entries * 0.26) / 1000).toFixed(1)} MB`;

// ── Dates ─────────────────────────────────────────────────

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const LAUNCH = new Date(2026, 7, 4);

export function dayOf(daysAgo: number, now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo);
}
export const shortDate = (day: Date) => `${day.getDate()} ${MONTHS[day.getMonth()]}`;
export const longDate = (day: Date) => `${DAYS[day.getDay()]} ${day.getDate()} ${MONTHS[day.getMonth()]}`;
export const fullDate = (day: Date) => `${longDate(day)} ${day.getFullYear()}`;
export const isoDay = (day: Date) => `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
export const parseDay = (value: string | null) => {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
};
export function dayHeading(daysAgo: number, now = new Date()) {
  const day = dayOf(daysAgo, now);
  return daysAgo === 0 ? `Today · ${longDate(day)}` : daysAgo === 1 ? `Yesterday · ${longDate(day)}` : longDate(day);
}
export const spanText = (from: Date, to: Date) => (from.getTime() === to.getTime() ? shortDate(from) : from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear() ? `${from.getDate()}–${to.getDate()} ${MONTHS[to.getMonth()]}` : `${shortDate(from)} – ${shortDate(to)}`);
export const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1;

export type RangeId = "today" | "yesterday" | "7d" | "30d" | "month" | "all" | "custom";
export const RANGE_PRESETS: { id: Exclude<RangeId, "custom">; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "month", label: "This month" },
  { id: "all", label: "All time" },
];

/** Days-ago bounds for a range: [newest, oldest]. */
export function boundsFor(range: RangeId, now = new Date(), from?: Date | null, to?: Date | null): { newest: number; oldest: number; label: string } {
  const today = dayOf(0, now);
  const ago = (day: Date) => Math.round((today.getTime() - day.getTime()) / 86_400_000);
  switch (range) {
    case "yesterday":
      return { newest: 1, oldest: 1, label: "Yesterday" };
    case "7d":
      return { newest: 0, oldest: 6, label: "Last 7 days" };
    case "30d":
      return { newest: 0, oldest: 29, label: "Last 30 days" };
    case "month":
      return { newest: 0, oldest: now.getDate() - 1, label: "This month" };
    case "all":
      return { newest: 0, oldest: ago(LAUNCH), label: "All time" };
    case "custom": {
      const start = from && to && from > to ? to : (from ?? today);
      const end = from && to && from > to ? from : (to ?? today);
      return { newest: Math.max(0, ago(end)), oldest: ago(start), label: spanText(start, end) };
    }
    default:
      return { newest: 0, oldest: 0, label: "Today" };
  }
}

/** Older than a year lives in the archive. */
export const archiveCutoff = (now = new Date()) => new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
