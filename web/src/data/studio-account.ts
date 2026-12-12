// The creator's money, help and messages: payout account, recent payouts,
// help answers and buyer conversations. Shaped like the API responses the real
// studio will read; the name check and transfers are stand-ins until then.

export type PayoutAccount = {
  bank: string;
  /** Two-letter mark on the bank tile. */
  mark: string;
  tone: string;
  number: string;
  holder: string;
};

export const BANKS: { name: string; mark: string; tone: string; mobile?: boolean }[] = [
  { name: "GTBank", mark: "GT", tone: "bg-[#E2621B]" },
  { name: "Access Bank", mark: "AB", tone: "bg-[#F7941D]" },
  { name: "Zenith Bank", mark: "ZB", tone: "bg-[#E30613]" },
  { name: "First Bank", mark: "FB", tone: "bg-[#0F3C78]" },
  { name: "UBA", mark: "UB", tone: "bg-[#D71920]" },
  { name: "Kuda", mark: "KU", tone: "bg-[#40196D]" },
  { name: "OPay", mark: "OP", tone: "bg-[#1DCF9F]", mobile: true },
  { name: "Moniepoint", mark: "MP", tone: "bg-[#0357EE]", mobile: true },
  { name: "PalmPay", mark: "PP", tone: "bg-[#6C2BD9]", mobile: true },
];

/** Payout account and the name on the creator's ID, per creator. */
export const payoutAccounts: Record<string, { account: PayoutAccount; idName: string }> = {
  "fatimabello@gmail.com": {
    account: { bank: "GTBank", mark: "GT", tone: "bg-[#E2621B]", number: "0123454821", holder: "FATIMA ABUBAKAR BELLO" },
    idName: "FATIMA ABUBAKAR BELLO",
  },
  "tunde.adeyemi@gmail.com": {
    account: { bank: "Access Bank", mark: "AB", tone: "bg-[#F7941D]", number: "0098765407", holder: "BABATUNDE ADEYEMI" },
    idName: "BABATUNDE ADEYEMI",
  },
};

/**
 * Stand-in for the bank's name lookup: this one number belongs to a business
 * account, every other number comes back in the creator's own name.
 */
export const BUSINESS_ACCOUNT = { number: "0690112734", holder: "BELLO TEXTILES LTD" };

/** "GTBank ••21", as the dashboard and menus show it. */
export function shortAccount(account: PayoutAccount) {
  return `${account.bank} ••${account.number.slice(-2)}`;
}

/** "GTBank ••••••4821", where there is room for more. */
export function longAccount(account: PayoutAccount) {
  return `${account.bank} ••••••${account.number.slice(-4)}`;
}

export const recentPayouts = [
  { when: "Today", what: "Bridal set · FT-20322", amount: 72450 },
  { when: "30 Oct", what: "2 orders", amount: 156000 },
  { when: "27 Oct", what: "Stacking cuffs · FT-20288", amount: 18400 },
];

/** Bigger withdrawals on a computer that isn't trusted ask for the texted code. */
export const CODE_ABOVE = 200000;
export const MIN_WITHDRAWAL = 1000;

// --- Help ---------------------------------------------------------------------

export const HELP_TOPICS = [
  { id: "paid", icon: "₦", title: "Getting paid", sub: "Payout timing, fees, changing your bank" },
  { id: "shipping", icon: "📦", title: "Shipping", sub: "Booking pickups, customs, lost parcels" },
  { id: "deadlines", icon: "⏱", title: "Orders and deadlines", sub: "The 48-hour rule, sending new dates" },
  { id: "cases", icon: "⚖", title: "Cases and refunds", sub: "What happens when a buyer reports a problem" },
  { id: "listings", icon: "📷", title: "Photos and listings", sub: "Getting approved first time" },
  { id: "badge", icon: "✓", title: "Your badge", sub: "Verification, on-time rate, response time" },
] as const;

export type HelpAnswer = { topic: (typeof HELP_TOPICS)[number]["id"]; question: string; answer: string; words: string[] };

export const HELP_ANSWERS: HelpAnswer[] = [
  {
    topic: "paid",
    question: "When do I get paid?",
    answer:
      "Within 24 hours of the buyer confirming delivery. If the buyer doesn't confirm, it releases itself 7 days after the courier marks it delivered. You can see every pending amount on your dashboard.",
    words: ["paid", "payout", "money", "when", "pending", "release"],
  },
  {
    topic: "paid",
    question: "Are there fees on payouts?",
    answer: "No. Transfers to Nigerian banks and mobile money are free; FITS takes its commission when the order is paid.",
    words: ["fee", "fees", "charge", "commission", "cost"],
  },
  {
    topic: "paid",
    question: "How do I change my bank?",
    answer:
      "Go to Payout details and choose Change account. The new account must be in the name on your ID, and payouts pause for 24 hours after a change.",
    words: ["bank", "account", "change", "switch", "mobile money"],
  },
  {
    topic: "shipping",
    question: "How do I send an order?",
    answer: "Mark it ready, then book a pickup. FITS books the courier, prints the label and handles customs paperwork.",
    words: ["ship", "shipping", "pickup", "courier", "send", "label", "customs"],
  },
  {
    topic: "deadlines",
    question: "What is the 48-hour rule?",
    answer:
      "New orders must be accepted or declined within 48 hours. After that the order cancels itself and the buyer is refunded, so it doesn't count against you, but the sale is lost.",
    words: ["48", "accept", "decline", "deadline", "cancel", "late", "date"],
  },
  {
    topic: "cases",
    question: "What happens when a buyer opens a case?",
    answer:
      "The money for that order is held while you and the buyer agree a fix: a repair, a replacement or a refund. Reply by the date shown and FITS steps in if you can't agree.",
    words: ["case", "refund", "problem", "complaint", "return", "dispute"],
  },
  {
    topic: "listings",
    question: "Why was my listing sent back?",
    answer: "Usually the photos: buyers need to see the piece itself in daylight, front and back, with nothing borrowed from elsewhere.",
    words: ["photo", "photos", "listing", "approved", "rejected", "sent back"],
  },
  {
    topic: "badge",
    question: "How do I keep my verified badge?",
    answer: "Keep your on-time rate above 90% and reply to buyers within a day. Holiday mode doesn't count against either.",
    words: ["badge", "verified", "on-time", "response", "rate"],
  },
];

export function searchHelp(query: string) {
  const words = query.toLowerCase().split(/[^a-z0-9-]+/).filter((word) => word.length > 2);
  if (words.length === 0) return [];
  return HELP_ANSWERS.map((answer) => ({
    answer,
    score: words.filter((word) => answer.words.some((key) => key.startsWith(word) || word.startsWith(key))).length,
  }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((hit) => hit.answer);
}
