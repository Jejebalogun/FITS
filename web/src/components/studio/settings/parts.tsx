"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import StudioShell from "@/components/studio/StudioShell";
import { useSettings, type SettingsData } from "@/components/studio/settings/useSettings";

export const label = "font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55";
export const field =
  "w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 text-forest-deep outline-none transition-colors placeholder:text-forest/40 focus:border-forest-deep";
export const btn = {
  primary: "inline-flex items-center justify-center rounded-full bg-clay px-5 py-3 font-semibold text-cream transition-colors hover:bg-clay-deep disabled:cursor-not-allowed disabled:bg-clay-soft/60",
  dark: "inline-flex items-center justify-center rounded-full bg-forest-deep px-5 py-3 font-semibold text-cream transition-colors hover:bg-forest disabled:opacity-55",
  ghost:
    "inline-flex items-center justify-center rounded-full border border-forest/20 bg-white px-5 py-3 font-semibold text-forest-deep transition-colors hover:border-forest/50 disabled:opacity-55",
  danger: "inline-flex items-center justify-center rounded-full border border-clay/50 bg-clay-wash px-5 py-3 font-semibold text-clay-deep transition-colors hover:border-clay disabled:opacity-55",
};

export const SECTIONS = [
  { id: "profile", label: "Shop profile" },
  { id: "payouts", label: "Payouts" },
  { id: "shipping", label: "Pickup and shipping" },
  { id: "policies", label: "Shop policies" },
  { id: "verification", label: "Verification" },
  { id: "notifications", label: "Notifications" },
  { id: "holiday", label: "Holiday mode" },
  { id: "security", label: "Account and security" },
  { id: "close", label: "Close shop" },
] as const;
export type SectionId = (typeof SECTIONS)[number]["id"];

/** Redirects to log-in when signed out, and hands the page its data. */
export function useGate() {
  const router = useRouter();
  const pathname = usePathname();
  const data = useSettings();
  useEffect(() => {
    if (data.ready && !data.user) router.replace(`/studio/login?next=${encodeURIComponent(pathname)}`);
  }, [data.ready, data.user, router, pathname]);
  return data;
}

