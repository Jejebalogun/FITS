"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Toast } from "@/components/orders/ui";
import { OpsLogo } from "@/components/ops/OpsLogin";
import OpsNotifications from "@/components/ops/OpsNotifications";
import OpsSearch from "@/components/ops/OpsSearch";
import { endSession, idleLimit, useOps } from "@/components/ops/useOps";
import { useDelivery } from "@/components/ops/delivery/useDelivery";
import { useDisputes } from "@/components/ops/disputes/useDisputes";
import { useModerate } from "@/components/ops/moderate/useModerate";
import { useVerify } from "@/components/ops/verify/useVerify";
import { useDismiss } from "@/lib/use-dismiss";
import { opsNotices, queuesFor, shortName, TEAM_ACTIVITY, type DashboardDemo } from "@/data/ops";

const NAV: { group: string; items: { href: string; label: string; queue?: number }[] }[] = [
  { group: "Overview", items: [{ href: "/admin/dashboard", label: "Dashboard" }] },
  {
    group: "Queues",
    items: [
      { href: "/admin/verification", label: "Verification", queue: 0 },
      { href: "/admin/moderation", label: "Moderation", queue: 1 },
      { href: "/admin/disputes", label: "Disputes", queue: 2 },
      { href: "/admin/delivery", label: "Delivery windows", queue: 3 },
    ],
  },
  {
    group: "Monitor",
    items: [
      { href: "/admin/analytics", label: "Analytics" },
      { href: "/admin/audit", label: "Audit log" },
    ],
  },
  {
    group: "Configure",
    items: [
      { href: "/admin/promotions", label: "Promotions" },
      { href: "/admin/logistics", label: "Logistics" },
      { href: "/admin/fees", label: "Fees and commission" },
      { href: "/admin/team", label: "Team and access" },
    ],
  },
];

const FLASH_KEY = "fits.ops.flash";
let handed: { message: string; at: number } | null = null;
const toastListeners = new Set<(message: string) => void>();

/** Shows a message on whichever ops page comes next. */
export function opsFlash(message: string) {
  try {
    window.sessionStorage.setItem(FLASH_KEY, message);
  } catch {
    // The message is lost; the change itself is saved.
  }
}

/** Shows a message on this page. */
export function opsToast(message: string) {
  toastListeners.forEach((listener) => listener(message));
}

