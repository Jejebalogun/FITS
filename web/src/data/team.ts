// Team and access: who is on the ops team, what each role can do, the week's
// shifts, field agents and the sign-in rules. Today is Fri 11 Dec 2026.

export type TeamRole = "Support" | "Verification" | "Moderation" | "Disputes" | "Logistics" | "Finance lead" | "Ops lead" | "Admin";

/** The roles a lead can hand out. Admin is set up by engineering. */
export const ROLE_CHOICES: TeamRole[] = ["Support", "Verification", "Moderation", "Disputes", "Logistics", "Finance lead", "Ops lead"];
export const LEAD_ROLES: TeamRole[] = ["Ops lead", "Admin"];
/** Roles that can open ID documents or bank details. */
export const PERSONAL_ROLES: TeamRole[] = ["Verification", "Disputes", "Finance lead", "Ops lead", "Admin"];

export const ROLE_WORD: Record<TeamRole, string> = {
  Support: "Support",
  Verification: "Verifier",
  Moderation: "Moderator",
  Disputes: "Disputes mediator",
  Logistics: "Logistics",
  "Finance lead": "Finance lead",
  "Ops lead": "Ops lead",
  Admin: "Admin",
};
/** What the invite email says the job is. */
export const ROLE_JOB: Record<TeamRole, string> = {
  Support: "You'll answer buyers and creators and add small goodwill credits.",
  Verification: "You'll check new creators' documents and work before they can sell.",
  Moderation: "You'll review new listings and posts.",
  Disputes: "You'll mediate between buyers and creators and rule on cases.",
  Logistics: "You'll look after couriers, routes and rates.",
  "Finance lead": "You'll sign off fee changes and see payouts.",
  "Ops lead": "You'll run the ops team.",
  Admin: "You'll run the ops tools.",
};

export type Ability = { key: string; label: string };
export const ABILITIES: Ability[] = [
  { key: "see", label: "See orders and people" },
  { key: "personal", label: "Open IDs and bank details" },
  { key: "approve", label: "Approve creators" },
  { key: "listings", label: "Remove listings" },
  { key: "disputes", label: "Rule on disputes" },
  { key: "credits", label: "Goodwill credits" },
  { key: "fees", label: "Change fees" },
  { key: "rules", label: "Change rules and couriers" },
  { key: "people", label: "Invite or remove people" },
  { key: "audit", label: "Full audit log" },
];

/** "✓", "—" or a note, by ability and role column. */
export const MATRIX_COLUMNS: { role: TeamRole; label: string }[] = [
  { role: "Support", label: "Support" },
  { role: "Verification", label: "Verify" },
  { role: "Moderation", label: "Moderate" },
  { role: "Disputes", label: "Disputes" },
  { role: "Logistics", label: "Logistics" },
  { role: "Finance lead", label: "Finance" },
  { role: "Ops lead", label: "Ops lead" },
];
export const MATRIX: Record<string, Partial<Record<TeamRole, string>>> = {
  see: { Support: "✓", Verification: "✓", Moderation: "✓", Disputes: "✓", Logistics: "✓", "Finance lead": "✓", "Ops lead": "✓" },
  personal: { Verification: "✓", Disputes: "✓", "Finance lead": "✓", "Ops lead": "✓" },
  approve: { Verification: "✓", "Ops lead": "✓" },
  listings: { Moderation: "✓", "Ops lead": "✓" },
  disputes: { Disputes: "✓", "Ops lead": "✓" },
  credits: { Support: "≤ £10", Disputes: "≤ £10", Logistics: "≤ £10", "Finance lead": "✓", "Ops lead": "✓" },
  fees: { "Finance lead": "2nd approver", "Ops lead": "1st approver" },
  rules: { Logistics: "✓", "Ops lead": "✓" },
  people: { "Ops lead": "✓" },
  audit: { "Finance lead": "✓", "Ops lead": "✓" },
};
export function can(roles: TeamRole[], ability: string) {
  const row = MATRIX[ability];
  return roles.some((role) => (role === "Admin" ? true : Boolean(row[role])));
}
/** Abilities as the invite form lists them, with why the rest are off. */
export const INVITE_ABILITIES = [
  { key: "see", label: "See orders, buyers and creators", needs: "" },
  { key: "message", label: "Message buyers and creators", needs: "" },
  { key: "credits", label: "Add goodwill credits up to £10", needs: "Needs Support, Disputes or Logistics" },
  { key: "personal", label: "Open ID documents or bank details", needs: "Needs Verification or Disputes" },
  { key: "money", label: "Move money or change settings", needs: "Leads only" },
];
export function inviteCan(roles: TeamRole[], key: string) {
  if (key === "see" || key === "message") return roles.length > 0;
  if (key === "money") return roles.some((role) => LEAD_ROLES.includes(role) || role === "Finance lead");
  return can(roles, key);
}

