import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Creator log-in layout: a photograph on the left with a line about the studio,
 * the card on the right. Same shape as the buyer AuthShell, in the studio's voice.
 */
export default function StudioAuthShell({
  image,
  headline,
  subcopy,
  children,
}: {
  image: string;
  headline: string;
  subcopy: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-[#ECE5D9]">
      <aside className="relative hidden w-[42%] shrink-0 overflow-hidden bg-[#0B0D0A] lg:block">
        <Image src={image} alt="" fill priority sizes="42vw" className="object-cover object-top" />
        {/* Darkens the foot of the photo so the headline always reads. */}
        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/10 to-black/30" />

        <div className="relative flex h-full flex-col justify-between p-10">
          <StudioMark href="/creators" label="For creators" />
          <div className="max-w-md">
            <h2 className="font-display text-4xl leading-tight text-cream xl:text-[2.75rem]">{headline}</h2>
            <p className="mt-4 text-cream/80">{subcopy}</p>
          </div>
        </div>
      </aside>

      <main className="flex flex-1 flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/creators"
            className="inline-flex w-fit items-center gap-2 whitespace-nowrap text-sm font-medium text-forest transition-colors hover:text-clay"
          >
            <span aria-hidden>&larr;</span> Back to sell.fits.ng
          </Link>
          <span className="rounded-xl bg-forest-deep px-3 py-1.5 lg:hidden">
            <StudioMark href="/creators" label="For creators" small />
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[30rem]">{children}</div>
        </div>
      </main>
    </div>
  );
}

/** The FITS mark with the side of the business it belongs to. */
export function StudioMark({ href, label, small = false }: { href: string; label: string; small?: boolean }) {
  return (
    <Link href={href} aria-label={`FITS — ${label}`} className="inline-flex items-center gap-3">
      <Image src="/logo.png" alt="FITS" width={85} height={40} priority className={small ? "h-6 w-auto" : "h-8 w-auto"} />
      <span className={`whitespace-nowrap font-mono font-bold uppercase text-clay-soft ${small ? "text-[10px] tracking-[0.2em]" : "text-[11px] tracking-[0.25em]"}`}>{label}</span>
    </Link>
  );
}

/** The card itself, so both screens share its padding and edge. */
export function StudioCard({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-forest/10 bg-[#F6EFE5] p-7 sm:p-10">{children}</div>
  );
}
