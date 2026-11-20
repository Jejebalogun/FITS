"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { commissionOf, totalOf } from "@/data/studio-orders";
import { naira, type StudioOrder } from "@/components/studio/orders/useStudioOrders";

export const btn = {
  primary: "inline-flex items-center justify-center rounded-full bg-clay px-5 py-3 font-semibold text-cream transition-colors hover:bg-clay-deep disabled:opacity-55",
  dark: "inline-flex items-center justify-center rounded-full bg-forest px-5 py-3 font-semibold text-cream transition-colors hover:bg-forest-deep disabled:opacity-55",
  ghost:
    "inline-flex items-center justify-center rounded-full border border-forest/20 bg-white px-5 py-3 font-semibold text-forest-deep transition-colors hover:border-forest/50 disabled:opacity-55",
  link: "font-semibold text-clay hover:text-clay-deep",
  quiet: "font-medium text-forest/65 hover:text-forest",
};

export const label = "font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55";

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
      {items.map((item, index) => (
        <span key={item.label}>
          {index > 0 && " / "}
          {item.href ? (
            <Link href={item.href} className="hover:text-forest">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-forest-deep">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function Thumb({ src, size = "md", faded = false }: { src: string; size?: "sm" | "md" | "lg"; faded?: boolean }) {
  const box = size === "lg" ? "h-24 w-20 sm:h-[5.5rem] sm:w-[4.75rem]" : size === "md" ? "h-16 w-16" : "h-12 w-12";
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-xl ${box} ${faded ? "opacity-60 grayscale-[40%]" : ""}`}>
      <Image src={src} alt="" fill sizes="96px" className="object-cover" />
    </span>
  );
}

export function Eyebrow({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "clay" | "muted" }) {
  return (
    <p
      className={`font-mono text-[11px] font-bold uppercase tracking-[0.15em] ${
        tone === "clay" ? "text-clay" : tone === "muted" ? "text-forest/50" : "text-forest-deep"
      }`}
    >
      {children}
    </p>
  );
}

/** Photo, status, title and the order line at the top of every order page. */
export function OrderHead({ order, eyebrow, tone = "plain", title, line }: { order: StudioOrder; eyebrow: ReactNode; tone?: "plain" | "clay" | "muted"; title?: string; line?: string }) {
  return (
    <div className="mt-4 flex items-center gap-5">
      <Thumb src={order.pieces[0].image} size="lg" faded={order.now === "cancelled"} />
      <div className="min-w-0">
        <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
        <h1 className="mt-1 font-display text-2xl text-forest-deep sm:text-3xl">{title ?? order.pieces[0].name}</h1>
        <p className="mt-1 text-sm text-forest/70">
          {line ?? `Order ${order.id} · placed ${order.placed} · made to order, due ${order.dueShort}`}
        </p>
      </div>
    </div>
  );
}

const STEPS = ["Accepted", "Making", "Ready", "Shipped", "Delivered", "Paid"];

/** Six-part progress bar. `late` paints the current part clay. */
export function Steps({ reached, late = false }: { reached: number; late?: boolean }) {
  return (
    <section aria-label="Progress" className="rounded-2xl border border-forest/10 bg-white px-5 py-4">
      <ol className="grid grid-cols-6 gap-1.5">
        {STEPS.map((step, index) => {
          const done = index < reached;
          const current = index === reached && late;
          return (
            <li key={step} aria-current={index === reached - 1 ? "step" : undefined}>
              <span className={`block h-1.5 rounded-full ${current ? "bg-clay" : done ? "bg-forest" : "bg-forest/10"}`} />
              <span className={`mt-2 block truncate text-[11px] sm:text-xs ${current ? "text-clay" : done ? "font-medium text-forest-deep" : "text-forest/50"}`}>
                {step}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function BuyerCard({ order }: { order: StudioOrder }) {
  return (
    <section className="rounded-2xl border border-forest/10 bg-white p-5">
      <p className={label}>Buyer</p>
      <div className="mt-3 flex items-start gap-3">
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage font-semibold text-forest-deep">
          {order.buyer.first.charAt(0)}
        </span>
        <div>
          <p className="font-semibold text-forest-deep">{order.buyer.name}</p>
          <p className="text-sm text-forest/65">
            {order.buyer.city}, {order.buyer.country} · {order.buyer.history}
          </p>
        </div>
      </div>
      <p className="mt-4 text-sm text-forest/55">
        {order.buyer.first}&rsquo;s address is only shown on the courier label. Messages go through FITS.
      </p>
    </section>
  );
}

export function KeepCard({ order, paidTo }: { order: StudioOrder; paidTo?: string }) {
  const total = totalOf(order);
  return (
    <section className="rounded-2xl border border-forest/10 bg-white p-5">
      <p className={label}>What you keep</p>
      <dl className="mt-3 space-y-2 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-forest/75">{order.buyer.first} paid</dt>
          <dd className="text-forest-deep">
            {naira(total)}
            {order.paidGBP && order.pieces.length === 1 && <span className="text-forest/50"> (£{order.paidGBP})</span>}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-forest/75">Commission · jewellery 8%</dt>
          <dd className="text-forest-deep">−{naira(commissionOf(order))}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-forest/75">Courier</dt>
          <dd className="text-forest-deep">Paid by {order.buyer.first}</dd>
        </div>
      </dl>
      <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-forest/10 pt-4">
        <span className="font-semibold text-forest-deep">To you</span>
        <span className="font-display text-2xl text-forest-deep">{naira(order.toYou)}</span>
      </div>
      <p className="mt-1 text-xs text-forest/55">
        {paidTo ? <>✓ {paidTo}</> : <>Held by FITS — paid within 24h of {order.buyer.first} confirming delivery</>}
      </p>
    </section>
  );
}

/** Main column and the buyer and money cards beside it. */
export function OrderLayout({ order, aside, paidTo, children }: { order: StudioOrder; aside?: ReactNode; paidTo?: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[78rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_20rem]">
      <div className="min-w-0">{children}</div>
      <div className="grid content-start gap-5">
        <BuyerCard order={order} />
        <KeepCard order={order} paidTo={paidTo} />
        {aside}
      </div>
    </div>
  );
}

export function Notice({ tone = "clay", children }: { tone?: "clay" | "green"; children: ReactNode }) {
  return (
    <div
      className={`rounded-2xl border px-5 py-3.5 text-sm leading-relaxed text-forest/80 ${
        tone === "green" ? "border-moss/40 bg-sage/60" : "border-clay/40 bg-clay-wash/50"
      }`}
    >
      {children}
    </div>
  );
}

export function Radio({
  checked,
  onChange,
  title,
  sub,
  name,
}: {
  checked: boolean;
  onChange: () => void;
  title: string;
  sub?: string;
  name: string;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-4 rounded-2xl bg-white px-5 py-4 transition-colors ${
        checked ? "border-2 border-clay" : "border border-forest/10 hover:border-forest/30"
      }`}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-forest/40 ${
          checked ? "border-clay" : "border-forest/30"
        }`}
      >
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-clay" />}
      </span>
      <span>
        <span className="block font-medium text-forest-deep">{title}</span>
        {sub && <span className="block text-sm text-forest/60">{sub}</span>}
      </span>
    </label>
  );
}

/** Stand-in barcode for the waybill until labels come from the courier. */
export function Barcode({ code }: { code: string }) {
  const digits = code.replace(/\D/g, "").split("").map(Number);
  const bars = [...digits, ...digits.slice().reverse(), ...digits].flatMap((digit, index) => [1 + (digit % 3), 1 + ((digit + index) % 2)]);
  let x = 0;
  return (
    <svg viewBox={`0 0 ${bars.reduce((sum, width) => sum + width + 1, 0)} 30`} preserveAspectRatio="none" className="h-14 w-full rounded-lg bg-white p-2" aria-label={`Barcode for ${code}`} role="img">
      {bars.map((width, index) => {
        const rect = index % 2 === 0 ? <rect key={index} x={x} y="0" width={width} height="30" fill="#132922" /> : null;
        x += width + 1;
        return rect;
      })}
    </svg>
  );
}