export type Device = { name: string; when: string; fresh?: boolean };
export type Member = {
  id: string;
  name: string;
  first: string;
  short: string;
  email: string;
  roles: TeamRole[];
  joined: string;
  /** Last seen, as the list shows it. */
  last: string;
  onShift: boolean;
  tone: string;
  devices: Device[];
  month: { label: string; value: string }[];
  /** What happens to their open work if they're removed. */
  open: { item: string; what: string; to: string }[];
  /** Past actions in the audit log. */
  actions: number;
  /** A login in this demo, so role changes and removal take effect. */
  login?: boolean;
};

export const MEMBERS: Member[] = [
  {
    id: "tunde",
    name: "Tunde Bakare",
    first: "Tunde",
    short: "Tunde B.",
    email: "tunde.bakare@fits.ng",
    roles: ["Ops lead", "Logistics"],
    joined: "4 Aug 2026",
    last: "Now · on shift",
    onShift: true,
    tone: "bg-clay-soft",
    devices: [
      { name: "Chrome · macOS · Lagos", when: "Now" },
      { name: "Safari · iPhone · Lagos", when: "Yesterday 22:40" },
    ],
    month: [
      { label: "Disputes ruled", value: "38" },
      { label: "Approvals given", value: "21" },
      { label: "Median time to rule", value: "3h 10m" },
    ],
    open: [{ item: "D-1182", what: "Dispute · escalated", to: "Amaka E." }],
    actions: 2_140,
    login: true,
  },
  {
    id: "chidinma",
    name: "Chidinma Okafor",
    first: "Chidinma",
    short: "Chidinma O.",
    email: "chidinma.okafor@fits.ng",
    roles: ["Verification", "Moderation"],
    joined: "4 Aug 2026",
    last: "Now · on shift",
    onShift: true,
    tone: "bg-sage",
    devices: [{ name: "Chrome · Windows · Lagos", when: "Now" }],
    month: [
      { label: "Creators verified", value: "212" },
      { label: "Listings moderated", value: "860" },
      { label: "Median time per decision", value: "1m 05s" },
    ],
    open: [
      { item: "VQ · Aba Footwear", what: "Verification · clearer ID came in", to: "Tunde B." },
      { item: "MQ-8830", what: "Post · making-of video", to: "Amaka E." },
    ],
    actions: 3_870,
    login: true,
  },
  {
    id: "ngozi",
    name: "Ngozi Adeleke",
    first: "Ngozi",
    short: "Ngozi A.",
    email: "ngozi.adeleke@fits.ng",
    roles: ["Finance lead"],
    joined: "4 Aug 2026",
    last: "2 hours ago",
    onShift: false,
    tone: "bg-sand",
    devices: [{ name: "Edge · Windows · Lagos", when: "Today 09:24" }],
    month: [
      { label: "Fee changes signed off", value: "3" },
      { label: "Payout batches checked", value: "11" },
      { label: "Refunds over £100 approved", value: "9" },
    ],
    open: [{ item: "Payout batch 11 Dec", what: "Finance · waiting for sign-off", to: "Tunde B." }],
    actions: 640,
  },
  {
    id: "amaka",
    name: "Amaka Eze",
    first: "Amaka",
    short: "Amaka E.",
    email: "amaka.eze@fits.ng",
    roles: ["Admin"],
    joined: "4 Aug 2026",
    last: "Yesterday",
    onShift: false,
    tone: "bg-forest/15",
    devices: [
      { name: "Chrome · macOS · Lagos", when: "Yesterday 18:12" },
      { name: "Chrome · Windows · Abuja", when: "Yesterday 21:12 · new device", fresh: true },
    ],
    month: [
      { label: "Listings moderated", value: "1,240" },
      { label: "Median time per decision", value: "42s" },
      { label: "Overturned on appeal", value: "3" },
    ],
    open: [
      { item: "MQ-8821", what: "Listing · coral collar, short", to: "Chidinma O." },
      { item: "14 listings", what: "Moderation · reserved", to: "the moderation queue" },
    ],
    actions: 2_960,
    login: true,
  },
  {
    id: "femi",
    name: "Femi Ojo",
    first: "Femi",
    short: "Femi O.",
    email: "femi.ojo@fits.ng",
    roles: ["Disputes"],
    joined: "18 Aug 2026",
    last: "Now · on shift",
    onShift: true,
    tone: "bg-moss",
    devices: [{ name: "Chrome · Linux · Ibadan", when: "Now" }],
    month: [
      { label: "Cases closed", value: "64" },
      { label: "Median time to close", value: "2d 4h" },
      { label: "Rulings appealed", value: "2" },
    ],
    open: [
      { item: "D-1197", what: "Dispute · watching only", to: "Tunde B." },
      { item: "D-1203", what: "Dispute · waiting on buyer", to: "Tunde B." },
    ],
    actions: 1_310,
  },
  {
    id: "kofi",
    name: "Kofi Danjuma",
    first: "Kofi",
    short: "Kofi D.",
    email: "kofi.danjuma@fits.ng",
    roles: ["Moderation"],
    joined: "2 Sep 2026",
    last: "Yesterday 23:58",
    onShift: false,
    tone: "bg-forest/10",
    devices: [{ name: "Firefox · Windows · Kano", when: "Yesterday 23:58" }],
    month: [
      { label: "Listings moderated", value: "1,020" },
      { label: "Median time per decision", value: "38s" },
      { label: "Overturned on appeal", value: "1" },
    ],
    open: [{ item: "9 listings", what: "Moderation · reserved", to: "the moderation queue" }],
    actions: 1_880,
  },
  {
    id: "segun",
    name: "Segun Afolabi",
    first: "Segun",
    short: "Segun A.",
    email: "segun.afolabi@fits.ng",
    roles: ["Verification", "Moderation"],
    joined: "4 Aug 2026",
    last: "3 days ago",
    onShift: false,
    tone: "bg-sand",
    devices: [{ name: "Chrome · macOS · Lagos", when: "Tue 17:02" }],
    month: [
      { label: "Creators verified", value: "48" },
      { label: "Listings moderated", value: "310" },
      { label: "Median time per decision", value: "1m 20s" },
    ],
    open: [
      { item: "VQ · Ijebu", what: "Verification · waiting on creator", to: "Chidinma O." },
      { item: "MQ-8821", what: "Listing · coral collar, short", to: "Amaka E." },
      { item: "MQ-8830", what: "Post · making-of video", to: "Amaka E." },
      { item: "D-1197", what: "Dispute · watching only", to: "Tunde B." },
    ],
    actions: 412,
  },
  {
    id: "ifeoma",
    name: "Ifeoma Nwankwo",
    first: "Ifeoma",
    short: "Ifeoma N.",
    email: "ifeoma.nwankwo@fits.ng",
    roles: ["Support"],
    joined: "1 Oct 2026",
    last: "Yesterday 17:30",
    onShift: false,
    tone: "bg-sage",
    devices: [{ name: "Chrome · Windows · Enugu", when: "Yesterday 17:30" }],
    month: [
      { label: "Conversations answered", value: "540" },
      { label: "Median first reply", value: "6m" },
      { label: "Goodwill credits", value: "£180" },
    ],
    open: [{ item: "S-4471", what: "Support · call back", to: "the support queue" }],
    actions: 1_020,
  },
  {
    id: "bayo",
    name: "Bayo Adewale",
    first: "Bayo",
    short: "Bayo A.",
    email: "bayo.adewale@fits.ng",
    roles: ["Logistics"],
    joined: "14 Oct 2026",
    last: "Today 07:50",
    onShift: false,
    tone: "bg-moss",
    devices: [{ name: "Chrome · Android · Lagos", when: "Today 07:50" }],
    month: [
      { label: "Failed bookings fixed", value: "71" },
      { label: "Courier invoices checked", value: "4" },
      { label: "Rates updated", value: "2" },
    ],
    open: [{ item: "FT-20464", what: "Booking · weight wrong", to: "Tunde B." }],
    actions: 530,
  },
];

