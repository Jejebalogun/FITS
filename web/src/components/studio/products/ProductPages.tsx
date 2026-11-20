"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { StarRow, Switch, Toast } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { Crumbs, Radio, btn, label } from "@/components/studio/orders/parts";
import { copyOf } from "@/components/studio/products/ProductsList";
import { keep, naira, useProducts, type Piece } from "@/components/studio/products/useProducts";
import { formatMoney, markets, type MarketCode } from "@/data/markets";
import { NAIRA_PER_GBP, PAUSE_REASONS, TRANSIT } from "@/data/studio-products";

/** Signed in, and the piece is this creator's. */
export function usePiece(id: string) {
  const router = useRouter();
  const data = useProducts();
  useEffect(() => {
    if (data.ready && !data.user) router.replace(`/studio/login?next=/studio/products/${id}`);
  }, [data.ready, data.user, router, id]);
  return { ...data, piece: data.find(id) };
}

export function PieceFrame({ id, children }: { id: string; children: (piece: Piece, data: ReturnType<typeof usePiece>) => ReactNode }) {
  const data = usePiece(id);
  if (!data.ready) return <StudioShell>{null}</StudioShell>;
  if (!data.piece)
    return (
      <StudioShell>
        <div className="mx-auto max-w-2xl rounded-2xl border border-forest/10 bg-white p-8">
          <h1 className="font-display text-2xl text-forest-deep">That piece isn&rsquo;t in your shop</h1>
          <p className="mt-2 text-forest/70">It may have been deleted more than 30 days ago.</p>
          <Link href="/studio/products" className={`${btn.ghost} mt-5`}>
            Back to products
          </Link>
        </div>
      </StudioShell>
    );
  return <StudioShell>{children(data.piece, data)}</StudioShell>;
}

const crumbs = (piece: Piece, step?: string) => (
  <Crumbs items={[{ label: "Products", href: "/studio/products" }, { label: piece.name || "Untitled piece", href: step ? `/studio/products/${piece.id}` : undefined }, ...(step ? [{ label: step }] : [])]} />
);

const tabOf = (piece: Piece) => (piece.status === "live" ? "/studio/products" : `/studio/products?tab=${piece.status}`);

