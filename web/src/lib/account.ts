import type {
  Fit,
  MeasureField,
  MeasureProfile,
  Measurements,
  NotificationPrefs,
  SavedList,
} from "@/components/marketplace/ShopperProvider";
import type { CardBrand } from "@/lib/checkout";

// --- Measurements --------------------------------------------------------------------

export type FieldInfo = {
  key: MeasureField;
  label: string;
  /** Plausible range in centimetres, for catching a slip of the tape. */
  range?: [number, number];
  guide: { title: string; steps: string[]; mark: "bust" | "waist" | "hips" | "shoulder" | "arm" | "leg" | "height" | "foot" };
};

export const FIELDS: FieldInfo[] = [
  {
    key: "bust",
    label: "Bust",
    range: [60, 160],
    guide: {
      title: "Measuring your bust",
      steps: [
        "Stand straight with your arms down.",
        "Wrap the tape round the fullest part of your chest.",
        "Keep it level across your back, and breathe normally.",
      ],
      mark: "bust",
    },
  },
  {
    key: "waist",
    label: "Waist",
    range: [45, 160],
    guide: {
      title: "Measuring your waist",
      steps: [
        "Find your natural waist — the narrowest part, usually just above your belly button.",
        "Breathe out normally and keep the tape level all the way round.",
        "Read the number where the tape meets, without pulling it tight.",
      ],
      mark: "waist",
    },
  },
  {
    key: "hips",
    label: "Hips",
    range: [60, 170],
    guide: {
      title: "Measuring your hips",
      steps: [
        "Stand with your feet together.",
        "Wrap the tape round the fullest part of your hips and bottom.",
        "Keep it level — check in a mirror if you can.",
      ],
      mark: "hips",
    },
  },
  {
    key: "shoulder",
    label: "Shoulder width",
    range: [28, 60],
    guide: {
      title: "Measuring your shoulders",
      steps: [
        "Find the bony point at the edge of each shoulder.",
        "Measure straight across your back, from one point to the other.",
        "A friend makes this one much easier.",
      ],
      mark: "shoulder",
    },
  },
  {
    key: "arm",
    label: "Arm length",
    range: [40, 80],
    guide: {
      title: "Measuring your arm",
      steps: [
        "Let your arm hang with a slight bend at the elbow.",
        "Measure from the shoulder point, over the elbow, to your wrist bone.",
        "This is the length a full sleeve is cut to.",
      ],
      mark: "arm",
    },
  },
  {
    key: "insideLeg",
    label: "Inside leg",
    range: [55, 100],
    guide: {
      title: "Measuring your inside leg",
      steps: [
        "Stand straight in bare feet, feet slightly apart.",
        "Measure from the top of your inner thigh down to your ankle bone.",
        "Use trousers that fit you well if it's easier.",
      ],
      mark: "leg",
    },
  },
  {
    key: "height",
    label: "Height",
    range: [120, 215],
    guide: {
      title: "Measuring your height",
      steps: [
        "Stand against a wall in bare feet.",
        "Rest something flat on your head, level with the wall.",
        "Mark the wall and measure up from the floor.",
      ],
      mark: "height",
    },
  },
  {
    key: "shoe",
    label: "Shoe size",
    guide: {
      title: "Your shoe size",
      steps: [
        "Use the size you usually buy, with the country: UK 6, EU 39, US 8.",
        "Between sizes? Give the larger one.",
        "Sandal makers ask for your foot length when they need it.",
      ],
      mark: "foot",
    },
  },
];

export const FITS_LABEL: Record<Fit, string> = { close: "Close", regular: "Regular", relaxed: "Relaxed" };

const CM_PER_IN = 2.54;

/** A stored centimetre value, shown in the unit the buyer picked. */
export function showValue(field: MeasureField, cm: string | undefined, unit: "cm" | "in") {
  if (!cm) return "";
  if (field === "shoe") return cm;
  const value = Number(cm);
  if (!Number.isFinite(value)) return cm;
  return unit === "cm" ? `${round(value)} cm` : `${round(value / CM_PER_IN)} in`;
}

/** What the buyer typed, back to centimetres for storage. */
export function toCm(field: MeasureField, typed: string, unit: "cm" | "in") {
  if (field === "shoe") return typed.trim();
  const value = parseFloat(typed);
  if (!Number.isFinite(value)) return "";
  return String(round(unit === "cm" ? value : value * CM_PER_IN));
}

export function inUnit(field: MeasureField, cm: string | undefined, unit: "cm" | "in") {
  if (!cm || field === "shoe") return cm ?? "";
  const value = Number(cm);
  return String(round(unit === "cm" ? value : value / CM_PER_IN));
}