/** Ops pages: the header, the sidebar and the page, for signed-in team members only. */
export default function OpsShell({ children, demo = "normal", verification, moderation, disputes, delivery }: { children: ReactNode; demo?: DashboardDemo; verification?: number; moderation?: number; disputes?: number; delivery?: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const ops = useOps();
  const [searching, setSearching] = useState(false);
  const [bell, setBell] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);
  // Set while signing out, so the guard doesn't add a "come back here" link.
  const leaving = useRef(false);
  useDismiss(menuRef, menu, () => setMenu(false));
  useDismiss(bellRef, bell, () => setBell(false));
  const verify = useVerify();
  const moderate = useModerate();
  const cases = useDisputes();
  const late = useDelivery();
  const [toast, setToast] = useState<string | null>(null);
  const live: Partial<Record<string, number>> = { verification: verification ?? verify.total, moderation: moderation ?? moderate.counts.all, disputes: disputes ?? cases.counts.open, delivery: delivery ?? late.counts.open };
  const queues = queuesFor(demo).map((queue) => (demo === "normal" && live[queue.id] !== undefined ? { ...queue, count: live[queue.id]! } : queue));
  const { account, session, touch } = ops;

  // A message handed over by the page we just left, kept a moment in memory
  // too so a shell that remounts once the page has loaded still shows it.
  useEffect(() => {
    try {
      const message = window.sessionStorage.getItem(FLASH_KEY);
      if (message) {
        window.sessionStorage.removeItem(FLASH_KEY);
        handed = { message, at: Date.now() };
      }
    } catch {
      // No message to show.
    }
    if (handed && Date.now() - handed.at < 1500) setToast(handed.message);
    toastListeners.add(setToast);
    return () => {
      toastListeners.delete(setToast);
    };
  }, []);

  // Signed out, or idle too long: back to sign-in, then straight back here.
  useEffect(() => {
    if (!ops.ready || leaving.current) return;
    if (!session) router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
    else if (ops.expired) router.replace(`/admin/login?expired=${ops.kicked ? "out" : "1"}&next=${encodeURIComponent(pathname)}`);
  }, [ops.ready, session, ops.expired, ops.kicked, router, pathname]);

  // Activity keeps the session alive; the idle check runs every minute.
  useEffect(() => {
    if (!session) return;
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((name) => window.addEventListener(name, touch, { passive: true }));
    const timer = window.setInterval(() => {
      if (Date.now() - session.last > idleLimit(session)) router.replace(`/admin/login?expired=1&next=${encodeURIComponent(pathname)}`);
    }, 60_000);
    return () => {
      events.forEach((name) => window.removeEventListener(name, touch));
      window.clearInterval(timer);
    };
  }, [session, touch, router, pathname]);

  // "/" opens search from anywhere that isn't a text box.
  useEffect(() => {
    function key(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (event.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(target.tagName) && !target.isContentEditable) {
        event.preventDefault();
        setSearching(true);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  if (!ops.ready || !account || !session || ops.expired) return <div className="min-h-screen bg-[#F2EDE7]" />;
  if (ops.blocked)
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F2EDE7] px-4">
        <section role="alert" className="w-full max-w-[32rem] rounded-2xl border border-forest/10 bg-white p-8 text-center">
          <span aria-hidden className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-clay-wash font-display text-2xl text-clay-deep">
            !
          </span>
          <h1 className="mt-4 font-display text-2xl text-forest-deep">{ops.blocked === "removed" ? "Your ops access has been removed" : "Your access is paused"}</h1>
          <p className="mt-2 text-forest/70">
            {ops.blocked === "removed" ? "An ops lead removed it. Your past work stays in the log under your name." : "A lead paused it after unusual activity. You can't open anything until a lead turns it back on."}
          </p>
          <button
            type="button"
            onClick={() => {
              leaving.current = true;
              endSession();
              router.replace("/admin/login");
            }}
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-forest-deep px-4 py-2.5 font-semibold text-cream"
          >
            Sign out
          </button>
        </section>
      </div>
    );

  const unread = opsNotices(session.email).filter((notice) => notice.forMe && !ops.read.includes(notice.id)).length;
  const since = new Date(session.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const mine = TEAM_ACTIVITY.filter((item) => item.who === account.email).length + 21;

  return (
    <div className="min-h-screen bg-[#F2EDE7]">
      <header className="sticky top-0 z-30 flex h-[3.75rem] items-center gap-4 bg-[#13251F] px-4 text-cream sm:px-6">
        <Link href="/admin/dashboard" aria-label="FITS ops dashboard" className="shrink-0">
          <OpsLogo />
        </Link>
        <span aria-hidden className="hidden h-7 w-px bg-cream/15 md:block" />
        <button
          type="button"
          onClick={() => setSearching(true)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-cream/15 bg-cream/[0.06] px-3 py-2 text-left text-sm text-cream/60 hover:border-cream/30 md:max-w-sm lg:max-w-md"
        >
          <span aria-hidden className="h-3 w-3 shrink-0 rounded-full border-2 border-cream/50" />
          <span className="truncate">Search orders, creators, buyers, cases</span>
          <kbd className="ml-auto hidden rounded border border-cream/25 px-1.5 font-mono text-xs sm:block">/</kbd>
        </button>
        <span className="ml-auto hidden items-center gap-2 text-sm text-cream/80 lg:flex">
          <span aria-hidden className="h-2 w-2 rounded-full bg-moss" />
          On shift · since {since}
        </span>
        <div ref={bellRef} className="relative">
          <button type="button" onClick={() => setBell((open) => !open)} aria-expanded={bell} aria-label={`Notifications${unread ? `, ${unread} for you` : ""}`} className="relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-cream/10">
            <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" />
              <path d="M10 20a2 2 0 0 0 4 0" />
            </svg>
            {unread > 0 && <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-clay px-1 text-[10px] font-bold">{unread}</span>}
          </button>
          {bell && <OpsNotifications onClose={() => setBell(false)} />}
        </div>
        <div ref={menuRef} className="relative">
          <button type="button" onClick={() => setMenu((open) => !open)} aria-expanded={menu} aria-haspopup="menu" className={`flex items-center gap-3 rounded-xl px-2 py-1.5 text-left ${menu ? "bg-cream/10" : "hover:bg-cream/10"}`}>
            <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-semibold text-forest-deep ${account.avatarTone}`}>
              {account.name.charAt(0)}
            </span>
            <span className="hidden sm:block">
              <span className="block text-sm font-semibold">{shortName(account)}</span>
              <span className="block text-xs text-cream/60">{account.roles.join(" · ")}</span>
            </span>
            <span aria-hidden className="hidden text-xs text-cream/60 sm:block">
              ▾
            </span>
          </button>
          {menu && (
            <div role="menu" className="absolute right-0 top-14 z-40 w-80 rounded-2xl border border-forest/10 bg-white p-2 text-forest-deep shadow-xl">
              <div className="px-3 pb-3 pt-2">
                <p className="text-lg font-semibold">{account.name}</p>
                <p className="text-sm text-forest/65">{account.email}</p>
                <p className="mt-2 flex flex-wrap gap-1.5">
                  {account.roles.map((role) => (
                    <span key={role} className="rounded-md bg-sage px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em]">
                      {role}
                    </span>
                  ))}
                </p>
              </div>
              <div className="border-t border-forest/10 py-1">
                {[
                  { label: "My activity today", hint: `${mine} actions`, href: `/admin/audit?person=${encodeURIComponent(account.email)}` },
                  { label: "On shift", hint: `until ${account.shiftUntil}`, href: "/admin/team" },
                  { label: "Change password", href: "/admin/account/password" },
                  { label: "2-step sign-in", hint: "Authenticator app", href: "/admin/account/two-step" },
                ].map((row) => (
                  <Link key={row.label} role="menuitem" href={row.href} onClick={() => setMenu(false)} className="flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-forest/[0.04]">
                    <span>{row.label}</span>
                    {row.hint && <span className="text-sm text-forest/60">{row.hint}</span>}
                  </Link>
                ))}
              </div>
              <div className="border-t border-forest/10 pt-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    leaving.current = true;
                    endSession();
                    router.replace("/admin/login");
                  }}
                  className="w-full rounded-lg px-3 py-2.5 text-left font-semibold text-clay hover:bg-clay-wash/50"
                >
                  End shift and sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <div className="lg:flex">
        <aside className="border-b border-forest/10 bg-white lg:sticky lg:top-[3.75rem] lg:flex lg:h-[calc(100vh-3.75rem)] lg:w-[13.75rem] lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
          <nav aria-label="Ops" className="relative flex gap-1 overflow-x-auto px-3 py-2 lg:flex-1 lg:flex-col lg:gap-0 lg:overflow-y-auto lg:py-5">
            {NAV.map((group) => (
              <div key={group.group} className="flex shrink-0 gap-1 lg:mb-4 lg:block">
                <p className="hidden px-2.5 pb-2 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/50 lg:block">{group.group}</p>
                {group.items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const queue = item.queue !== undefined ? queues[item.queue] : undefined;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-xl px-2.5 py-2 text-[15px] ${active ? "bg-forest/[0.07] font-semibold text-forest-deep" : "text-forest/85 hover:bg-forest/[0.04]"}`}
                    >
                      {item.label}
                      {queue && (
                        <span className={`rounded-md px-1.5 py-0.5 font-mono text-xs font-bold ${queue.hot ? "bg-clay-wash text-clay-deep" : "bg-forest/[0.06] text-forest-deep"}`}>
                          {queue.count}
                          <span className="sr-only"> waiting</span>
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
          <p className="hidden border-t border-forest/10 px-5 py-4 text-xs text-forest/55 lg:block">{pathname.startsWith("/admin/disputes") ? "Every ruling is logged against your name." : "Every action is logged against your name."}</p>
        </aside>
        <main className="min-w-0 flex-1 px-5 py-7 sm:px-7">{children}</main>
      </div>
      {searching && <OpsSearch onClose={() => setSearching(false)} />}
      <Toast message={toast} onDone={() => setToast(null)} />
    </div>
  );
}
