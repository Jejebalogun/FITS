"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { monoLabel, opsCard } from "@/components/ops/ui";

type Point = { value: number };

/** A plain line chart: no axis numbers, four guide lines, dates underneath. */
export function LineChart({ points, compare, axis, label, height = 170, shade, centred = false }: { points: Point[]; compare?: Point[]; axis: string[]; label: string; height?: number; shade?: { from: number; to: number }; centred?: boolean }) {
  const all = [...points, ...(compare ?? [])].map((point) => point.value);
  const max = Math.max(...all) * 1.08;
  const min = Math.min(...all) * 0.8;
  const width = 1000;
  const x = (index: number, count: number) => (count <= 1 ? width / 2 : (index / (count - 1)) * width);
  const y = (value: number) => height - ((value - min) / (max - min || 1)) * height;
  const path = (list: Point[]) => list.map((point, index) => `${index ? "L" : "M"}${x(index, list.length).toFixed(1)},${y(point.value).toFixed(1)}`).join(" ");
  return (
    <figure className="mt-4">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={label} className="block w-full" style={{ height }}>
        {shade && <rect x={x(shade.from, points.length)} width={x(shade.to, points.length) - x(shade.from, points.length)} y={0} height={height} className="fill-clay-wash/60" />}
        {[0.2, 0.42, 0.64, 0.86].map((at) => (
          <line key={at} x1={0} x2={width} y1={height * at} y2={height * at} className="stroke-forest/10" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        ))}
        {compare && <path d={path(compare)} fill="none" stroke="#D99A6C" strokeWidth={2.5} strokeDasharray="3 6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
        <path d={path(points)} fill="none" className="stroke-forest-deep" strokeWidth={2.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className={`mt-3 text-xs text-forest/55 ${centred ? "grid text-center" : "flex justify-between"}`} style={centred ? { gridTemplateColumns: `repeat(${axis.length}, minmax(0, 1fr))` } : undefined} aria-hidden>
        {axis.map((tick, index) => (
          <span key={`${tick}-${index}`}>{tick}</span>
        ))}
      </figcaption>
    </figure>
  );
}

/** A labelled bar: name and figure above, the share as a filled track. */
export function BarRow({ label, value, share, tone = "bg-forest-deep", href, flag }: { label: string; value: string; share: number; tone?: string; href?: string; flag?: string }) {
  const name = (
    <>
      {flag && (
        <span aria-hidden className="mr-1.5">
          {flag}
        </span>
      )}
      {label}
    </>
  );
  return (
    <li className="py-1.5">
      <p className="flex items-baseline justify-between gap-3 text-[15px]">
        {href ? (
          <Link href={href} className="text-forest-deep underline decoration-forest/25 underline-offset-2 hover:decoration-forest">
            {name}
          </Link>
        ) : (
          <span className="text-forest-deep">{name}</span>
        )}
        <span className="shrink-0 text-forest-deep">{value}</span>
      </p>
      <span aria-hidden className="mt-1.5 block h-2 rounded-full bg-forest/[0.07]">
        <span className={`block h-2 rounded-full ${tone}`} style={{ width: `${Math.max(2, Math.min(100, share))}%` }} />
      </span>
    </li>
  );
}

export const abroadTone = "bg-[#D99A6C]";

export function Panel({ title, aside, children, className = "" }: { title: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`${opsCard} min-w-0 p-4 sm:p-5 ${className}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg text-forest-deep">{title}</h2>
        {aside && <div className="text-sm text-forest/70">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

/** The arrow and change under a figure: ▲ green-dark, ▼ or a miss in clay. */
export function Change({ up, bad, children }: { up: boolean; bad?: boolean; children: ReactNode }) {
  return (
    <p className={`mt-1 text-[13px] ${bad ? "text-clay-deep" : "text-forest-deep"}`}>
      <span aria-hidden>{up ? "▲" : "▼"}</span> <span className="sr-only">{up ? "Up" : "Down"} </span>
      {children}
    </p>
  );
}

export function StatCard({ label, value, children, onHelp, valueTone = "text-forest-deep", target, href }: { label: string; value: string; children?: ReactNode; onHelp?: () => void; valueTone?: string; target?: string; href?: string }) {
  const body = (
    <>
      {onHelp ? (
        <button type="button" onClick={onHelp} className={`${monoLabel} text-left underline decoration-dotted decoration-forest/30 underline-offset-4 hover:text-forest-deep`} aria-label={`${label} — what counts`}>
          {label}
        </button>
      ) : (
        <p className={monoLabel}>{label}</p>
      )}
      <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
        <span className={`font-display text-[1.7rem] leading-tight ${valueTone}`}>{value}</span>
        {target && <span className="text-sm text-forest-deep">{target}</span>}
      </p>
      {children}
    </>
  );
  return href ? (
    <Link href={href} className={`${opsCard} block p-4 hover:border-forest/30`}>
      {body}
    </Link>
  ) : (
    <div className={`${opsCard} p-4`}>{body}</div>
  );
}

export function SkeletonCard({ lines = 2, tall = false }: { lines?: number; tall?: boolean }) {
  return (
    <div aria-hidden className={`${opsCard} p-4`}>
      <span className="block h-2.5 w-24 animate-pulse rounded-full bg-sand" />
      {tall ? <span className="mt-4 block h-52 animate-pulse rounded-lg bg-sand" /> : <span className="mt-3 block h-5 w-28 animate-pulse rounded-full bg-sand" />}
      {Array.from({ length: lines }, (_, index) => (
        <span key={index} className={`block animate-pulse rounded-full bg-sand ${tall ? "mt-3 h-3 w-full" : "mt-3 h-2.5 w-16"}`} />
      ))}
    </div>
  );
}