function round(value: number) {
  return Math.round(value * 2) / 2;
}

/**
 * A number that looks like a slip: about double the last one, or outside what
 * a body measures. Returns the likely fix when there is one.
 */
export function sanityCheck(field: FieldInfo, typedCm: string, previousCm: string | undefined) {
  if (field.key === "shoe" || !typedCm) return null;
  const value = Number(typedCm);
  const before = previousCm ? Number(previousCm) : null;
  if (before && value > before * 1.7 && value < before * 2.8) {
    return {
      message: `That's double your last ${field.label.toLowerCase()} measurement (${round(before)} cm). Did you measure in inches?`,
      suggestion: String(round(before)),
    };
  }
  if (field.range && (value < field.range[0] || value > field.range[1])) {
    return {
      message: `${round(value)} cm is unusual for ${field.label.toLowerCase()}. Check the tape was level and snug.`,
      suggestion: before ? String(round(before)) : null,
    };
  }
  return null;
}

/** A profile in the shape the product page and orders use. */
export function toOrderMeasurements(profile: MeasureProfile, length = ""): Measurements {
  return {
    unit: "cm",
    bust: profile.values.bust ?? "",
    waist: profile.values.waist ?? "",
    hips: profile.values.hips ?? "",
    length,
  };
}

/** The first build kept four numbers in either unit; read them as a "Me" profile. */
export function fromOrderMeasurements(measurements: Measurements): MeasureProfile {
  const cm = (value: string) =>
    value ? String(round(measurements.unit === "in" ? Number(value) * CM_PER_IN : Number(value))) : undefined;
  return {
    id: "me",
    name: "Me",
    values: { bust: cm(measurements.bust), waist: cm(measurements.waist), hips: cm(measurements.hips) },
    fit: "regular",
  };
}

/** A rough letter size from the bust, for a shared list. Never the numbers themselves. */
export function letterSize(profile: MeasureProfile | undefined) {
  const bust = Number(profile?.values.bust);
  if (!bust) return null;
  if (bust < 82) return "XS";
  if (bust < 88) return "S";
  if (bust < 96) return "M";
  if (bust < 104) return "L";
  return "XL";
}

// --- Cards --------------------------------------------------------------------------

/** Which bank issued a card, from its first digits. A real build asks Stripe. */
export function issuerOf(digits: string) {
  const bins: [string, string][] = [
    ["465910", "Monzo"],
    ["535522", "Monzo"],
    ["492181", "Barclays"],
    ["454313", "Lloyds"],
    ["475129", "Revolut"],
    ["539923", "Starling"],
  ];
  return bins.find(([bin]) => digits.startsWith(bin))?.[1];
}

export const BRAND_NAME: Record<Exclude<CardBrand, null>, string> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "Amex",
  verve: "Verve",
};

export const BRAND_SHORT: Record<Exclude<CardBrand, null>, string> = {
  visa: "VISA",
  mastercard: "MC",
  amex: "AMEX",
  verve: "VERVE",
};

/** "08/26" is past at the end of August 2026. */
export function isExpired(expiry: string, today: Date) {
  const [month, year] = expiry.split("/").map(Number);
  if (!month || !year) return false;
  return new Date(2000 + year, month, 1) <= today;
}

// --- Notifications ---------------------------------------------------------------------

export const DEFAULT_PREFS: NotificationPrefs = {
  orders: { email: true, push: true, sms: true },
  messages: { email: true, push: true, sms: false },
  follows: { email: false, push: true },
  priceDrops: { email: true, push: true },
  editorial: { email: true, push: false },
};

// --- Gift cards -----------------------------------------------------------------------

export function giftCode() {
  const part = () => Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[01OI]/g, "7");
  return `FITS-${part()}-${part()}`;
}

/** A code anyone can try on the demo: worth £20. */
export const DEMO_GIFT_CODE = "FITS-GIFT-2026";

// --- Sharing a list --------------------------------------------------------------------

/** Everything the shared page needs, carried in its link, since lists live on one device. */
export type SharedListData = {
  name: string;
  owner: string;
  town: string;
  products: string[];
  bought: string[];
  giftable: boolean;
  size: string | null;
  note?: string;
};

export function listSlug(owner: string, list: SavedList) {
  const word = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${word(owner).slice(0, 4)}-${word(list.name).split("-")[0]}`;
}

export function encodeShare(data: SharedListData) {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeShare(value: string): SharedListData | null {
  try {
    const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes)) as SharedListData;
    return Array.isArray(data.products) ? data : null;
  } catch {
    return null;
  }
}
