"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

// Small pieces every purchases screen shares, so the cards, labels and buttons
// read as one family.

export const button = {
  primary:
    "inline-flex h-12 items-center justify-center rounded-full bg-clay px-7 font-semibold text-cream transition-colors hover:bg-clay-deep disabled:cursor-not-allowed disabled:bg-clay/45",
  secondary:
    "inline-flex h-12 items-center justify-center rounded-full border border-forest/20 bg-white px-7 font-semibold text-forest transition-colors hover:border-forest/50 disabled:cursor-not-allowed disabled:opacity-50",
  dark: "inline-flex h-12 items-center justify-center rounded-full bg-forest px-7 font-semibold text-cream transition-colors hover:bg-forest-deep disabled:opacity-50",
  link: "font-medium text-clay transition-colors hover:text-clay-deep",
};

export function Action({
  href,
  onClick,
  variant = "primary",
  className = "",
  disabled,
  type = "button",
  children,
}: {
  href?: string;
  onClick?: () => void;
  variant?: keyof typeof button;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
  children: React.ReactNode;
}) {
  const classes = `${button[variant]} ${className}`;
  if (href && !disabled) {
    return (
      <Link href={href} onClick={onClick} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={classes}>
      {children}
    </button>
  );
}

export function Card({
  as: Tag = "section",
  className = "",
  children,
  ...rest
}: {
  as?: "section" | "div" | "article" | "aside";
  className?: string;
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`rounded-3xl border border-forest/[0.06] bg-white p-6 sm:p-7 ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/** The spaced, monospaced label that heads a card. */
export function Eyebrow({
  as: Tag = "h2",
  tone = "muted",
  className = "",
  children,
}: {
  as?: "h2" | "h3" | "p";
  tone?: "muted" | "clay";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Tag
      className={`font-mono text-xs font-bold uppercase tracking-[0.22em] ${
        tone === "clay" ? "text-clay-deep" : "text-forest/55"
      } ${className}`}
    >
      {children}
    </Tag>
  );
}

/** A quiet sand box for the small print a step comes with. */
export function Note({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <p className={`rounded-2xl bg-sand/60 px-6 py-4 text-forest/85 ${className}`}>{children}</p>;
}

/** The green box that says something worked. */
export function Done({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section role="status" className="flex items-start gap-4 rounded-3xl border border-moss/60 bg-sage/70 p-6">
      <span
        aria-hidden
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-moss text-xl text-forest-deep"
      >
        ✓
      </span>
      <div>
        <h2 className="text-xl font-semibold text-forest">{title}</h2>
        {children && <div className="mt-1 text-forest/80">{children}</div>}
      </div>
    </section>
  );
}

export type TimelineStep = {
  title: string;
  sub?: React.ReactNode;
  /** Right-hand date. */
  when?: string;
  state: "done" | "current" | "upcoming";
  children?: React.ReactNode;
};

/** Steps down the page, joined by a line that fills as they are reached. */
export function Timeline({ steps, className = "" }: { steps: TimelineStep[]; className?: string }) {
  return (
    <ol className={className}>
      {steps.map((step, index) => {
        const next = steps[index + 1];
        const last = index === steps.length - 1;
        return (
          <li key={`${step.title}-${index}`} className="relative flex gap-4 pb-6 last:pb-0">
            {!last && (
              <span
                aria-hidden
                className={`absolute left-[11px] top-7 h-[calc(100%-1.5rem)] w-0.5 ${
                  step.state === "done" && next?.state !== "upcoming" ? "bg-forest" : "bg-forest/15"
                }`}
              />
            )}
            <span
              aria-hidden
              className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                step.state === "done"
                  ? "bg-forest text-cream"
                  : step.state === "current"
                    ? "border-[3px] border-clay bg-white"
                    : "border-2 border-forest/25 bg-white"
              }`}
            >
              {step.state === "done" ? "✓" : ""}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p
                  className={`text-lg font-semibold ${
                    step.state === "current"
                      ? "text-clay-deep"
                      : step.state === "done"
                        ? "text-forest"
                        : "text-forest/50"
                  }`}
                >
                  {step.title}
                  <span className="sr-only">
                    {step.state === "done" ? ", done" : step.state === "current" ? ", now" : ", not yet"}
                  </span>
                </p>
                {step.when && <p className="text-sm text-forest/55">{step.when}</p>}
              </div>
              {step.sub && <div className="mt-0.5 text-forest/70">{step.sub}</div>}
              {step.children}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function StarRow({ stars, size = "text-base", label }: { stars: number; size?: string; label?: string }) {
  return (
    <span role="img" aria-label={label ?? `${stars} out of 5 stars`} className={`whitespace-nowrap ${size}`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <span key={value} aria-hidden className={value <= stars ? "text-clay-soft" : "text-forest/15"}>
          ★
        </span>
      ))}
    </span>
  );
}

