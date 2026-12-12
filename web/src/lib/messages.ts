import type { ParcelUpdate } from "@/components/marketplace/ShopperProvider";
import { dateOf, type TrackedOrder } from "@/lib/orders";

export type ThreadMessage = {
  from: "buyer" | "creator";
  at: Date;
  text: string;
  /** Progress photos, as tone classes until there are real images. */
  tones?: string[];
  /** A photo the buyer attached; only its arrival is kept. */
  photo?: boolean;
};

/**
 * One conversation per parcel: what was said, the creator's progress photos,
 * and anything the buyer has sent from this device, oldest first.
 */
export function threadOf(order: TrackedOrder, slug: string, update: ParcelUpdate): ThreadMessage[] {
  const said = order.conversation[slug] ?? [];
  const base = order.stages[slug];
  const updates =
    base && "updates" in base
      ? base.updates.map((item) => ({
          from: "creator" as const,
          at: dateOf(order, item.at),
          text: item.text,
          tones: item.tones,
        }))
      : [];
  const sent = (update.messages ?? []).map((message) => ({
    from: "buyer" as const,
    at: new Date(message.at),
    text: message.text,
    photo: message.photo,
  }));
  return [...said, ...updates, ...sent].sort((a, b) => a.at.getTime() - b.at.getTime());
}

const PHONE = /(\+?\d[\d\s().-]{6,}\d)/g;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/g;

/**
 * Keeps payment on FITS: phone numbers, account numbers and email addresses
 * are hidden before a message is sent, for both sides.
 */
export function maskContact(text: string) {
  return text
    .replace(EMAIL, "[email hidden]")
    .replace(PHONE, (match) => (match.replace(/\D/g, "").length >= 7 ? "[number hidden]" : match));
}

/** Messages the buyer can send in one tap. */
export const QUICK_REPLIES = ["Love it, thank you", "When will it ship?", "Can I change something?"];
