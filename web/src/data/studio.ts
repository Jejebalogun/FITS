// The creator side: shop setup progress for each creator account, and the
// stand-ins for the log-in code check until a real SMS provider is wired up.

export type SetupStepId = "profile" | "identity" | "fee" | "payouts" | "review";

export type SetupStep = {
  id: SetupStepId;
  title: string;
  /** Line under the title before the step is done. */
  todo: string;
  /** Minutes the step usually takes, for "this takes about N more minutes". */
  minutes: number;
  /** Where Continue or Edit goes. FITS's own review has no page. */
  href?: string;
  /** Done by FITS, not by the creator, so it never counts as a step left. */
  ours?: boolean;
};

export const SETUP_STEPS: SetupStep[] = [
  { id: "profile", title: "Shop profile", todo: "Name, craft and where you work", minutes: 2, href: "/studio/register" },
  { id: "identity", title: "Prove it's you", todo: "NIN and a selfie", minutes: 3, href: "/studio/verification" },
  // The fee amount is still an open question in the spec; ₦5,000 is the design's figure.
  { id: "fee", title: "Verification fee", todo: "₦5,000, one time — card, transfer or USSD", minutes: 2, href: "/studio/verification?step=fee" },
  { id: "payouts", title: "Where your money goes", todo: "Bank or mobile money in your own name", minutes: 2, href: "/studio/settings/payouts" },
  { id: "review", title: "We review your shop", todo: "Usually 1–2 days", minutes: 0, ours: true },
];

/** Where the shop is in its life; decides which dashboard the creator sees. */
export type ShopStage = "setup" | "review" | "new" | "open" | "paused";

export type StudioAccount = {
  email: string;
  shop: { name: string; craft: string; city: string };
  /** Short link shown to the creator (fits.ng/…), and the storefront it opens. */
  link: { short: string; href: string };
  stage: ShopStage;
  /** Payout account once added, as the dashboard shows it. */
  bank?: string;
  /** Number the log-in code is texted to. */
  phone: string;
  /** Payouts attached means a code on every new device. */
  payoutsAttached: boolean;
  done: SetupStepId[];
  /** Shop photo for the header; falls back to an initial. */
  avatar?: string;
};

export const studioAccounts: StudioAccount[] = [
  {
    email: "fatimabello@gmail.com",
    shop: { name: "Fatima Bello Beads", craft: "Beadwork", city: "Kano" },
    link: { short: "fits.ng/fatima-bello", href: "/creator/fatima-bello-beads" },
    stage: "setup",
    bank: "GTBank ••21",
    phone: "+2348061254088",
    payoutsAttached: false,
    done: ["profile", "identity"],
    avatar: "/studio/beads.jpg",
  },
  {
    email: "tunde.adeyemi@gmail.com",
    shop: { name: "Adeyemi Adire Studio", craft: "Adire", city: "Abeokuta" },
    link: { short: "fits.ng/adeyemi-adire", href: "/shop" },
    stage: "new",
    bank: "Access ••07",
    phone: "+2348092217731",
    payoutsAttached: true,
    done: ["profile", "identity", "fee", "payouts", "review"],
  },
];

export function getStudioAccount(email: string) {
  const normalised = email.trim().toLowerCase();
  return studioAccounts.find((account) => account.email === normalised);
}

/** Done-line for a finished step, built from what the creator filled in. */
export function doneLine(step: SetupStepId, account: StudioAccount) {
  switch (step) {
    case "profile":
      return `${account.shop.name} · ${account.shop.craft} · ${account.shop.city}`;
    case "identity":
      return "NIN and selfie checked";
    case "fee":
      return "Paid";
    case "payouts":
      return "Bank account added";
    case "review":
      return "Approved";
  }
}

/** +234 ••• ••• 4088 */
export function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return `+${digits.slice(0, 3)} ••• ••• ${digits.slice(-4)}`;
}

/** +234 806 ••• 4088, for settings where the network code helps recognise it. */
export function maskPhoneShort(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return `+${digits.slice(0, 3)} ${digits.slice(3, 6)} ••• ${digits.slice(-4)}`;
}

/** f••••••••@gmail.com */
export function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  return `${local.charAt(0)}${"•".repeat(Math.max(local.length - 1, 3))}@${domain}`;
}

// --- Log-in code stand-ins ------------------------------------------------

/** The code every demo text and email "contains". */
export const DEMO_LOGIN_CODE = "246810";
export const CODE_TRIES = 3;
export const PASSWORD_TRIES = 5;
export const RESEND_SECONDS = 60;
const TRUST_DAYS = 30;

const PENDING_KEY = "fits.studio.pending";
const TRUSTED_KEY = "fits.studio.trusted";

export type PendingLogin = { email: string; remember: boolean; next: string };

/** Password checked, code not yet: held for this tab only. */
export function savePending(pending: PendingLogin) {
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch {
    // Without storage the verify page sends them back to log in.
  }
}

export function readPending(): PendingLogin | null {
  try {
    const stored = window.sessionStorage.getItem(PENDING_KEY);
    return stored ? (JSON.parse(stored) as PendingLogin) : null;
  } catch {
    return null;
  }
}

export function clearPending() {
  try {
    window.sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // Nothing to clear.
  }
}

function readTrusted(): Record<string, number> {
  try {
    const stored = window.localStorage.getItem(TRUSTED_KEY);
    return stored ? (JSON.parse(stored) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function isTrusted(email: string) {
  return (readTrusted()[email] ?? 0) > Date.now();
}

export function trustDevice(email: string) {
  try {
    const trusted = readTrusted();
    trusted[email] = Date.now() + TRUST_DAYS * 24 * 60 * 60 * 1000;
    window.localStorage.setItem(TRUSTED_KEY, JSON.stringify(trusted));
  } catch {
    // They'll be asked for a code next time instead.
  }
}
