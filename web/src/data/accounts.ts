// Mock accounts standing in for the users table until an auth provider is wired up.
// Shaped the way the real API would return a user: one record per person, buyer by
// default, `isCreator` as a privilege on the same account rather than a second account.
export type Account = {
  email: string;
  password: string;
  /** Month the account was created, as the sign-up conflict card shows it. */
  joined: string;
  isCreator: boolean;
  /** Shown in greetings; the studio uses the first word. */
  name?: string;
};

export const accounts: Account[] = [
  {
    email: "amara.obi@gmail.com",
    password: "fitslagos1",
    joined: "March",
    isCreator: false,
  },
  {
    email: "tunde.adeyemi@gmail.com",
    password: "adirestudio7",
    joined: "January",
    isCreator: true,
    name: "Tunde Adeyemi",
  },
  {
    // A creator part-way through shop setup, for the studio log-in screens.
    email: "fatimabello@gmail.com",
    password: "beadskano26",
    joined: "October",
    isCreator: true,
    name: "Fatima Bello",
  },
];

export function findAccount(email: string) {
  const normalised = email.trim().toLowerCase();
  return accounts.find((account) => account.email === normalised);
}

/** Stand-in for the network round trip, so loading states are visible. */
export function pause(ms = 900) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Passwords changed in the studio are kept on this device, so the new one works at the next log-in.
const PASSWORDS_KEY = "fits.passwords";

function changedPasswords(): Record<string, { password: string; at: number }> {
  try {
    return JSON.parse(window.localStorage.getItem(PASSWORDS_KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** Whether the typed password is this account's current one. */
export function passwordMatches(account: Account, typed: string) {
  const changed = typeof window === "undefined" ? undefined : changedPasswords()[account.email];
  return (changed?.password ?? account.password) === typed;
}

export function changePassword(email: string, password: string) {
  const all = changedPasswords();
  all[email] = { password, at: Date.now() };
  try {
    window.localStorage.setItem(PASSWORDS_KEY, JSON.stringify(all));
  } catch {
    // Not kept; the old password still works.
  }
}

/** When the password was last changed here, if it was. */
export function passwordChangedAt(email: string) {
  return typeof window === "undefined" ? undefined : changedPasswords()[email]?.at;
}
