"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { NoticeIcon } from "@/components/studio/NoticeIcon";
import StudioShell from "@/components/studio/StudioShell";
import { useStudio } from "@/components/studio/useStudio";
import type { Notice, NoticeKind } from "@/data/studio-dashboard";

const FILTERS: { id: "all" | NoticeKind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "orders", label: "Orders" },
  { id: "money", label: "Money" },
  { id: "reviews", label: "Reviews" },
  { id: "shop", label: "Shop" },
];
const GROUPS = ["Today", "Yesterday", "Earlier"] as const;

/** /studio/notifications: everything that has happened, grouped by day. */
export default function NotificationsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { ready, user, notices, markRead } = useStudio();
  const asked = params.get("show") as NoticeKind | null;
  const filter = FILTERS.some((option) => option.id === asked) ? (asked as NoticeKind) : "all";

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login?next=/studio/notifications");
  }, [ready, user, router]);

  const unread = notices.filter((notice) => notice.unread);
  const unreadIn = (kind: "all" | NoticeKind) =>
    unread.filter((notice) => kind === "all" || notice.kind === kind).length;
  const shown = notices.filter((notice) => filter === "all" || notice.kind === filter);
  const shownUnread = shown.filter((notice) => notice.unread).length;
  const label = FILTERS.find((option) => option.id === filter)?.label ?? "All";

  const summary =
    shownUnread === 0
      ? "Nothing new"
      : filter === "all"
        ? `${shownUnread} unread`
        : `${shownUnread} unread in ${label}`;

  // All caught up: the reassurance first, then what came in recently.
  const caughtUp = filter === "all" && unread.length === 0 && notices.length > 0;

  return (
    <StudioShell>
      <div className="mx-auto max-w-[78rem]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Notifications</h1>
            <p className="mt-1 text-forest/70" aria-live="polite">
              {ready ? summary : " "}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => markRead(shown.map((notice) => notice.id))}
              disabled={shownUnread === 0}
              className="text-sm font-medium text-forest/75 hover:text-forest disabled:text-forest/35"
            >
              Mark all as read
            </button>
            <Link
              href="/studio/settings/notifications"
              className="rounded-full border border-forest/20 bg-white px-5 py-2.5 font-semibold text-forest-deep hover:border-forest/50"
            >
              Notification settings
            </Link>
          </div>
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Show">
          {FILTERS.map((option) => {
            const active = option.id === filter;
            const count = unreadIn(option.id);
            return (
              <Link
                key={option.id}
                role="tab"
                aria-selected={active}
                href={option.id === "all" ? "/studio/notifications" : `/studio/notifications?show=${option.id}`}
                scroll={false}
                className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 font-medium transition-colors ${
                  active ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest hover:border-forest/50"
                }`}
              >
                {option.label}
                {count > 0 && <span className={`text-xs ${active ? "text-cream/80" : "text-forest/55"}`}>{count}</span>}
              </Link>
            );
          })}
        </div>

        {!ready ? null : caughtUp ? (
          <>
            <div className="mt-5 flex flex-col items-start gap-5 rounded-2xl border border-forest/10 bg-white p-6 sm:flex-row sm:items-center sm:p-8">
              <span aria-hidden className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-sage text-4xl text-forest-deep">
                ✓
              </span>
              <div>
                <h2 className="font-display text-2xl text-forest-deep">You&rsquo;re all caught up</h2>
                <p className="mt-1 text-forest/70">
                  We&rsquo;ll text you the moment a new order comes in — it&rsquo;s the one thing that can&rsquo;t wait.
                </p>
              </div>
            </div>
            <NoticeList
              groups={[{ label: "Earlier", items: notices.filter((notice) => notice.group !== "Earlier") }]}
              onOpen={(notice) => router.push(notice.href)}
            />
          </>
        ) : shown.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-forest/10 bg-white p-8 text-center text-forest/65">
            Nothing in {label} yet.
          </p>
        ) : (
          <NoticeList
            groups={GROUPS.map((group) => ({
              label: filter !== "all" && group === "Earlier" ? "Last week" : group,
              items: shown.filter((notice) => notice.group === group),
            }))}
            onOpen={(notice) => {
              markRead([notice.id]);
              router.push(notice.href);
            }}
          />
        )}
      </div>
    </StudioShell>
  );
}

function NoticeList({
  groups,
  onOpen,
}: {
  groups: { label: string; items: (Notice & { unread: boolean })[] }[];
  onOpen: (notice: Notice) => void;
}) {
  return (
    <div className="mt-5 overflow-hidden rounded-2xl border border-forest/10 bg-white">
      {groups
        .filter((group) => group.items.length > 0)
        .map((group) => (
          <section key={group.label} aria-label={group.label}>
            <h2 className="border-y border-forest/10 bg-forest/[0.03] px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-forest/55 first:border-t-0">
              {group.label}
            </h2>
            <ul className="divide-y divide-forest/10">
              {group.items.map((notice) => (
                <li key={notice.id} className={`flex items-center gap-4 px-5 py-4 ${notice.unread ? "bg-clay-wash/25" : ""}`}>
                  <NoticeIcon icon={notice.icon} />
                  <button type="button" onClick={() => onOpen(notice)} className="min-w-0 flex-1 text-left">
                    <span className="block font-semibold text-forest-deep hover:underline">{notice.title}</span>
                    <span className="block text-sm text-forest/65">{notice.body}</span>
                  </button>
                  {notice.unread && notice.action && (
                    <button
                      type="button"
                      onClick={() => onOpen(notice)}
                      className="hidden shrink-0 rounded-full border border-forest/20 bg-white px-5 py-2.5 font-semibold text-forest-deep hover:border-forest/50 sm:block"
                    >
                      {notice.action}
                    </button>
                  )}
                  <span className="w-14 shrink-0 text-right text-sm text-forest/55 sm:w-20">{notice.when}</span>
                  <span className="w-2.5 shrink-0">
                    {notice.unread && (
                      <>
                        <span aria-hidden className="block h-2.5 w-2.5 rounded-full bg-clay" />
                        <span className="sr-only">Unread</span>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}
