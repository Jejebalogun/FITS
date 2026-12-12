"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";

import { btn, monoLabel, opsCard } from "@/components/ops/ui";
import type { Courier } from "@/data/logistics";

export const input = "mt-1.5 w-full rounded-xl border bg-white px-4 py-3 font-semibold text-forest-deep disabled:bg-forest/[0.03] disabled:text-forest/60";
export const tint = "rounded-lg bg-[#F6EFE5]";
export const th = "px-4 py-3 text-left font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55";
export const td = "px-4 py-3";

export function Crumbs({ trail }: { trail: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
      {trail.map((item) => (
        <span key={item.label}>
          {item.href ? (
            <Link href={item.href} className="hover:text-forest-deep hover:underline">
              {item.label}
            </Link>
          ) : (
            item.label
          )}{" "}
          /{" "}
        </span>
      ))}
    </nav>
  );
}

/** Breadcrumb, title, the line under it and the buttons on the right. */
export function Head({ trail, title, line, children, logo }: { trail: { label: string; href?: string }[]; title: ReactNode; line?: ReactNode; children?: ReactNode; logo?: Courier }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        {logo && <Logo courier={logo} size="lg" />}
        <div className="min-w-0">
          <Crumbs trail={trail} />
          <h1 className="font-display text-3xl text-forest-deep">{title}</h1>
          {line && <p className="text-forest/70">{line}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Logo({ courier, size = "md" }: { courier: Courier; size?: "md" | "lg" }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-xl font-display ${courier.tone} ${size === "lg" ? "h-[3.25rem] w-[3.25rem] text-base" : "h-11 w-11 text-sm"}`}>
      {courier.short}
    </span>
  );
}

export function Tile({ label, value, muted = false }: { label: string; value: ReactNode; muted?: boolean }) {
  return (
    <div className={`${tint} min-w-0 px-3 py-2.5`}>
      <p className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-forest/55">{label}</p>
      <p className={`font-display text-lg ${muted ? "text-forest/40" : "text-forest-deep"}`}>{value}</p>
    </div>
  );
}

/** Label and value on a tinted strip, like the "This month" card. */
export function Line({ label, value, flag = false }: { label: ReactNode; value: ReactNode; flag?: boolean }) {
  return (
    <div className={`${tint} flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 px-3 py-2.5`}>
      <dt className="text-forest/80">{label}</dt>
      <dd className={`${typeof value === "string" && value.length < 24 ? "whitespace-nowrap" : ""} text-right font-semibold ${flag ? "text-clay-deep" : "text-forest-deep"}`}>{value}</dd>
    </div>
  );
}

export function Side({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className={`${opsCard} p-4`}>
      {title && <h2 className={monoLabel}>{title}</h2>}
      <div className={title ? "mt-3" : ""}>{children}</div>
    </section>
  );
}

export function Table({ label, head, children }: { label: string; head: ReactNode[]; children: ReactNode }) {
  return (
    <div className={`${opsCard} relative min-w-0 overflow-x-auto`}>
      <table className="w-full min-w-[40rem] text-[15px]">
        <caption className="sr-only">{label}</caption>
        <thead className="bg-[#EFE9E1]">
          <tr>
            {head.map((cell, index) => (
              <th key={index} scope="col" className={th}>
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-forest-deep">{children}</tbody>
      </table>
    </div>
  );
}

export function Field({ label, children, className = "" }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className={monoLabel}>{label}</span>
      {children}
    </label>
  );
}

export function Missing({ what, back = "/admin/logistics", backLabel = "Back to logistics" }: { what: string; back?: string; backLabel?: string }) {
  return (
    <section className={`${opsCard} p-8`}>
      <h1 className="font-display text-2xl text-forest-deep">No such {what}</h1>
      <p className="mt-1 text-forest/70">It may have been removed, or the link is wrong.</p>
      <Link href={back} className={`${btn.ghost} mt-4`}>
        {backLabel}
      </Link>
    </section>
  );
}

/** Shown in place of the save buttons for people who can only look. */
export function ReadOnly({ who = "the logistics team or an ops lead" }: { who?: string }) {
  return <p className="rounded-xl border border-forest/10 bg-white px-4 py-3 text-sm text-forest/70">Only {who} can change this. You can look around.</p>;
}

export function Modal({ title, id, onClose, children, wide = false }: { title: ReactNode; id: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>("input, textarea, select, button")?.focus();
    const key = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#F2EDE7]/80 px-4 py-6" role="dialog" aria-modal="true" aria-labelledby={id}>
      <div ref={box} className={`${opsCard} w-full ${wide ? "max-w-[38rem]" : "max-w-[30rem]"} p-6 shadow-xl`}>
        <h2 id={id} className="font-display text-2xl text-forest-deep">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