export const member = (id: string) => MEMBERS.find((one) => one.id === id);

export const REMOVED = [
  { id: "tola", name: "Tola Bello", email: "tola.bello@fits.ng", roles: ["Support"] as TeamRole[], when: "30 Oct", by: "Tunde B.", reason: "Contract ended" },
  { id: "musa", name: "Musa Garba", email: "musa.garba@fits.ng", roles: ["Moderation"] as TeamRole[], when: "14 Nov", by: "Amaka E.", reason: "Moved to the engineering team" },
];

export const INVITE_HOURS = 72;
export type Invite = { id: string; name: string; email: string; roles: TeamRole[]; area?: string; by: string; byFirst: string; /** Hours before now it was sent. */ sentAgo: number; bounced?: boolean };
export const INVITES: Invite[] = [
  { id: "kelechi", name: "Kelechi Nwosu", email: "kelechi.nwosu@fits.ng", roles: ["Moderation"], by: "Tunde B.", byFirst: "Tunde", sentAgo: 49 },
  { id: "sola", name: "Sola Bankole", email: "sola.bankole@fits.ng", roles: ["Verification"], by: "Tunde B.", byFirst: "Tunde", sentAgo: 67, bounced: true },
  { id: "emeka", name: "Emeka Obi", email: "emeka.obi@fits.ng", roles: ["Support"], area: "Field agent · Aba", by: "Chidinma O.", byFirst: "Chidinma", sentAgo: 90 },
];