/** /studio/products/[id] */
export function PieceDetail({ id }: { id: string }) {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);
  return (
    <PieceFrame id={id}>
      {(piece, data) => {
        const base = `/studio/products/${piece.id}`;
        const live = piece.status === "live";
        const views = piece.trend?.views ?? Array.from({ length: 30 }, (_, day) => Math.round((piece.views / 30) * (0.7 + 0.02 * day)));
        const saves = piece.trend?.saves ?? Array.from({ length: 30 }, () => Math.max(0, Math.round(piece.saves / 30)));
        const status = { live: `Live · since ${piece.since ?? "today"}`, review: "In review", sentback: "Sent back", draft: "Draft", paused: `Paused · ${piece.paused?.reason ?? ""}`, soldout: "Sold out" }[piece.status];
        return (
          <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_20rem]">
            <div className="min-w-0">
              {crumbs(piece)}
              <div className="mt-4 flex items-center gap-5">
                <span className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-sand">
                  {piece.photos[0] && <Image src={piece.photos[0]} alt="" fill sizes="96px" className="object-cover" />}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <p className={`font-mono text-[11px] font-bold uppercase tracking-[0.15em] ${live ? "text-forest-deep" : "text-clay"}`}>{status}</p>
                    {(live || piece.status === "paused") && (
                      <Switch
                        checked={live}
                        hideLabel
                        label={`${piece.name} is live`}
                        onChange={(on) => {
                          if (on) {
                            data.edit(piece.id, { status: "live", paused: undefined });
                            setToast(`${piece.name} is live again`);
                          } else router.push(`${base}/pause`);
                        }}
                      />
                    )}
                  </div>
                  <h1 className="mt-1 font-display text-2xl text-forest-deep sm:text-3xl">{piece.name}</h1>
                  <p className="mt-1 text-sm text-forest/70">
                    {naira(piece.price)} · you keep {naira(keep(piece.price))} ·{" "}
                    {piece.mode === "order" ? `made to order in ${piece.days} days` : `${piece.stock} ready to ship`}
                    {piece.shipsTo.length > 1 ? " · ships abroad" : ""}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat label="Views · 30 days" value={piece.views.toLocaleString("en-NG")} note={piece.viewsChange ?? "Last 30 days"} />
                <Stat label="Saved" value={String(piece.saves)} note={piece.savesThisWeek ? `${piece.savesThisWeek} this week` : "All time"} />
                <Stat label="Orders" value={String(piece.orders)} note={piece.openOrders.length ? `${piece.openOrders.length} in progress` : "None open"} />
                <Stat label="Rating" value={piece.rating ? `${piece.rating} ★` : "—"} note={`${piece.reviews} ${piece.reviews === 1 ? "review" : "reviews"}`} />
              </div>

              <section className="mt-4 rounded-2xl border border-forest/10 bg-white p-5">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-lg font-semibold text-forest-deep">Last 30 days</h2>
                  <p className="flex gap-4 text-xs text-forest/60">
                    <span className="flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-4 bg-forest" /> views</span>
                    <span className="flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-4 border-t-2 border-dashed border-clay" /> saves</span>
                  </p>
                </div>
                <Chart views={views} saves={saves} />
                <p className="mt-2 text-sm text-forest/65">{piece.trend?.note ?? "Views come mostly from the feed and search."}</p>
              </section>
            </div>

            <div className="grid content-start gap-3">
              <Link href={`${base}/edit`} className={btn.dark}>
                Edit this piece
              </Link>
              <Link href={`${base}/preview`} className={btn.ghost}>
                See it as a buyer
              </Link>
              <button
                type="button"
                onClick={() => {
                  const copy = copyOf(piece);
                  data.create(copy);
                  router.push(`/studio/products/${copy.id}/edit?tab=photos&copied=1`);
                }}
                className={btn.ghost}
              >
                Duplicate
              </button>
              {piece.mode === "stock" && (
                <Link href={`${base}/stock`} className={btn.ghost}>
                  Stock
                </Link>
              )}
              {live && (
                <Link href={`${base}/pause`} className={btn.ghost}>
                  Pause
                </Link>
              )}
              {piece.latestReview && (
                <section className="mt-2 rounded-2xl border border-forest/10 bg-white p-5">
                  <p className={label}>Latest review</p>
                  <StarRow stars={piece.latestReview.stars} size="text-sm" />
                  <p className="mt-1 text-sm text-forest/85">&ldquo;{piece.latestReview.text}&rdquo;</p>
                  <p className="mt-1 text-xs text-forest/55">{piece.latestReview.by}</p>
                </section>
              )}
              <Link href={`${base}/delete`} className="mt-1 text-sm text-forest/60 hover:text-clay">
                Delete this piece
              </Link>
            </div>
            <Toast message={toast} onDone={() => setToast(null)} />
          </div>
        );
      }}
    </PieceFrame>
  );
}

function Stat({ label: name, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border border-forest/10 bg-white p-4">
      <p className={label}>{name}</p>
      <p className="mt-1 font-display text-2xl text-forest-deep">{value}</p>
      <p className="text-xs text-forest/60">{note}</p>
    </div>
  );
}