/** A settings page: the studio, the settings list, then the page. */
export function SettingsFrame({ section, children, bar, wide = true }: { section?: SectionId; children: ReactNode; bar?: ReactNode; wide?: boolean }) {
  return (
    <StudioShell>
      <div className={`mx-auto max-w-[82rem] ${section ? "grid grid-cols-1 gap-6 lg:grid-cols-[13rem_1fr]" : ""} ${bar ? "pb-24" : ""}`}>
        {section ? (
          <nav aria-label="Shop settings" className="relative min-w-0">
            <p className={`${label} hidden lg:block`}>Shop settings</p>
            <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:mt-3 lg:flex-col lg:overflow-visible">
              {SECTIONS.map((item) => {
                const on = item.id === section;
                return (
                  <li key={item.id} className="shrink-0">
                    <Link
                      href={`/studio/settings/${item.id}`}
                      aria-current={on ? "page" : undefined}
                      className={`block whitespace-nowrap rounded-xl px-3 py-2 text-sm ${
                        on ? "bg-white font-semibold text-forest-deep shadow-sm ring-1 ring-forest/10" : item.id === "close" ? "text-clay hover:bg-white/60" : "text-forest/80 hover:bg-white/60"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        ) : null}
        <div className={`min-w-0 ${wide ? "" : "max-w-3xl"}`}>{children}</div>
      </div>
      {bar}
    </StudioShell>
  );
}

export function Title({ title, line, children }: { title: ReactNode; line?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 max-w-3xl">
        <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">{title}</h1>
        {line && <p className="mt-1 text-forest/70">{line}</p>}
      </div>
      {children}
    </div>
  );
}

export function Note({ tone = "clay", children, className = "" }: { tone?: "clay" | "green" | "red"; children: ReactNode; className?: string }) {
  const tones = { clay: "border-clay/40 bg-clay-wash/60", green: "border-moss bg-sage/70", red: "border-clay bg-clay-wash" };
  return <div className={`rounded-2xl border px-5 py-3 text-sm text-forest/85 ${tones[tone]} ${className}`}>{children}</div>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-forest/10 bg-white p-5 ${className}`}>{children}</section>;
}

/** Name and value rows, with an optional action on each. */
export function Rows({ rows }: { rows: { name: string; value: ReactNode; action?: ReactNode; tone?: "clay" }[] }) {
  return (
    <dl className="divide-y divide-forest/10">
      {rows.map((row) => (
        <div key={row.name} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[11rem_1fr_auto] sm:items-center sm:gap-4">
          <dt className="text-sm text-forest/65">{row.name}</dt>
          <dd className={`min-w-0 break-words ${row.tone === "clay" ? "text-clay-deep" : "text-forest-deep"}`}>{row.value}</dd>
          {row.action ? <dd className="text-sm font-semibold">{row.action}</dd> : <dd className="hidden sm:block" />}
        </div>
      ))}
    </dl>
  );
}

export function Field({ name, hint, error, children, className = "" }: { name: string; hint?: ReactNode; error?: string | null; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className={label}>{name}</span>
      <span className="mt-1.5 block">{children}</span>
      {error ? (
        <span role="alert" className="mt-1.5 block text-sm text-clay-deep">
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1.5 block text-sm text-forest/60">{hint}</span>
      ) : null}
    </label>
  );
}

/** Pill choices where one is picked. */
export function Choices<T extends string | number>({ options, value, onChange, name }: { options: { id: T; label: string }[]; value: T; onChange: (value: T) => void; name: string }) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={String(option.id)}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          onClick={() => onChange(option.id)}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${value === option.id ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest-deep hover:border-forest/50"}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** The bar along the bottom when a page has unsaved changes. */
export function SaveBar({ message, tone = "clay", onDiscard, onSave, saveLabel = "Save changes", disabled = false }: { message: string; tone?: "clay" | "amber"; onDiscard?: () => void; onSave: () => void; saveLabel?: string; disabled?: boolean }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-forest/10 bg-white/95 backdrop-blur lg:left-64">
      <div className="mx-auto flex max-w-[82rem] flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
        <p role="status" className={`flex items-center gap-2 text-sm font-medium ${tone === "amber" ? "text-clay-soft" : "text-clay-deep"}`}>
          <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${tone === "amber" ? "bg-clay-soft" : "bg-clay"}`} />
          {message}
        </p>
        <div className="flex gap-2">
          {onDiscard && (
            <button type="button" onClick={onDiscard} className={`${btn.ghost} !py-2.5`}>
              Discard
            </button>
          )}
          <button type="button" onClick={onSave} disabled={disabled} className={`${btn.primary} !py-2.5`}>
            {saveLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Skeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-hidden className="animate-pulse">
      <p className="sr-only" role="status">
        Loading
      </p>
      <div className="h-8 w-64 rounded-lg bg-sand" />
      <div className="mt-3 h-3 w-[28rem] max-w-full rounded bg-sand" />
      <div className="mt-6 divide-y divide-forest/10 rounded-2xl border border-forest/10 bg-white">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-4">
            <div className="h-3 flex-1 rounded bg-sand" />
            <div className="h-5 w-10 rounded-full bg-sand" />
            <div className="h-5 w-10 rounded-full bg-sand" />
            <div className="h-5 w-10 rounded-full bg-sand" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Seconds left before a code can be sent again. */
export function useCountdown(seconds: number, key: unknown) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    setLeft(seconds);
    const timer = window.setInterval(() => setLeft((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [seconds, key]);
  return { left, text: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` };
}

/** "FATIMA ABUBAKAR BELLO" as "Fatima A. Bello". */
export function holderName(holder: string) {
  const words = holder.toLowerCase().split(/\s+/).map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  if (words.length < 3) return words.join(" ");
  return [words[0], ...words.slice(1, -1).map((word) => `${word.charAt(0)}.`), words[words.length - 1]].join(" ");
}

export const longDate = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export const shortDate = (date: Date) => date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");

export type { SettingsData };