// ——— Shifts: this week, Mon 7 – Sun 13 Dec ———

export const WEEK = [
  { key: "mon", label: "Mon 7" },
  { key: "tue", label: "Tue 8" },
  { key: "wed", label: "Wed 9" },
  { key: "thu", label: "Thu 10" },
  { key: "fri", label: "Fri 11" },
  { key: "sat", label: "Sat 12" },
  { key: "sun", label: "Sun 13" },
] as const;
export type Day = (typeof WEEK)[number]["key"];
export type Shift = { person: string; day: Day; hours: string; lead?: boolean };

export const SHIFTS: Shift[] = [
  ...(["mon", "tue", "wed", "fri", "sat"] as Day[]).map((day) => ({ person: "chidinma", day, hours: "08-16" })),
  ...(["tue", "wed", "thu", "fri", "sun"] as Day[]).map((day) => ({ person: "amaka", day, hours: day === "sun" ? "08-16" : "12-20" })),
  ...(["mon", "tue", "wed", "thu", "fri"] as Day[]).map((day) => ({ person: "tunde", day, hours: "09-17", lead: true })),
  { person: "tunde", day: "sat", hours: "10-14", lead: true },
  ...(["mon", "tue", "wed", "thu", "fri"] as Day[]).map((day) => ({ person: "femi", day, hours: "10-18" })),
  ...(["mon", "tue", "thu", "fri", "sat", "sun"] as Day[]).map((day) => ({ person: "kofi", day, hours: "16-24" })),
];
/** Who works which queue on a shift. */
export const SHIFT_PEOPLE = ["chidinma", "amaka", "tunde", "femi", "kofi"];
export const SWAP = { id: "swap-sat", from: "chidinma", to: "amaka", gives: { day: "sat" as Day, hours: "08-16" }, gets: { day: "sun" as Day, hours: "08-16" } };
/** Sunday evening: when creators apply most. */
export const GAP = { day: "sun" as Day, hours: "16:00–24:00", label: "Sun 13 Dec, 16:00–24:00", applied: 14 };

// ——— Field agents ———

