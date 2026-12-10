// Shop settings the studio keeps for each creator: where couriers collect,
// where the shop ships, its policies, alerts, sign-in safety and the ID on
// file. What the creator changes is kept on the device and layered on top.

export const DAY = 86_400_000;

export const CRAFT_OPTIONS = ["Beadwork", "Jewellery", "Bridal", "Adire", "Textiles", "Aso-oke", "Leatherwork", "Basketry", "Tailoring", "Home and living"];

export type Country = {
  code: string;
  name: string;
  flag: string;
  courier?: "DHL" | "GIG Logistics";
  days?: string;
  /** What a buyer there typically pays for delivery. */
  buyerPays?: string;
  duty?: boolean;
};

export const COUNTRIES: Country[] = [
  { code: "NG", name: "Nigeria", flag: "🇳🇬", courier: "GIG Logistics", days: "1–3 days", buyerPays: "~₦3,500" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", courier: "DHL", days: "4–6 days", buyerPays: "~£24", duty: true },
  { code: "US", name: "United States", flag: "🇺🇸", courier: "DHL", days: "5–8 days", buyerPays: "~£30", duty: true },
  { code: "CA", name: "Canada", flag: "🇨🇦", courier: "DHL", days: "6–9 days", buyerPays: "~£28" },
  { code: "GH", name: "Ghana", flag: "🇬🇭", courier: "GIG Logistics", days: "3–5 days", buyerPays: "~₦12,000" },
  { code: "CM", name: "Cameroon", flag: "🇨🇲", courier: "GIG Logistics", days: "5–8 days", buyerPays: "~₦14,000" },
  { code: "CV", name: "Cape Verde", flag: "🇨🇻" },
  { code: "DE", name: "Germany", flag: "🇩🇪", courier: "DHL", days: "5–7 days", buyerPays: "~£26", duty: true },
  { code: "IE", name: "Ireland", flag: "🇮🇪", courier: "DHL", days: "5–7 days", buyerPays: "~£25", duty: true },
  { code: "FR", name: "France", flag: "🇫🇷", courier: "DHL", days: "5–7 days", buyerPays: "~£26", duty: true },
  { code: "NL", name: "Netherlands", flag: "🇳🇱", courier: "DHL", days: "5–7 days", buyerPays: "~£26", duty: true },
  { code: "ZA", name: "South Africa", flag: "🇿🇦", courier: "DHL", days: "4–6 days", buyerPays: "~£22" },
  { code: "KE", name: "Kenya", flag: "🇰🇪", courier: "DHL", days: "4–6 days", buyerPays: "~£22" },
  { code: "BJ", name: "Benin", flag: "🇧🇯", courier: "GIG Logistics", days: "2–4 days", buyerPays: "~₦9,000" },
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪", courier: "DHL", days: "4–6 days", buyerPays: "~£24" },
  { code: "AU", name: "Australia", flag: "🇦🇺", courier: "DHL", days: "7–10 days", buyerPays: "~£34" },
];

export const countryOf = (code: string) => COUNTRIES.find((item) => item.code === code);

/** Where buyers who saved the shop's pieces live, for "most asked for". */
export const ASKED_FOR: { code: string; count: number }[] = [
  { code: "US", count: 14 },
  { code: "CA", count: 6 },
  { code: "IE", count: 3 },
];

export type PickupAddress = { street: string; area: string; state: string; landmark: string; phone: string };

export type Policies = {
  returnDays: 0 | 7 | 14;
  returns: string;
  custom: string;
  care: string;
};

export const RETURN_TEXT: Record<Policies["returnDays"], string> = {
  0: "Ready-to-ship pieces can't be returned for a change of mind. If one arrives faulty or not as described, you'll get a refund.",
  7: "Unworn pieces can come back within 7 days of delivery. The buyer pays postage back to me.",
  14: "Ready-to-ship pieces can be returned within 14 days if unworn. Custom-length pieces can't be returned unless they're faulty — I'll repair or remake them.",
};

/** Wording that takes away buyer protection, and what to say instead. */
export const POLICY_LIMITS: { match: RegExp; instead: string }[] = [
  {
    match: /no refunds?(?: for any reason| at all| whatsoever| under any circumstances)?[^.]*(?:once i'?ve started|\.|$)|non-refundable/i,
    instead: "Custom pieces can't be returned for a change of mind. If it arrives faulty or doesn't match what we agreed, you'll get a refund.",
  },
  {
    match: /(?:all sales|sales) (?:are )?final/i,
    instead: "Pieces can't be returned for a change of mind. If one arrives faulty or not as described, you'll get a refund.",
  },
];

export type ShopSettingsSeed = {
  address: PickupAddress;
  packing: 0 | 1 | 2;
  shipsTo: string[];
  suggested: string[];
  policies: Policies;
  /** Days from today until the ID on file expires. */
  idExpiresIn: number;
  verifiedSince: string;
  followers: number;
  pieces: number;
};

const fatima: ShopSettingsSeed = {
  address: { street: "14 Gidan Makama Road", area: "Kofar Mata", state: "Kano", landmark: "Green gate by the mosque", phone: "+2348061254088" },
  packing: 1,
  shipsTo: ["NG", "GB", "US", "GH"],
  suggested: ["DE"],
  policies: {
    returnDays: 14,
    returns: RETURN_TEXT[14],
    custom: "I make every piece to the length you send. Please measure around your neck, not the necklace. I'm happy to change clasps or colours — just message me before I start.",
    care: "",
  },
  idExpiresIn: 18,
  verifiedSince: "14 August 2026",
  followers: 1840,
  pieces: 24,
};

const tunde: ShopSettingsSeed = {
  address: { street: "3 Itoku Market Road", area: "Itoku", state: "Ogun", landmark: "", phone: "+2348092217731" },
  packing: 2,
  shipsTo: ["NG"],
  suggested: ["GB", "US"],
  policies: { returnDays: 7, returns: RETURN_TEXT[7], custom: "", care: "" },
  idExpiresIn: 900,
  verifiedSince: "2 September 2026",
  followers: 0,
  pieces: 0,
};

export function settingsFor(email: string): ShopSettingsSeed {
  return email === "tunde.adeyemi@gmail.com" ? tunde : fatima;
}

export const ID_TYPES = ["NIN slip", "Driver's licence", "Passport", "Voter's card"];

/** Alerts and where each goes. `null` means the channel isn't offered. */
export type AlertChannels = { sms: boolean | null; push: boolean; email: boolean };
export type AlertRow = { id: string; group: "Orders" | "Money" | "Shop"; title: string; sub?: string; locked?: boolean; defaults: AlertChannels };

export const ALERTS: AlertRow[] = [
  { id: "new-order", group: "Orders", title: "New order", sub: "With the piece, size and 48-hour deadline", defaults: { sms: true, push: true, email: true } },
  { id: "accept-left", group: "Orders", title: "12 hours left to accept", sub: "Only if you haven't accepted yet", defaults: { sms: true, push: true, email: false } },
  { id: "buyer-change", group: "Orders", title: "Buyer cancelled or asked for a change", defaults: { sms: false, push: true, email: true } },
  { id: "courier", group: "Orders", title: "Courier collected · delivered", defaults: { sms: false, push: true, email: false } },
  { id: "payout", group: "Money", title: "Payout sent", sub: "Each time money reaches your account", defaults: { sms: true, push: true, email: true } },
  { id: "problem", group: "Money", title: "Problem reported by a buyer", sub: "You have 48 hours to reply", locked: true, defaults: { sms: true, push: true, email: true } },
  { id: "message", group: "Shop", title: "New message", defaults: { sms: false, push: true, email: false } },
  { id: "review", group: "Shop", title: "New review", defaults: { sms: false, push: true, email: true } },
  { id: "piece", group: "Shop", title: "Piece approved or sent back", defaults: { sms: false, push: true, email: true } },
  { id: "tips", group: "Shop", title: "Tips and FITS news", sub: "Once a month at most", defaults: { sms: null, push: false, email: true } },
];

export type Quiet = { on: boolean; from: number; until: number; days: number[]; keepAccept: boolean };
export const DEFAULT_QUIET_HOURS: Quiet = { on: false, from: 22, until: 7, days: [0, 1, 2, 3, 4, 5, 6], keepAccept: true };
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export type Device = { id: string; name: string; kind: "phone" | "computer"; place: string; when: string; strange?: boolean };

export const DEVICES: Device[] = [
  { id: "tecno", name: "Tecno Spark 10 · FITS app", kind: "phone", place: "Kano, Nigeria", when: "2 hours ago" },
  { id: "laptop", name: "Laptop · Chrome", kind: "computer", place: "Kano, Nigeria", when: "2 days ago" },
  { id: "iphone", name: "Safari on iPhone", kind: "phone", place: "Lagos, Nigeria", when: "12 Nov" },
];

export const STRANGE_DEVICE: Device = { id: "windows", name: "Windows laptop · Edge", kind: "computer", place: "Lagos", when: "today 03:14", strange: true };

export const CLOSE_REASONS = ["Not enough orders", "Fees are too high", "Too much work", "Moving to another platform", "Something else"];
/** Closed shops keep everything this long. */
export const REOPEN_DAYS = 30;

/** Stand-in for the bank's name lookup when changing the payout account. */
export const OTHER_HOLDERS: Record<string, string> = { "0987654321": "AISHA M. BELLO", "0690112734": "BELLO TEXTILES LTD" };
/** New payout accounts wait this long before money goes to them. */
export const NEW_ACCOUNT_WAIT = 48 * 60 * 60 * 1000;
/** Stand-in for the FITS team checking a new ID. */
export const ID_CHECK_AFTER = 45_000;
/** Taken links, for the shop link check. */
export const TAKEN_LINKS = ["kano-beads", "fits", "shop", "help", "yinka", "beads"];

export function backupCodes() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = () => Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
  return Array.from({ length: 10 }, () => `${part()}-${part()}`);
}

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30);
