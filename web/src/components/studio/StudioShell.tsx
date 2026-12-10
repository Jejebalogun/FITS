"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Toast, copyText } from "@/components/orders/ui";
import StudioHeader from "@/components/studio/StudioHeader";
import { useInbox } from "@/components/studio/messages/useInbox";
import { useStudioOrders } from "@/components/studio/orders/useStudioOrders";
import { useReviews } from "@/components/studio/reviews/useReviews";
import { useSettings } from "@/components/studio/settings/useSettings";
import type { ShopStage } from "@/data/studio";

const NAV = [
  { href: "/studio/dashboard", label: "Dashboard" },
  { href: "/studio/orders", label: "Orders", badge: "orders" },
  { href: "/studio/messages", label: "Messages", badge: "messages" },
  { href: "/studio/products", label: "Products" },
  { href: "/studio/posts", label: "Posts" },
  { href: "/studio/earnings", label: "Earnings" },
  { href: "/studio/reviews", label: "Reviews", badge: "reviews" },
  { href: "/studio/settings", label: "Shop settings" },
] as const;

const STATUS: Record<ShopStage, { label: string; tone: string }> = {
  setup: { label: "Setting up", tone: "text-clay" },
  review: { label: "In review", tone: "text-clay" },
  new: { label: "Verified ✓", tone: "text-forest" },
  open: { label: "Verified ✓", tone: "text-forest" },
  paused: { label: "Paused", tone: "text-clay" },
};

const FLASH_KEY = "fits.studio.flash";
let handed: { message: string; at: number } | null = null;

/** Shows a message on whichever studio page comes next. */
export function flash(message: string) {
  try {
    window.sessionStorage.setItem(FLASH_KEY, message);
  } catch {
    // The message is lost; the change itself is saved.
  }
}