export type AgentCreator = { name: string; onboarded: string; status: "Verified" | "Waiting on consent" | "In verification" | "Not approved"; gmv: string };
export type Agent = {
  id: string;
  name: string;
  first: string;
  area: string;
  brought: number;
  approved: number | null;
  selling: number;
  gmv: string;
  disputes: number;
  since: string;
  status: "Active" | "Low approval" | "Invited";
  creators: AgentCreator[];
  note?: string;
};
export const AGENT_PAY = 2_000;
export const AGENTS: Agent[] = [
  {
    id: "chidi-nnamdi",
    name: "Chidi Nnamdi",
    first: "Chidi",
    area: "Aba, Abia",
    brought: 34,
    approved: 31,
    selling: 27,
    gmv: "₦3.1m",
    disputes: 0,
    since: "Aug 2026",
    status: "Active",
    creators: [
      { name: "Aba Footwear", onboarded: "12 Sep", status: "Verified", gmv: "₦1.2m" },
      { name: "Ariaria Leather", onboarded: "3 Oct", status: "Verified", gmv: "₦640k" },
      { name: "Mama Ngozi Shoes", onboarded: "28 Nov", status: "Waiting on consent", gmv: "—" },
      { name: "Umuahia Raffia", onboarded: "19 Nov", status: "In verification", gmv: "—" },
    ],
  },
  {
    id: "hauwa-sani",
    name: "Hauwa Sani",
    first: "Hauwa",
    area: "Kano",
    brought: 28,
    approved: 27,
    selling: 24,
    gmv: "₦2.4m",
    disputes: 0,
    since: "Aug 2026",
    status: "Active",
    creators: [
      { name: "Kano Dye Pits", onboarded: "2 Sep", status: "Verified", gmv: "₦910k" },
      { name: "Kurmi Leather Co.", onboarded: "9 Sep", status: "Verified", gmv: "₦3.9m" },
      { name: "Dala Weavers", onboarded: "4 Dec", status: "In verification", gmv: "—" },
    ],
  },
  {
    id: "kunle-ade",
    name: "Kunle Ade",
    first: "Kunle",
    area: "Ibadan, Oyo",
    brought: 12,
    approved: 7,
    selling: 6,
    gmv: "₦420k",
    disputes: 1,
    since: "Sep 2026",
    status: "Low approval",
    note: "5 of the 12 were machine-made work. Worth a call before more come in.",
    creators: [
      { name: "Bodija Adire", onboarded: "20 Sep", status: "Verified", gmv: "₦210k" },
      { name: "Oja Oba Prints", onboarded: "6 Oct", status: "Not approved", gmv: "—" },
      { name: "Ibadan Brass", onboarded: "2 Nov", status: "Not approved", gmv: "—" },
    ],
  },
  { id: "esther-bassey", name: "Esther Bassey", first: "Esther", area: "Calabar", brought: 0, approved: null, selling: 0, gmv: "—", disputes: 0, since: "Dec 2026", status: "Invited", creators: [] },
];
export const agent = (id: string) => AGENTS.find((one) => one.id === id);

// ——— Sign-in rules ———

export const SIGNIN_RULES = [
  { key: "twoStep", label: "2-step sign-in for everyone", sub: "Authenticator app or SMS", on: true, locked: true },
  { key: "eightHours", label: "Sign out after 8 hours", sub: "Or 30 minutes without activity", on: true },
  { key: "moneyStep", label: "Ask again for 2-step before moving money", sub: "Rulings, refunds, credits over £10", on: true },
  { key: "newDevice", label: "Alert a lead on a new device", sub: "", on: true },
  { key: "nigeriaOnly", label: "Only sign in from Nigeria", sub: "Off — Tunde travels to London", on: false },
] as const;
export type SigninRule = (typeof SIGNIN_RULES)[number]["key"];
export const SIGNIN_MONTH = { signins: 1_412, failed: 23, locked: "1 · cleared" };
/** Who a rule would catch out, so saving can warn. */
export const SIGNIN_WARNINGS: Partial<Record<SigninRule, { on?: string; off?: string }>> = {
  nigeriaOnly: { on: "Tunde is in London from Tue 15 Dec and couldn't sign in until back in Nigeria." },
  eightHours: { off: "Sessions on shared computers would stay open overnight." },
  moneyStep: { off: "A stolen session could move money without a second check." },
  newDevice: { off: "Nobody would hear about sign-ins like Amaka's from Abuja last night." },
};
