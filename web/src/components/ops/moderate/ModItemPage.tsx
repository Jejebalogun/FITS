"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import OpsShell, { opsFlash } from "@/components/ops/OpsShell";
import { useOps } from "@/components/ops/useOps";
import { useModerate, type ModDecision } from "@/components/ops/moderate/useModerate";
import { Avatar, Badge, btn, Callout, Kbd, minutesLabel, monoLabel, naira, opsCard, Rows, TickList, useCountdown, useKeys } from "@/components/ops/ui";
import { CRAFT_CHECK, creatorFor, findItem, POST_CHECKS, PRODUCT_CHECKS, RECORDS, SPOT_CHECKS, type ModItem } from "@/data/moderation";

/** Moderation / [tag] Title [badge] · waiting · reservation · ← → */
export function ItemHeader({ item, badge }: { item: ModItem; badge?: ReactNode }) {
  const mod = useModerate();
  const router = useRouter();
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  useEffect(() => {
    setOpenedAt(mod.openItem(item.id));
    // Once per item.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);
  const { left, clock } = useCountdown(openedAt);
  const at = mod.ordered.findIndex((row) => row.id === item.id);
  const prev = at > 0 ? mod.ordered[at - 1] : undefined;
  const next = at >= 0 ? mod.ordered[at + 1] : mod.ordered[0];
  const kindTag = item.kind === "product" ? <Badge tone="plain">Product</Badge> : item.kind === "change" ? <Badge>Change</Badge> : item.kind === "post" ? <Badge tone="clay">Post</Badge> : <Badge tone="clay">Report</Badge>;
  useKeys((key) => {
    if (key === "ArrowLeft" && prev) router.push(`/admin/moderation/${prev.id}`);
    if (key === "ArrowRight" && next) router.push(`/admin/moderation/${next.id}`);
  });
  return (
    <div className="-mx-5 -mt-7 flex flex-wrap items-center justify-between gap-3 border-b border-forest/10 bg-white px-5 py-4 sm:-mx-7 sm:px-7">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <Link href="/admin/moderation" className="text-forest/70 hover:text-forest-deep">
          Moderation /
        </Link>
        {kindTag}
        <h1 className="font-display text-2xl text-forest-deep">{item.title}</h1>
        {badge}
      </div>
      <div className="flex items-center gap-3 text-sm text-forest/70">
        <span>Waiting {minutesLabel(item.waiting)}</span>
        <span>{left ? `Reserved for you · ${clock}` : "Reservation ended"}</span>
        <span className="flex gap-1">
          <button type="button" disabled={!prev} onClick={() => prev && router.push(`/admin/moderation/${prev.id}`)} aria-label="Previous item" className="rounded border border-forest/25 px-1.5 text-xs disabled:opacity-40">
            ←
          </button>
          <button type="button" disabled={!next} onClick={() => next && router.push(`/admin/moderation/${next.id}`)} aria-label="Next item" className="rounded border border-forest/25 px-1.5 text-xs disabled:opacity-40">
            →
          </button>
        </span>
      </div>
    </div>
  );
}

export function CreatorCard({ id }: { id: string }) {
  const creator = creatorFor(id);
  const record = RECORDS[id];
  return (
    <section className={`${opsCard} flex items-center gap-3 p-4`}>
      <Avatar src={creator.avatar} size={40} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-forest-deep">{creator.shop} ✓</p>
        {record ? (
          <Link href={`/admin/moderation/record/${id}`} className="text-sm text-forest/65 underline decoration-forest/30 underline-offset-2 hover:text-forest-deep">
            {creator.status}
          </Link>
        ) : (
          <p className="text-sm text-forest/65">{creator.status}</p>
        )}
      </div>
      <Link href={`/admin/creators/${id}`} className="font-semibold text-forest-deep hover:text-clay">
        Shop
      </Link>
    </section>
  );
}

function Gallery({ photos, alt }: { photos: string[]; alt: string }) {
  return (
    <div className="grid gap-3.5 sm:grid-cols-[2fr_1fr]">
      <div className="relative aspect-[52/27] overflow-hidden rounded-2xl bg-sand sm:row-span-2 sm:aspect-auto sm:min-h-[16.875rem]">
        <Image src={photos[0]} alt={alt} fill sizes="(min-width: 1024px) 522px, 100vw" className="object-cover" />
      </div>
      {photos.slice(1, 3).map((photo, index) => (
        <div key={`${photo}${index}`} className="relative hidden aspect-[2/1] overflow-hidden rounded-2xl bg-sand sm:block">
          <Image src={photo} alt="" fill sizes="261px" className="object-cover" />
        </div>
      ))}
    </div>
  );
}

function Video({ item }: { item: ModItem }) {
  return (
    <figure className="relative aspect-[8/13] max-h-[35rem] overflow-hidden rounded-2xl bg-[#13251F]">
      <Image src={item.video!.poster} alt={`${item.name} — first frame`} fill sizes="320px" className="object-cover" />
      <figcaption className="absolute bottom-4 left-4 rounded bg-black/40 px-2 py-0.5 font-mono text-xs text-cream">0:00 / {item.video!.length} · sound on</figcaption>
    </figure>
  );
}

function Caption({ item }: { item: ModItem }) {
  const text = item.caption ?? "";
  const flag = item.captionFlag;
  const parts = flag && text.includes(flag) ? text.split(flag) : [text];
  return (
    <section className={`${opsCard} p-4`}>
      <h2 className={monoLabel}>Caption</h2>
      <p className="mt-2 text-forest-deep">
        {parts[0]}
        {parts.length > 1 && (
          <>
            <mark className="bg-clay-wash px-0.5 text-forest-deep underline decoration-clay decoration-2 underline-offset-2">{flag}</mark>
            {parts[1]}
          </>
        )}
      </p>
    </section>
  );
}

function Tagged({ item }: { item: ModItem }) {
  return (
    <section className={`${opsCard} p-4`}>
      <h2 className={monoLabel}>Pieces tagged</h2>
      <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
        {item.tagged?.map((piece) => (
          <div key={piece.name} className="flex items-center gap-3 rounded-xl bg-[#F6EFE5] p-2.5">
            <span className="relative h-11 w-10 shrink-0 overflow-hidden rounded-md bg-sand">
              <Image src={piece.image} alt="" fill sizes="40px" className="object-cover" />
            </span>
            <span>
              <span className="block font-semibold text-forest-deep">{piece.name}</span>
              <span className="block text-xs text-forest/65">{naira(piece.price)} · live</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Decided({ decision }: { decision: ModDecision }) {
  const words: Record<ModDecision["kind"], string> = { published: "Published", fixed: "Published with a fix", sentback: "Sent back", removed: "Removed", hidden: "Hidden and sent back", kept: "Kept up", fine: "Marked fine" };
  return <Callout tone="green">{`${words[decision.kind]} at ${new Date(decision.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}.`}</Callout>;
}

/** /admin/moderation/[id] */
export default function ModItemPage({ id }: { id: string }) {
  const item = findItem(id);
  return item ? <ItemView item={item} /> : null;
}

function ItemView({ item }: { item: ModItem }) {
  const router = useRouter();
  const ops = useOps();
  const mod = useModerate();
  const creator = creatorFor(item.creator);
  const decision = mod.decided(item.id);
  const ticks = mod.ticksFor(item);
  const isPost = item.kind === "post" || item.kind === "live-report";
  const standards = isPost ? POST_CHECKS(creator.first) : item.kind === "report" ? PRODUCT_CHECKS.filter((check) => check.key !== "making") : PRODUCT_CHECKS;
  const needs = [...standards.map((check) => check.key), ...(isPost ? [] : [CRAFT_CHECK.key])];
  const ready = needs.every((key) => ticks.includes(key)) && item.kind !== "report";
  const me = ops.account?.email ?? "";

  function done(kind: ModDecision["kind"], message: string) {
    mod.decide(item.id, { kind, at: Date.now(), by: me });
    opsFlash(message);
    const next = mod.next(item.id);
    router.push(next ? `/admin/moderation/${next.id}` : "/admin/moderation");
  }
  const publish = () =>
    item.fix
      ? done("fixed", `Published “${item.name}” with the category fixed — ${creator.first} has been told`)
      : item.kind === "change"
        ? done("published", `Published the changes — “${item.name}” updated in search and feed`)
        : done("published", `Published “${item.name}” — live in search and feed`);

  useKeys((key) => {
    if (decision || item.kind === "live-report") return;
    if (key === "p" && ready) publish();
    if (key === "b") router.push(`/admin/moderation/${item.id}/send-back`);
    if (key === "x" && !item.fix) router.push(`/admin/moderation/${item.id}/remove`);
  });

  const badge = item.kind === "report" ? <Badge tone="clay">Buyer report</Badge> : item.kind === "live-report" ? <Badge tone="clay">Buyer report · live</Badge> : item.tags?.find((tag) => tag.text !== "Product" && tag.text !== "Post" && tag.text !== "Change") ? <Badge tone={item.tags.find((tag) => tag.text !== "Product")!.tone}>{item.tags.find((tag) => tag.text !== "Product")!.text}</Badge> : null;

  const left: ReactNode =
    item.kind === "change" && item.diff ? (
      <section className={`${opsCard} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-forest/10 pb-3">
          <h2 className="text-lg font-semibold text-forest-deep">2 changes · the rest is already live</h2>
          <p className="text-sm text-forest/65">Edited today {item.diff.edited}</p>
        </div>
        <div className="grid items-center gap-4 border-b border-forest/10 py-4 sm:grid-cols-[7.5rem_1fr_auto_1fr]">
          <p className="font-semibold text-forest-deep">Cover photo</p>
          {item.diff.cover.map((src, index) => (
            <div key={src} className={`relative aspect-[2/1] overflow-hidden rounded-xl bg-sand ${index === 1 ? "sm:col-start-4" : ""}`}>
              <Image src={src} alt={index ? "New cover photo" : "Live cover photo"} fill sizes="293px" className={`object-cover ${index ? "" : "opacity-60"}`} />
              <span className={`absolute left-2 top-2 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold uppercase ${index ? "bg-forest-deep text-cream" : "bg-white/70 text-forest/60"}`}>{index ? "New" : "Live"}</span>
            </div>
          ))}
          <span aria-hidden className="hidden text-forest/50 sm:col-start-3 sm:row-start-1 sm:block">
            →
          </span>
        </div>
        <div className="grid gap-4 pt-4 sm:grid-cols-[7.5rem_1fr_auto_1fr]">
          <p className="font-semibold text-forest-deep">Description</p>
          <p className="text-forest/60">{item.diff.description[0]}</p>
          <span aria-hidden className="hidden text-forest/50 sm:block">
            →
          </span>
          <p className="text-forest-deep">
            {item.diff.description[1]}
            <mark className="rounded bg-sage px-0.5 text-forest-deep">{item.diff.description[2]}</mark>.
          </p>
        </div>
      </section>
    ) : item.kind === "report" && item.report ? (
      <>
        <section className={`${opsCard} p-5`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-forest-deep">Reported by a buyer · {item.report.by}</h2>
            <p className="text-sm text-forest/65">
              Order {item.report.order} · {item.report.delivered}
            </p>
          </div>
          <p className="mt-1 text-forest-deep">{item.report.quote}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {item.report.photos.map((photo) => (
              <figure key={photo.caption}>
                <div className="relative aspect-[49/30] overflow-hidden rounded-xl bg-sand">
                  <Image src={photo.image} alt={photo.caption} fill sizes="245px" className="object-cover" />
                </div>
                <figcaption className={`mt-1.5 text-sm ${photo.flag ? "text-clay-deep" : "text-forest/65"}`}>{photo.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>
        <section className={`${opsCard} p-4`}>
          <Rows rows={item.facts} />
        </section>
      </>
    ) : isPost ? (
      <div className="grid gap-4 md:grid-cols-[20rem_1fr]">
        <Video item={item} />
        <div className="space-y-4">
          <Caption item={item} />
          <Tagged item={item} />
          <section className={`${opsCard} p-4`}>
            <Rows rows={item.facts} />
          </section>
        </div>
      </div>
    ) : (
      <>
        <Gallery photos={item.photos ?? [item.thumb]} alt={item.name} />
        <div className="grid gap-4 md:grid-cols-[1fr_18.75rem]">
          <section className={`${opsCard} h-fit p-4`}>
            <h2 className="text-lg font-semibold text-forest-deep">{item.name}</h2>
            <p className="mt-1 text-forest/80">{item.description}</p>
          </section>
          <Rows rows={item.facts} />
        </div>
      </>
    );

  return (
    <OpsShell>
      <ItemHeader item={item} badge={badge} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22.5rem]">
        <div className="min-w-0 space-y-4">
          {decision && <Decided decision={decision} />}
          {left}
        </div>
        <aside className="space-y-4">
          {item.fix ? (
            <section className={`${opsCard} p-5`}>
              <h2 className={monoLabel}>Fix before publishing</h2>
              <p className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-[#F6EFE5] px-3 py-2.5">
                <span className="font-semibold text-forest-deep">Category</span>
                <span className="ml-auto text-forest/55 line-through">{item.fix.from}</span>
                <span aria-hidden>→</span>
                <span className="font-semibold text-forest-deep">{item.fix.to}</span>
              </p>
              <p className="mt-3 text-sm text-forest/70">Only category and tags can be fixed here. Anything {creator.first} wrote or photographed is sent back.</p>
            </section>
          ) : (
            <CreatorCard id={item.creator} />
          )}
          {item.kind === "live-report" ? (
            <section className={`${opsCard} p-5`}>
              <h2 className={monoLabel}>The report</h2>
              <p className="mt-2 text-forest-deep">{item.report?.quote}</p>
            </section>
          ) : (
            <>
              <TickList title="Meets the standards?" items={standards} ticks={ticks} flags={item.flags} onToggle={(key) => mod.toggle(item, key)} disabled={Boolean(decision)} />
              {!isPost && <TickList title="Authentic craft?" items={[CRAFT_CHECK]} ticks={ticks} flags={item.flags} onToggle={(key) => mod.toggle(item, key)} disabled={Boolean(decision)} />}
            </>
          )}
          {item.note && item.kind !== "change" && <Callout>{item.note}</Callout>}
          <section className={`${opsCard} p-5`}>
            {item.kind === "live-report" ? (
              <div className="space-y-2.5">
                <button type="button" disabled={Boolean(decision)} onClick={() => done("hidden", `Hidden and sent back — ${creator.first} can repost with the label blurred`)} className={`${btn.clay} w-full py-3`}>
                  Hide now and send back
                </button>
                <button type="button" disabled={Boolean(decision)} onClick={() => done("kept", `Kept up — the report on “${item.name}” is closed`)} className={`${btn.ghost} w-full py-3`}>
                  Keep it up
                </button>
                <p className="pt-1 text-sm text-forest/65">{creator.first} stays trusted — this counts as a send-back, not a removal.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <button type="button" disabled={!ready || Boolean(decision)} onClick={publish} className={`${btn.dark} w-full py-3`}>
                  {item.fix ? "Publish with the fix" : "Publish"} <Kbd light>P</Kbd>
                </button>
                <DecideLink href={`/admin/moderation/${item.id}/send-back`} disabled={Boolean(decision)} label={item.fix ? "Send back instead" : "Send back with a reason"} hint={item.fix ? undefined : "B"} />
                {!item.fix && <DecideLink href={`/admin/moderation/${item.id}/remove`} disabled={Boolean(decision)} label="Remove and flag" hint="X" tone="clay" />}
                {item.fix && <p className="pt-1 text-sm text-forest/65">{item.fix.tell}</p>}
                {item.kind === "change" && <p className="pt-1 text-sm text-forest/65">{item.note}</p>}
              </div>
            )}
          </section>
        </aside>
      </div>
    </OpsShell>
  );
}

function DecideLink({ href, label, hint, disabled, tone }: { href: string; label: string; hint?: string; disabled: boolean; tone?: "clay" }) {
  const style = `${tone === "clay" ? btn.danger : btn.ghost} w-full py-3`;
  if (disabled)
    return (
      <span aria-disabled className={`${style} cursor-not-allowed opacity-50`}>
        {label} {hint && <Kbd>{hint}</Kbd>}
      </span>
    );
  return (
    <Link href={href} className={style}>
      {label} {hint && <Kbd>{hint}</Kbd>}
    </Link>
  );
}

/** /admin/moderation/spot/[id] — a live piece from a trusted creator. */
export function SpotPage({ id }: { id: string }) {
  const spot = SPOT_CHECKS.find((item) => item.id === id);
  const mod = useModerate();
  const ops = useOps();
  const router = useRouter();
  if (!spot) return null;
  const creator = creatorFor(spot.creator);
  const decision = mod.decided(spot.id);
  function decide(kind: "fine" | "sentback", message: string) {
    mod.decide(spot!.id, { kind, at: Date.now(), by: ops.account?.email ?? "" });
    opsFlash(message);
    router.push("/admin/moderation?show=spot");
  }
  return (
    <OpsShell>
      <div className="-mx-5 -mt-7 flex flex-wrap items-center gap-3 border-b border-forest/10 bg-white px-5 py-4 sm:-mx-7 sm:px-7">
        <Link href="/admin/moderation?show=spot" className="text-forest/70 hover:text-forest-deep">
          Spot checks /
        </Link>
        <Badge>Live</Badge>
        <h1 className="font-display text-2xl text-forest-deep">{spot.title}</h1>
      </div>
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22.5rem]">
        <div className="space-y-4">
          {decision && <Decided decision={decision} />}
          <div className="relative aspect-[52/27] overflow-hidden rounded-2xl bg-sand">
            <Image src={spot.image} alt={spot.title} fill sizes="(min-width: 1024px) 700px, 100vw" className="object-cover" />
          </div>
          <Rows
            rows={[
              { label: "Creator", value: `${creator.shop} · trusted` },
              { label: "Went live", value: "without review — trusted creator" },
              { label: "Reports since", value: "None" },
            ]}
          />
        </div>
        <aside className="space-y-4">
          <CreatorCard id={spot.creator} />
          <section className={`${opsCard} space-y-2.5 p-5`}>
            <button type="button" disabled={Boolean(decision)} onClick={() => decide("fine", `Marked fine — “${spot.title}” stays live`)} className={`${btn.dark} w-full py-3`}>
              Looks fine
            </button>
            <button type="button" disabled={Boolean(decision)} onClick={() => decide("sentback", `Taken down and sent back — ${creator.shop} goes back to full review`)} className={`${btn.danger} w-full py-3`}>
              Take down and send back
            </button>
            <p className="pt-1 text-sm text-forest/65">Taking it down ends trusted status: {creator.first}&rsquo;s next pieces are reviewed one by one.</p>
          </section>
        </aside>
      </div>
    </OpsShell>
  );
}