/** Studio pages: the top bar, the shop's sidebar and the page itself. */
export default function StudioShell({ stage, children }: { stage?: ShopStage; children: ReactNode }) {
  const pathname = usePathname();
  const { studio, dashboard, stage: savedStage, shop, shortLink, orders } = useStudioOrders();
  const { attention } = useInbox();
  const { needsReply } = useReviews();
  const { photo, holiday, closed } = useSettings();
  const [toast, setToast] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  // A message handed over by the page we just left ("Save and leave"). Kept
  // for a moment in memory too, so a shell that remounts once the page has
  // loaded still shows it.
  useEffect(() => {
    try {
      const flash = window.sessionStorage.getItem(FLASH_KEY);
      if (flash) {
        window.sessionStorage.removeItem(FLASH_KEY);
        handed = { message: flash, at: Date.now() };
      }
    } catch {
      // No message to show.
    }
    if (handed && Date.now() - handed.at < 1500) setToast(handed.message);
  }, []);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const shown = stage ?? savedStage;
  const status = closed ? { label: "Closed", tone: "text-clay" } : shown ? STATUS[shown] : null;
  const today = new Date().toISOString().slice(0, 10);
  const away = holiday && shown === "paused" && today >= holiday.from && today < holiday.until ? holiday : undefined;

  const badges = {
    // No new orders come in while paused, so nothing waits to be accepted.
    orders: orders.length
      ? orders.filter((order) => order.tab === "accept").length
      : shown === "open"
        ? dashboard?.orders.filter((order) => order.status === "accept").length ?? 0
        : 0,
    messages: attention,
    reviews: needsReply,
  };

  async function copyLink() {
    if (!shortLink) return;
    const done = await copyText(`https://${shortLink}`);
    setCopied(done);
    setSharing(true);
    setToast(done ? "Shop link copied" : `Couldn't copy it — your link is ${shortLink}`);
  }

  return (
    <div className="min-h-screen bg-[#F6EFE5]">
      <StudioHeader />
      {away && !closed && (
        <p role="status" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-clay-wash px-5 py-2.5 text-center text-sm text-forest-deep">
          <span aria-hidden className="h-2 w-2 rounded-full bg-clay" />
          Holiday mode is on until {new Date(`${away.until}T12:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "")} — new orders are paused
          <Link href="/studio/settings/holiday" className="font-semibold text-clay hover:text-clay-deep">
            End it now
          </Link>
        </p>
      )}
      <div className="lg:flex">
        <aside className="border-b border-forest/10 bg-white lg:sticky lg:top-0 lg:flex lg:h-[calc(100vh-5rem)] lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
          {studio && (
            <div className="hidden items-center gap-3 border-b border-forest/10 px-5 py-5 lg:flex">
              <span className="block h-11 w-11 shrink-0 overflow-hidden rounded-full bg-sage">
                {photo ? (
                  <Image src={photo} alt="" width={44} height={44} unoptimized={photo.startsWith("data:")} className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center font-display text-lg text-forest-deep">{shop?.name.charAt(0)}</span>
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-forest-deep">{shop?.name}</p>
                {status && (
                  <p className={`font-mono text-[11px] font-bold uppercase tracking-[0.12em] ${status.tone}`}>{status.label}</p>
                )}
              </div>
            </div>
          )}

          <nav aria-label="Studio" className="relative flex gap-1 overflow-x-auto px-3 py-2 lg:flex-1 lg:flex-col lg:overflow-visible lg:py-4">
            {NAV.map((item) => {
              const active =
                item.href === "/studio/dashboard"
                  ? pathname === item.href || pathname === "/studio"
                  : pathname.startsWith(item.href);
              const count = "badge" in item ? badges[item.badge] : 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[15px] transition-colors ${
                    active ? "bg-forest/[0.07] font-semibold text-forest-deep" : "text-forest/85 hover:bg-forest/[0.04]"
                  }`}
                >
                  {item.label}
                  {count > 0 && (
                    <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-clay px-1.5 text-xs font-semibold text-cream">
                      {count}
                      <span className="sr-only"> waiting</span>
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {studio && shortLink && (
            <div className="hidden border-t border-forest/10 px-3 py-3 lg:block">
              {copied ? (
                <p className="rounded-xl bg-sage/70 px-3 py-2.5 text-sm font-medium text-forest-deep">
                  {shortLink} · <span aria-hidden>✓</span> Copied
                </p>
              ) : (
                <p className="px-2 py-2.5 text-sm text-forest/60">
                  {shortLink}{" "}
                  <button type="button" onClick={copyLink} className="font-semibold text-clay hover:text-clay-deep">
                    Copy
                  </button>
                </p>
              )}
            </div>
          )}
        </aside>

        <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-10">{children}</main>
      </div>
      {sharing && shortLink && (
        <ShareShop link={shortLink} copied={copied} onCopy={copyLink} onClose={() => setSharing(false)} />
      )}
      <Toast message={toast} onDone={() => setToast(null)} />
    </div>
  );
}

/** Opened from the sidebar's Copy: the link is already copied, this sends it on. */
function ShareShop({
  link,
  copied,
  onCopy,
  onClose,
}: {
  link: string;
  copied: boolean;
  onCopy: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const [qr, setQr] = useState(false);
  const url = `https://${link}`;
  const text = encodeURIComponent(`My shop on FITS: ${url}`);

  useEffect(() => {
    dialog.current?.focus();
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [onClose]);

  const option = "flex h-16 items-center justify-center rounded-2xl border border-forest/15 bg-white text-sm font-semibold text-forest-deep hover:border-forest/40";

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-forest-deep/30 px-4 pt-24" onMouseDown={onClose}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-shop-title"
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
        className="w-full max-w-xl rounded-3xl border border-forest/10 bg-white p-6 shadow-xl outline-none sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="share-shop-title" className="text-xl font-semibold text-forest-deep">
            Share your shop
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-xl leading-none text-forest/50 hover:text-forest">
            ×
          </button>
        </div>
        <p className="mt-1 text-forest/70">
          {copied ? "Copied. Paste it anywhere — or send it straight from here." : "Send your link straight from here."}
        </p>
        <div className="mt-4 flex gap-3">
          <span className="flex min-w-0 flex-1 items-center truncate rounded-xl bg-sand/70 px-4 py-3 font-mono text-forest">{link}</span>
          <button
            type="button"
            onClick={onCopy}
            className={`shrink-0 rounded-xl px-5 font-semibold ${copied ? "bg-sage text-forest-deep" : "border border-forest/20 text-forest-deep"}`}
          >
            {copied ? "✓ Copied" : "Copy"}
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <a href={`https://wa.me/?text=${text}`} target="_blank" rel="noreferrer" className={option}>
            WhatsApp
          </a>
          <a href="https://www.instagram.com/accounts/edit/" target="_blank" rel="noreferrer" className={option}>
            Instagram
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noreferrer"
            className={option}
          >
            Facebook
          </a>
          <button type="button" onClick={() => setQr((open) => !open)} aria-expanded={qr} className={option}>
            QR code
          </button>
        </div>
        {qr && (
          <p className="mt-4 rounded-xl bg-forest/[0.05] px-4 py-3 text-sm text-forest/75">
            A printable QR code for your stall or packaging is on its way. Until then, the link works anywhere.
          </p>
        )}
        <p className="mt-4 text-sm text-forest/55">Instagram opens your profile settings — paste the link into your bio.</p>
      </div>
    </div>
  );
}