export function StarInput({
  value,
  onChange,
  label,
  size = "text-2xl",
}: {
  value: number;
  onChange: (stars: number) => void;
  label: string;
  size?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((stars) => (
        <button
          key={stars}
          type="button"
          role="radio"
          aria-checked={value === stars}
          aria-label={`${stars} ${stars === 1 ? "star" : "stars"}`}
          onClick={() => onChange(stars)}
          className={`leading-none transition-colors ${size} ${
            stars <= value ? "text-clay-soft" : "text-forest/15 hover:text-clay-soft/60"
          }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

/**
 * Photos the buyer adds. They're previewed here, but only the count is kept:
 * there is nowhere to upload them to yet.
 */
export function PhotoPicker({
  max,
  count,
  onCount,
  existing = [],
  label = "Add photo",
}: {
  max: number;
  count: number;
  onCount: (count: number) => void;
  /** Tone tiles standing in for photos already on file. */
  existing?: string[];
  label?: string;
}) {
  const id = useId();
  const [previews, setPreviews] = useState<string[]>([]);
  const urls = useRef<string[]>([]);

  useEffect(
    () => () => {
      urls.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  const tiles = Math.max(0, count - previews.length);
  return (
    <div className="flex flex-wrap gap-3">
      {Array.from({ length: tiles }, (_, index) => (
        <span
          key={`tile-${index}`}
          aria-hidden
          className={`h-28 w-28 rounded-xl ${existing[index % Math.max(existing.length, 1)] ?? "bg-sand"}`}
        />
      ))}
      {previews.map((url, index) => (
        <div key={url} className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={`Photo ${tiles + index + 1}`} className="h-28 w-28 rounded-xl object-cover" />
          <button
            type="button"
            onClick={() => {
              URL.revokeObjectURL(url);
              setPreviews((current) => current.filter((item) => item !== url));
              onCount(count - 1);
            }}
            aria-label={`Remove photo ${tiles + index + 1}`}
            className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-forest-deep/80 text-sm text-cream"
          >
            ×
          </button>
        </div>
      ))}
      {count < max && (
        <label
          htmlFor={id}
          className="flex h-28 w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-forest/20 text-sm font-medium text-forest transition-colors hover:border-forest/40 focus-within:border-forest"
        >
          <span aria-hidden className="text-2xl leading-none text-clay">
            +
          </span>
          {label}
          <input
            id={id}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []).slice(0, max - count);
              const added = files.map((file) => URL.createObjectURL(file));
              urls.current.push(...added);
              setPreviews((current) => [...current, ...added]);
              onCount(count + added.length);
              event.target.value = "";
            }}
          />
        </label>
      )}
    </div>
  );
}

/** A short-lived message at the foot of the screen, with an optional way to undo. */
export function Toast({
  message,
  onDone,
  action,
  tick = true,
}: {
  message: string | null;
  onDone: () => void;
  action?: { label: string; onClick: () => void };
  /** The check mark before the message; off for messages about something removed. */
  tick?: boolean;
}) {
  useEffect(() => {
    if (!message) return;
    // Long enough to reach Undo.
    const timer = window.setTimeout(onDone, action ? 6000 : 3200);
    return () => window.clearTimeout(timer);
  }, [message, onDone, action]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-8 z-50 flex justify-center px-4">
      {message && (
        <p className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-forest-deep px-6 py-4 text-cream shadow-lg">
          {tick && (
            <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-full bg-moss text-sm text-forest-deep">
              ✓
            </span>
          )}
          {message}
          {action && (
            <button
              type="button"
              onClick={() => {
                action.onClick();
                onDone();
              }}
              className="ml-4 font-semibold text-clay-soft hover:text-cream"
            >
              {action.label}
            </button>
          )}
        </p>
      )}
    </div>
  );
}

/** An on/off switch with its label. */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
  hideLabel = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  hideLabel?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={hideLabel ? label : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex shrink-0 items-center gap-3 disabled:cursor-not-allowed"
    >
      <span
        aria-hidden
        className={`relative inline-block h-7 w-12 rounded-full transition-colors ${
          disabled ? (checked ? "bg-moss/80" : "bg-forest/10") : checked ? "bg-forest" : "bg-forest/15"
        }`}
      >
        <span
          className={`absolute left-0 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </span>
      {!hideLabel && <span className="text-forest">{label}</span>}
    </button>
  );
}

/** Copies text and reports whether it worked. */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** A choice card with a radio dot: problems, remedies, cancel reasons. */
export function ChoiceCard({
  name,
  checked,
  onChange,
  title,
  sub,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  sub?: string;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-4 rounded-2xl bg-white px-6 py-5 transition-colors ${
        checked ? "border-2 border-clay" : "border border-forest/10 hover:border-forest/30"
      }`}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-forest/40 ${
          checked ? "border-clay" : "border-forest/30"
        }`}
      >
        {checked && <span className="h-3 w-3 rounded-full bg-clay" />}
      </span>
      <span>
        <span className="block text-lg font-semibold text-forest">{title}</span>
        {sub && <span className="mt-0.5 block text-forest/65">{sub}</span>}
      </span>
    </label>
  );
}

/** A pill that toggles: reasons to cancel, what's still wrong. */
export function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`rounded-full px-5 py-2.5 font-medium transition-colors ${
        selected ? "bg-forest text-cream" : "border border-forest/20 text-forest hover:border-forest/50"
      }`}
    >
      {children}
    </button>
  );
}

/** Label and value on one line, value bold on the right. */
export function Facts({ rows }: { rows: { label: string; value: React.ReactNode; tone?: "clay" }[] }) {
  return (
    <dl className="space-y-2.5">
      {rows.map((row) => (
        <div key={row.label} className="flex justify-between gap-4">
          <dt className="text-forest/75">{row.label}</dt>
          <dd className={`text-right font-semibold ${row.tone === "clay" ? "text-clay-deep" : "text-forest"}`}>
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
