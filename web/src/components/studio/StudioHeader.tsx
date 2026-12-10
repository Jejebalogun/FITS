"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { NoticeIcon } from "@/components/studio/NoticeIcon";
import { StudioMark } from "@/components/studio/StudioAuthShell";
import { useStudio } from "@/components/studio/useStudio";
import { useOnline } from "@/lib/use-online";
import type { Notice } from "@/data/studio-dashboard";

type Panel = "none" | "bell" | "me";
const FILTERS = [
  { id: "all", label: "All" },
  { id: "orders", label: "Orders" },
  { id: "money", label: "Money" },
  { id: "shop", label: "Shop" },
] as const;

/** The studio's top bar: the way back to shopping, notifications and the account menu. */
export default function StudioHeader() {
  const { user, studio, name, notices, markRead, bankLabel } = useStudio();
  const router = useRouter();
  const [open, setOpen] = useState<Panel>("none");
  const online = useOnline();
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open === "none") return;
    function away(event: MouseEvent) {
      if (!bar.current?.contains(event.target as Node)) setOpen("none");
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen("none");
    }
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const unread = notices.filter((notice) => notice.unread).length;
  const toggle = (panel: Panel) => setOpen(open === panel ? "none" : panel);

  return (
    <header className="relative z-30 bg-forest-deep text-cream">
      <div ref={bar} className="flex h-16 items-center justify-between gap-4 px-5 sm:h-20 sm:px-8">
        <StudioMark href="/studio" label="Studio" />

        {user && (
          <div className="flex items-center gap-3 sm:gap-5">
            {!online && (
              <span className="hidden items-center gap-2 rounded-full bg-cream/10 px-3 py-1.5 text-xs font-medium text-clay-soft sm:flex">
                <span aria-hidden className="h-2 w-2 rounded-full bg-clay-soft" /> Offline — saving on this device
              </span>
            )}
            <Link
              href="/shop"
              className="rounded-full border border-cream/35 px-4 py-2 text-sm font-semibold transition-colors hover:border-cream hover:bg-cream/5"
            >
              <span className="hidden sm:inline">Shop as buyer</span>
              <span className="sm:hidden">Shop</span> <span aria-hidden>&rarr;</span>
            </Link>

            <div className="relative">
              <button
                type="button"
                aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
                aria-expanded={open === "bell"}
                onClick={() => toggle("bell")}
                className="relative flex h-10 w-10 items-center justify-center rounded-full bg-cream/[0.08] transition-colors hover:bg-cream/15"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" strokeLinejoin="round" />
                  <path d="M10 20.5a2 2 0 0 0 4 0" strokeLinecap="round" />
                </svg>
                {unread > 0 && (
                  <span
                    aria-hidden
                    className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-clay px-1 text-[11px] font-bold text-cream ring-2 ring-forest-deep"
                  >
                    {unread}
                  </span>
                )}
              </button>
              {open === "bell" && (
                <Notifications
                  notices={notices}
                  onMarkAll={() => markRead(notices.map((notice) => notice.id))}
                  onOpen={(notice) => {
                    markRead([notice.id]);
                    setOpen("none");
                    router.push(notice.href);
                  }}
                />
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                aria-label="Your account"
                aria-expanded={open === "me"}
                onClick={() => toggle("me")}
                className="block h-10 w-10 overflow-hidden rounded-full ring-2 ring-cream/25 transition hover:ring-cream/60 sm:h-11 sm:w-11"
              >
                <Avatar src={studio?.avatar} name={name || user.email} />
              </button>
              {open === "me" && (
                <div className="fixed inset-x-3 top-[4.5rem] z-40 overflow-hidden rounded-2xl border border-forest/10 bg-[#F6EFE5] text-forest shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-14 sm:w-[22rem]">
                  <div className="flex items-center gap-3 border-b border-forest/10 px-5 py-4">
                    <span className="block h-11 w-11 shrink-0 overflow-hidden rounded-full">
                      <Avatar src={studio?.avatar} name={name || user.email} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-forest-deep">{name || user.email}</p>
                      <p className="truncate text-sm text-forest/60">{user.email}</p>
                    </div>
                  </div>
                  <nav className="py-2 text-[15px]">
                    {studio && <MenuRow href={studio.link.href} label="View my shop" hint="as buyers see it" />}
                    <MenuRow href="/shop" label="Shop as buyer" hint="same login" />
                    <MenuRow href="/studio/settings" label="Shop settings" />
                    <MenuRow href="/studio/settings/payouts" label="Payout details" hint={bankLabel} />
                    <MenuRow href="/studio/help" label="Help and contact FITS" />
                  </nav>
                  <div className="border-t border-forest/10 py-2">
                    <button
                      type="button"
                      onClick={() => {
                        // The logged-out page signs out, so this page's sign-in
                        // check doesn't bounce to the log-in screen first.
                        setOpen("none");
                        router.push("/studio/logged-out");
                      }}
                      className="block w-full px-5 py-2.5 text-left text-[15px] font-medium text-clay hover:bg-forest/[0.04]"
                    >
                      Log out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

function Avatar({ src, name }: { src?: string; name: string }) {
  return src ? (
    <Image src={src} alt="" width={44} height={44} priority className="h-full w-full object-cover" />
  ) : (
    <span className="flex h-full w-full items-center justify-center bg-sage font-semibold text-forest">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

function MenuRow({ href, label, hint }: { href: string; label: string; hint?: string }) {
  return (
    <Link href={href} className="flex items-baseline justify-between gap-4 px-5 py-2.5 hover:bg-forest/[0.04]">
      <span>{label}</span>
      {hint && <span className="text-sm text-forest/55">{hint}</span>}
    </Link>
  );
}

function Notifications({
  notices,
  onMarkAll,
  onOpen,
}: {
  notices: (Notice & { unread: boolean })[];
  onMarkAll: () => void;
  onOpen: (notice: Notice) => void;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  // The dropdown keeps four filters; reviews sit under Shop here.
  const shown = notices
    .filter((notice) => filter === "all" || notice.kind === filter || (filter === "shop" && notice.kind === "reviews"))
    .slice(0, 5);
  const anyUnread = notices.some((notice) => notice.unread);

  return (
    <div className="fixed inset-x-3 top-[4.5rem] z-40 overflow-hidden rounded-2xl border border-forest/10 bg-[#F6EFE5] text-forest shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[30rem]">
      <div className="flex items-center justify-between px-5 pt-5">
        <h2 className="text-xl font-semibold text-forest-deep">Notifications</h2>
        {anyUnread && (
          <button type="button" onClick={onMarkAll} className="text-sm font-medium text-forest/75 hover:text-forest">
            Mark all read
          </button>
        )}
      </div>
      <div className="mt-3 flex gap-2 px-5" role="tablist" aria-label="Show">
        {FILTERS.map((option) => (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={filter === option.id}
            onClick={() => setFilter(option.id)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              filter === option.id ? "bg-forest-deep text-cream" : "border border-forest/20 text-forest hover:border-forest/50"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <ul className="mt-3 max-h-[60vh] space-y-1 overflow-y-auto px-2 pb-2">
        {shown.length === 0 && (
          <li className="px-3 py-8 text-center text-sm text-forest/60">
            {notices.length === 0 ? "Nothing new yet. Orders and messages will show up here." : "Nothing here yet."}
          </li>
        )}
        {shown.map((notice) => {
          return (
            <li key={notice.id}>
              <button
                type="button"
                onClick={() => onOpen(notice)}
                className={`flex w-full gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-clay-wash/70 ${
                  notice.unread ? "bg-clay-wash/50" : ""
                }`}
              >
                <NoticeIcon icon={notice.icon} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-forest-deep">{notice.title}</span>
                  <span className="block truncate text-sm text-forest/65">{notice.short ?? notice.body}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-2 text-xs text-forest/55">
                  {notice.when}
                  {notice.unread && (
                    <>
                      <span aria-hidden className="h-2 w-2 rounded-full bg-clay" />
                      <span className="sr-only">Unread</span>
                    </>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex items-center justify-between border-t border-forest/10 px-5 py-3.5 text-sm">
        <Link href="/studio/notifications" className="font-semibold text-clay hover:text-clay-deep">
          See all
        </Link>
        <Link href="/studio/settings/notifications" className="font-medium text-forest/75 hover:text-forest">
          Notification settings
        </Link>
      </div>
    </div>
  );
}
