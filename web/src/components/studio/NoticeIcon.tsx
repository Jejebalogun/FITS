import type { Notice } from "@/data/studio-dashboard";

export const NOTICE_ICONS: Record<Notice["icon"], { mark: string; tone: string }> = {
  new: { mark: "+", tone: "bg-clay text-cream" },
  problem: { mark: "!", tone: "bg-clay-deep text-cream" },
  payout: { mark: "₦", tone: "bg-forest text-cream" },
  pending: { mark: "↓", tone: "bg-clay-soft text-cream" },
  message: { mark: "✉", tone: "bg-clay-soft text-cream" },
  review: { mark: "★", tone: "bg-[#C9962E] text-cream" },
  post: { mark: "✓", tone: "bg-moss text-cream" },
  stock: { mark: "↺", tone: "bg-forest/60 text-cream" },
};

export function NoticeIcon({ icon }: { icon: Notice["icon"] }) {
  const { mark, tone } = NOTICE_ICONS[icon];
  return (
    <span aria-hidden className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold ${tone}`}>
      {mark}
    </span>
  );
}