function Chart({ views, saves }: { views: number[]; saves: number[] }) {
  const top = Math.max(...views, 1);
  const scale = (values: number[], factor: number) =>
    values.map((value, index) => `${(index / (values.length - 1)) * 600},${110 - (value / top) * 100 * factor}`).join(" ");
  const saveFactor = top / Math.max(...saves, 1) / 3;
  return (
    <svg viewBox="0 0 600 115" role="img" aria-label={`Views rose from ${views[0]} to ${views[views.length - 1]} a day; saves follow below.`} className="mt-3 h-40 w-full" preserveAspectRatio="none">
      <polyline points={scale(views, 1)} fill="none" stroke="#1E3E33" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <polyline points={scale(saves, saveFactor)} fill="none" stroke="#C05B28" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const CITY: Record<MarketCode, string> = { GB: "London", NG: "Lagos", GH: "Accra", US: "New York", CA: "Toronto" };

/** /studio/products/[id]/preview: the product page, without the studio around it. */
export function PiecePreview({ id }: { id: string }) {
  const router = useRouter();
  const data = usePiece(id);
  const [code, setCode] = useState<MarketCode>("GB");
  const [photo, setPhoto] = useState(0);
  const [length, setLength] = useState<string | null>(null);
  const [colour, setColour] = useState(0);
  const piece = data.piece;
  if (!data.ready || !piece) return <div className="min-h-screen bg-[#F6EFE5]" />;
  const market = markets.find((item) => item.code === code)!;
  const chosen = piece.colours.filter((item) => item.on)[colour];
  const price = chosen?.price ?? piece.price;
  const shown = code === "NG" ? naira(price) : formatMoney(price / NAIRA_PER_GBP, market);
  const days = piece.mode === "order" ? piece.days ?? 5 : 2;
  const lengths = [...piece.lengths, ...(piece.custom ? ["Custom"] : [])];
  return (
    <div className="min-h-screen bg-[#F6EFE5]">
      <div className="flex flex-wrap items-center gap-3 bg-clay-soft px-5 py-3 text-forest-deep sm:px-8">
        <p className="mr-auto font-semibold">Preview — this is what buyers see. You can&rsquo;t order your own piece.</p>
        <label className="flex items-center gap-2 text-sm">
          Showing prices for
          <select value={code} onChange={(event) => setCode(event.target.value as MarketCode)} className="rounded-lg bg-white px-3 py-1.5 font-medium outline-none">
            {markets.map((item) => (
              <option key={item.code} value={item.code}>
                {item.flag} {item.country}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => router.back()} className="rounded-full bg-forest-deep px-4 py-2 text-sm font-semibold text-cream">
          Back to studio
        </button>
      </div>
      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-5 py-8 md:grid-cols-[1fr_1.2fr] sm:px-8">
        <div>
          <span className="relative block aspect-[4/3.6] overflow-hidden rounded-2xl bg-sand">
            {piece.photos[photo] && <Image src={piece.photos[photo]} alt={piece.name} fill priority sizes="50vw" className="object-cover" />}
          </span>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {piece.photos.map((src, index) => (
              <button key={src + index} type="button" aria-label={`Photo ${index + 1}`} onClick={() => setPhoto(index)} className={`relative block h-20 overflow-hidden rounded-lg ${photo === index ? "ring-2 ring-forest-deep" : ""}`}>
                <Image src={src} alt="" fill sizes="120px" className="object-cover" />
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm text-forest/70">Fatima Bello Beads ✓ · Kano, Nigeria</p>
          <h1 className="mt-1 font-display text-3xl text-forest-deep">{piece.name}</h1>
          {piece.rating && (
            <p className="mt-1 flex items-center gap-2 text-sm text-forest/70">
              <StarRow stars={Math.round(piece.rating)} size="text-sm" /> {piece.rating} · {piece.reviews} reviews
            </p>
          )}
          <p className="mt-4 font-display text-3xl text-forest-deep">{shown}</p>
          <p className="text-sm text-forest/65">
            {code === "NG" ? "Delivery" : "Import duty included"} · arrives in {CITY[code]} {days + (code === "NG" ? 1 : TRANSIT.min)}–{days + (code === "NG" ? 3 : TRANSIT.max)} days after ordering
          </p>
          {piece.colours.filter((item) => item.on).length > 1 && (
            <>
              <p className={`${label} mt-5`}>Colour</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {piece.colours.filter((item) => item.on).map((item, index) => (
                  <button key={item.name} type="button" onClick={() => setColour(index)} className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm ${colour === index ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white"}`}>
                    <span aria-hidden className="h-4 w-4 rounded-full" style={{ background: item.swatch }} /> {item.name}
                  </button>
                ))}
              </div>
            </>
          )}
          {lengths.length > 0 && (
            <>
              <p className={`${label} mt-5`}>Length</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {lengths.map((item) => (
                  <button key={item} type="button" onClick={() => setLength(item)} className={`rounded-xl px-4 py-2 text-sm ${(length ?? lengths[1] ?? lengths[0]) === item ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white"}`}>
                    {item}
                  </button>
                ))}
              </div>
            </>
          )}
          <button type="button" disabled className="mt-6 w-full cursor-not-allowed rounded-full bg-clay-soft/50 py-3.5 font-semibold text-cream">
            Add to cart
          </button>
          <p className="mt-5 text-forest/80">{piece.description}</p>
        </div>
      </main>
    </div>
  );
}

function Stepper({ value, onChange, name }: { value: number; onChange: (value: number) => void; name: string }) {
  return (
    <div className="flex items-center overflow-hidden rounded-xl border border-forest/15 bg-white">
      <button type="button" aria-label={`One fewer ${name}`} disabled={value === 0} onClick={() => onChange(value - 1)} className="h-10 w-10 text-lg text-forest-deep disabled:opacity-30">
        −
      </button>
      <input
        inputMode="numeric"
        aria-label={`How many ${name}`}
        value={value}
        onChange={(event) => onChange(Math.min(999, Number(event.target.value.replace(/\D/g, "")) || 0))}
        className="h-10 w-12 border-x border-forest/15 text-center font-semibold text-forest-deep outline-none"
      />
      <button type="button" aria-label={`One more ${name}`} onClick={() => onChange(value + 1)} className="h-10 w-10 text-lg text-forest-deep">
        +
      </button>
    </div>
  );
}

/** /studio/products/[id]/stock */
export function PieceStock({ id }: { id: string }) {
  const [toast, setToast] = useState<string | null>(null);
  const images = ["/studio/beads.jpg", "/studio/waist-beads.jpg", "/studio/hands.jpg"];
  return (
    <PieceFrame id={id}>
      {(piece, data) => (
        <div className="mx-auto max-w-3xl">
          {crumbs(piece, "Stock")}
          <h1 className="mt-2 font-display text-3xl text-forest-deep">How many do you have ready?</h1>
          <p className="mt-1 text-forest/70">Only count pieces that are finished and packed — they ship within 2 days of an order.</p>
          {piece.mode === "order" ? (
            <div className="mt-5 rounded-2xl border border-forest/10 bg-white p-5 text-forest/75">
              This piece is made to order, so there&rsquo;s no stock to count.{" "}
              <button type="button" onClick={() => { data.edit(piece.id, { mode: "stock", colours: piece.colours.map((colour) => ({ ...colour, stock: 0 })) }); setToast("Switched to ready to ship — add your stock"); }} className="font-semibold text-clay">
                Switch to ready to ship
              </button>
            </div>
          ) : (
            <>
              <ul className="mt-5 divide-y divide-forest/10 rounded-2xl border border-forest/10 bg-white">
                {piece.colours.map((colour, index) => {
                  const count = colour.stock ?? 0;
                  return (
                    <li key={colour.name} className="flex flex-wrap items-center gap-4 px-4 py-3">
                      <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                        <Image src={images[index % images.length]} alt="" fill sizes="48px" className="object-cover" />
                      </span>
                      <span className="flex-1 font-medium text-forest-deep">{colour.name}</span>
                      <Stepper
                        name={colour.name}
                        value={count}
                        onChange={(value) => {
                          data.edit(piece.id, { colours: piece.colours.map((item, at) => (at === index ? { ...item, stock: value } : item)) });
                          setToast(`${colour.name} — ${value === 0 ? "sold out" : `${value} in stock`}`);
                        }}
                      />
                      <span className={`w-24 text-sm ${count === 0 || count <= 3 ? "text-clay" : "text-forest/70"}`}>
                        {count === 0 ? (piece.makeWhenOut ? "Made to order" : "Sold out") : count <= 3 ? `Low — ${count} left` : "In stock"}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-3 flex items-center gap-4 rounded-2xl border border-forest/10 bg-white px-5 py-4">
                <Switch
                  checked={Boolean(piece.makeWhenOut)}
                  hideLabel
                  label="When one runs out, take orders to make instead"
                  onChange={(on) => {
                    data.edit(piece.id, { makeWhenOut: on, days: piece.days ?? 5 });
                    setToast(on ? "Saved — buyers can order it to be made when stock runs out" : "Saved — it shows sold out when stock runs out");
                  }}
                />
                <div>
                  <p className="font-medium text-forest-deep">When one runs out, take orders to make instead</p>
                  <p className="text-sm text-forest/60">Buyers see &ldquo;Made to order · {piece.days ?? 5} days&rdquo; instead of &ldquo;Sold out&rdquo;</p>
                </div>
              </div>
            </>
          )}
          <Toast message={toast} onDone={() => setToast(null)} />
        </div>
      )}
    </PieceFrame>
  );
}

/** /studio/products/[id]/sold-out */
export function PieceSoldOut({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [choice, setChoice] = useState<"add" | "order" | "keep">(params.get("choice") === "order" ? "order" : "add");
  const [count, setCount] = useState(8);
  const [days, setDays] = useState(5);
  return (
    <PieceFrame id={id}>
      {(piece, data) => {
        const asked = piece.soldOut?.asked ?? 0;
        function go() {
          if (choice === "add") {
            const first = piece.colours.findIndex((colour) => colour.on);
            data.edit(piece.id, { colours: piece.colours.map((colour, index) => (index === first ? { ...colour, stock: (colour.stock ?? 0) + count } : colour)) });
            router.push(`/studio/products?said=${encodeURIComponent(`${piece.name} is back — ${count} in stock${asked ? `, ${asked} people told` : ""}`)}`);
          } else if (choice === "order") {
            data.edit(piece.id, { makeWhenOut: true, days });
            router.push(`/studio/products?said=${encodeURIComponent(`${piece.name} is now made to order in ${days} days`)}`);
          } else router.push("/studio/products?tab=soldout");
        }
        return (
          <div className="mx-auto max-w-3xl">
            {crumbs(piece)}
            <div className="mt-4 flex items-center gap-5">
              <span className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-sand">
                {piece.photos[0] && <Image src={piece.photos[0]} alt="" fill sizes="96px" className="object-cover" />}
              </span>
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay">
                  {piece.status === "soldout" ? `Sold out · since ${piece.soldOut?.since ?? "today"}` : "Stock"}
                </p>
                <h1 className="font-display text-3xl text-forest-deep">{piece.name}</h1>
                <p className="text-sm text-forest/70">
                  {naira(piece.price)} · {piece.sold} sold{asked ? <> · <strong className="font-semibold text-forest-deep">{asked} people asked to be told when it&rsquo;s back</strong></> : ""}
                </p>
              </div>
            </div>
            <div role="radiogroup" className="mt-5 grid gap-2.5">
              <Radio name="choice" checked={choice === "add"} onChange={() => setChoice("add")} title="Add stock" sub="I've made more — they'll be told straight away" />
              <Radio name="choice" checked={choice === "order"} onChange={() => setChoice("order")} title="Make it to order" sub="Buyers can order now; you make each one in a few days" />
              <Radio name="choice" checked={choice === "keep"} onChange={() => setChoice("keep")} title="Keep it sold out" sub="It stays on your shop with “Sold out” and a notify button" />
            </div>
            {choice === "add" && (
              <div className="mt-4">
                <p className={label}>How many?</p>
                <div className="mt-1.5 w-fit">
                  <Stepper name={piece.name} value={count} onChange={setCount} />
                </div>
              </div>
            )}
            {choice === "order" && (
              <div className="mt-4">
                <p className={label}>Days to make one</p>
                <div className="mt-1.5 w-fit">
                  <Stepper name="days" value={days} onChange={(value) => setDays(Math.max(1, value))} />
                </div>
              </div>
            )}
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={go} disabled={choice === "add" && count === 0} className={btn.primary}>
                {choice === "add" ? `Add ${count}${asked ? ` and tell ${asked} people` : ""}` : choice === "order" ? `Make to order in ${days} days` : "Keep it sold out"}
              </button>
              <button type="button" onClick={() => router.back()} className={btn.ghost}>
                Cancel
              </button>
            </div>
          </div>
        );
      }}
    </PieceFrame>
  );
}

const iso = (date: Date) => date.toISOString().slice(0, 10);
const nice = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

/** /studio/products/[id]/pause */
export function PiecePause({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [reason, setReason] = useState(PAUSE_REASONS.find((item) => item.toLowerCase().includes(params.get("reason") ?? "materials")) ?? PAUSE_REASONS[0]);
  const [auto, setAuto] = useState(true);
  const [until, setUntil] = useState(iso(new Date(Date.now() + 10 * 86400000)));
  const [changing, setChanging] = useState(false);
  return (
    <PieceFrame id={id}>
      {(piece, data) => {
        if (piece.status === "paused")
          return (
            <div className="mx-auto max-w-3xl">
              {crumbs(piece, "Pause")}
              <p className="mt-6 text-forest/75">{piece.name} is already paused.</p>
              <button type="button" onClick={() => { data.edit(piece.id, { status: "live", paused: undefined }); router.push(`/studio/products?said=${encodeURIComponent(`${piece.name} is live again`)}`); }} className={`${btn.dark} mt-4`}>
                Resume it
              </button>
            </div>
          );
        return (
          <div className="mx-auto max-w-3xl">
            {crumbs(piece, "Pause")}
            <h1 className="mt-2 font-display text-3xl text-forest-deep">Pause this piece?</h1>
            <p className="mt-1 text-forest/70">
              It disappears from search and your shop, but keeps its reviews, saves and place. Nobody is told unless you bring it back.
            </p>
            <p className={`${label} mt-5`}>Why? Only you see this</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAUSE_REASONS.map((item) => (
                <button key={item} type="button" aria-pressed={reason === item} onClick={() => setReason(item)} className={`rounded-full px-4 py-2 text-sm font-medium ${reason === item ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest hover:border-forest/50"}`}>
                  {item}
                </button>
              ))}
            </div>
            <div className="mt-4 rounded-2xl border border-forest/10 bg-white px-5 py-4">
              <div className="flex flex-wrap items-center gap-4">
                <Switch checked={auto} onChange={setAuto} hideLabel label="Bring it back automatically" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-forest-deep">Bring it back automatically</p>
                  <p className="text-sm text-forest/60">
                    {auto ? `On ${nice(until)}${piece.saves ? ` — ${piece.saves} savers are told it's back` : ""}` : "It stays paused until you resume it"}
                  </p>
                </div>
                {auto && (
                  <button type="button" onClick={() => setChanging((value) => !value)} className="text-sm font-semibold text-forest-deep hover:text-clay">
                    Change date
                  </button>
                )}
              </div>
              {auto && changing && (
                <input type="date" value={until} min={iso(new Date(Date.now() + 86400000))} onChange={(event) => setUntil(event.target.value)} aria-label="Bring it back on" className="mt-3 rounded-xl border-2 border-forest/10 px-4 py-2.5 outline-none focus:border-forest" />
              )}
            </div>
            {piece.openOrders.length > 0 && (
              <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/50 px-5 py-3 text-sm text-forest/80">
                You have <strong className="font-semibold text-forest-deep">{piece.openOrders.length} open {piece.openOrders.length === 1 ? "order" : "orders"}</strong> for this piece (
                {piece.openOrders.map((order) => `${order.buyer.split(" ")[0]}, ${order.status.split(" · ")[1] ?? order.status}`).join("; ")}). Pausing doesn&rsquo;t affect {piece.openOrders.length === 1 ? "it" : "them"}.
              </p>
            )}
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  data.edit(piece.id, {
                    status: "paused",
                    paused: { reason, on: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }), ...(auto ? { until: nice(until), untilISO: until } : {}) },
                  });
                  router.push(`/studio/products?tab=paused&said=${encodeURIComponent(`${piece.name} paused`)}`);
                }}
                className={btn.dark}
              >
                Pause it
              </button>
              <button type="button" onClick={() => router.back()} className={btn.ghost}>
                Cancel
              </button>
            </div>
          </div>
        );
      }}
    </PieceFrame>
  );
}

/** /studio/products/[id]/delete */
export function PieceDelete({ id }: { id: string }) {
  const router = useRouter();
  return (
    <PieceFrame id={id}>
      {(piece, data) => {
        const base = `/studio/products/${piece.id}`;
        if (piece.openOrders.length)
          return (
            <div className="mx-auto max-w-3xl">
              {crumbs(piece, "Delete")}
              <h1 className="mt-2 font-display text-3xl text-forest-deep">This piece can&rsquo;t be deleted yet</h1>
              <p className="mt-1 text-forest/70">Someone is waiting for it. Once the order is complete, you can delete it.</p>
              <ul className="mt-5 space-y-2">
                {piece.openOrders.map((order) => (
                  <li key={order.id} className="flex items-center gap-4 rounded-2xl border border-forest/10 bg-white px-4 py-3">
                    <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                      {piece.photos[0] && <Image src={piece.photos[0]} alt="" fill sizes="48px" className="object-cover" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-forest-deep">
                        {order.buyer} · {order.id}
                      </p>
                      <p className="text-sm text-forest/65">{order.status}</p>
                    </div>
                    <Link href={`/studio/orders/${order.id}`} className="text-sm font-semibold text-forest-deep hover:text-clay">
                      Open order
                    </Link>
                  </li>
                ))}
              </ul>
              {piece.status === "live" && (
                <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/50 px-5 py-3 text-sm text-forest/80">
                  Want nobody else to order it? <strong className="font-semibold text-forest-deep">Pause it</strong> — it disappears straight away and the open order carries on.
                </p>
              )}
              <div className="mt-5 flex gap-3">
                {piece.status === "live" && (
                  <Link href={`${base}/pause`} className={btn.dark}>
                    Pause it instead
                  </Link>
                )}
                <button type="button" onClick={() => router.back()} className={btn.ghost}>
                  Go back
                </button>
              </div>
            </div>
          );
        return (
          <div className="mx-auto max-w-3xl">
            {crumbs(piece, "Delete")}
            <div className="mt-4 flex items-center gap-5">
              <span className="relative block h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-sand">
                {piece.photos[0] && <Image src={piece.photos[0]} alt="" fill sizes="96px" className="object-cover" />}
              </span>
              <div>
                <h1 className="font-display text-3xl text-forest-deep">Delete {piece.name || "this draft"}?</h1>
                <p className="text-sm text-forest/70">
                  No open orders · {piece.sold} sold · {piece.saves} people saved it
                </p>
              </div>
            </div>
            <ul className="mt-5 list-inside list-disc space-y-1.5 rounded-2xl border border-forest/10 bg-white px-5 py-4 text-sm text-forest/80">
              <li>It leaves your shop and search straight away</li>
              {piece.saves > 0 && <li>The {piece.saves} saves are removed — those buyers aren&rsquo;t told</li>}
              {piece.reviews > 0 && (
                <li>
                  <strong className="font-semibold text-forest-deep">Its {piece.reviews} reviews stay</strong> on your shop&rsquo;s overall rating
                </li>
              )}
              {piece.sold > 0 && <li>Past orders and payouts are kept for your records</li>}
              <li>
                You can restore it from Deleted for <strong className="font-semibold text-forest-deep">30 days</strong>
              </li>
            </ul>
            {(piece.status === "live" || piece.status === "soldout") && (
              <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/50 px-5 py-3 text-sm text-forest/80">
                Thinking of bringing it back later? Pausing keeps the saves and its place in search.
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  const back = tabOf(piece);
                  data.remove(piece.id);
                  router.push(`${back}${back.includes("?") ? "&" : "?"}said=${encodeURIComponent(`${piece.name || "Draft"} deleted`)}&undo=${piece.id}`);
                }}
                className="rounded-full border border-clay/40 bg-clay-wash px-5 py-3 font-semibold text-clay-deep hover:bg-clay-wash/70"
              >
                Delete
              </button>
              {(piece.status === "live" || piece.status === "soldout") && (
                <Link href={`${base}/pause`} className={btn.ghost}>
                  Pause instead
                </Link>
              )}
              <button type="button" onClick={() => router.back()} className={btn.ghost}>
                Cancel
              </button>
            </div>
          </div>
        );
      }}
    </PieceFrame>
  );
}
