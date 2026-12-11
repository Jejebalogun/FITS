"use client";

import Link from "next/link";
import { useState } from "react";

import { useOps } from "@/components/ops/useOps";
import { opsNotices, type OpsNotice } from "@/data/ops";

type Filter = "all" | "me" | "alerts" | "mentions";

const ICON: Record<OpsNotice["kind"], { mark: string; tone: string }> = {
  urgent: { mark: "!", tone: "bg-clay-wash text-clay-deep" },
  approval: { mark: "✓", tone: "bg-moss text-forest-deep" },
  mention: { mark: "@", tone: "bg-clay-wash text-clay-deep" },
  alert: { mark: "⚑", tone: "bg-forest/[0.06] text-forest-deep" },
  report: { mark: "↗", tone: "bg-forest/[0.06] text-forest-deep" },
};

export function noticesFor(filter: Filter, email?: string) {
  return opsNotices(email).filter((notice) =>
    filter === "me" ? notice.forMe : filter === "alerts" ? notice.kind === "alert" || notice.kind === "urgent" : filter === "mentions" ? notice.kind === "mention" : true,
  );
}

export function NoticeList({ filter, compact = false, onPick }: { filter: Filter; compact?: boolean; onPick?: () => void }) {
  const ops = useOps();
  // "For me" shows what's still unread; the rest show everything.
  const list = noticesFor(filter, ops.session?.email).filter((notice) => filter !== "me" || !ops.read.includes(notice.id));
  if (!list.length)
    return (
      <div className="px-6 py-10 text-center">
        <span aria-hidden className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-sage text-3xl text-forest-deep">
          ✓
        </span>
        <p className="mt-4 text-lg font-semibold text-forest-deep">You&rsquo;re all caught up</p>
        <p className="mt-1 text-sm text-forest/70">Nothing needs you right now. Rulings, approvals and alerts will show here.</p>
        <Link href="/admin/notifications?show=all" onClick={onPick} className="mt-4 inline-block text-sm font-semibold text-clay hover:text-clay-deep">
          See earlier notifications
        </Link>
      </div>
    );
  return (
    <ul className={compact ? "" : "divide-y divide-forest/10"}>
      {list.map((notice) => {
        const unread = notice.forMe && !ops.read.includes(notice.id);
        const icon = ICON[notice.kind];
        return (
          <li key={notice.id} className={`flex gap-3 border-t border-forest/10 px-4 py-3.5 first:border-t-0 ${unread ? "bg-clay-wash/40" : ""}`}>
            <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold ${icon.tone}`}>
              {icon.mark}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-forest-deep">{notice.title}</p>
              <p className="text-sm text-forest/65">{notice.sub}</p>
              {notice.action && (
                <Link
                  href={notice.action.href}
                  onClick={() => {
                    ops.markRead([notice.id]);
                    onPick?.();
                  }}
                  className={`mt-2 inline-block rounded-lg px-3.5 py-2 text-sm font-semibold text-cream ${notice.action.tone === "clay" ? "bg-clay hover:bg-clay-deep" : "bg-forest-deep hover:bg-forest"}`}
                >
                  {notice.action.label}
                </Link>
              )}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span className="text-xs text-forest/55">{notice.ago}</span>
              {unread && (
                <span className="h-2 w-2 rounded-full bg-clay">
                  <span className="sr-only">Unread</span>
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function NoticeFilters({ filter, setFilter }: { filter: Filter; setFilter: (filter: Filter) => void }) {
  const ops = useOps();
  const forMe = opsNotices(ops.session?.email).filter((notice) => notice.forMe && !ops.read.includes(notice.id)).length;
  return (
    <div role="tablist" aria-label="Show" className="flex flex-wrap gap-2">
      {(
        [
          ["all", "All"],
          ["me", `For me ${forMe}`],
          ["alerts", "Alerts"],
          ["mentions", "Mentions"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={filter === id}
          onClick={() => setFilter(id)}
          className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${filter === id ? "bg-forest-deep text-cream" : "border border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** The bell's dropdown. */
export default function OpsNotifications({ onClose }: { onClose: () => void }) {
  const ops = useOps();
  const [filter, setFilter] = useState<Filter>("me");
  return (
    <div className="fixed inset-x-3 top-16 z-40 overflow-hidden rounded-2xl border border-forest/10 bg-white text-forest-deep shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[27.5rem]">
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <h2 className="text-lg font-semibold">Notifications</h2>
        <span className="flex gap-4 text-sm">
          <button type="button" onClick={() => ops.markRead(opsNotices(ops.session?.email).map((notice) => notice.id))} className="font-semibold text-clay hover:text-clay-deep">
            Mark all read
          </button>
          <Link href="/admin/notifications/settings" onClick={onClose} className="text-forest/75 hover:text-forest-deep">
            Settings
          </Link>
        </span>
      </div>
      <div className="border-b border-forest/10 px-4 pb-3">
        <NoticeFilters filter={filter} setFilter={setFilter} />
      </div>
      <div className="max-h-[60vh] overflow-y-auto">
        <NoticeList filter={filter} onPick={onClose} />
      </div>
      <Link href="/admin/notifications" onClick={onClose} className="block border-t border-forest/10 py-3 text-center text-sm font-semibold text-clay hover:text-clay-deep">
        See all notifications
      </Link>
    </div>
  );
}
