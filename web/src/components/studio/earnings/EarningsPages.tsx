"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import StudioShell from "@/components/studio/StudioShell";
import { Crumbs } from "@/components/studio/orders/parts";
import { naira, useEarnings } from "@/components/studio/earnings/Earnings";
import { CATEGORIES, RATE_TODAY } from "@/data/studio-earnings";

const label = "font-mono text-[11px] font-bold uppercase tracking-[0.15em]";

function useGate() {
  const router = useRouter();
  const data = useEarnings();
  useEffect(() => {
    if (data.ready && !data.user) router.replace("/studio/login?next=/studio/earnings");
  }, [data.ready, data.user, router]);
  return data;
}

function Row({ name, sub, value, muted = false }: { name: string; sub?: string; value: string; muted?: boolean }) {
  return (
    <div className="flex justify-between gap-6 py-2">
      <div>
        <p className={muted ? "text-forest/70" : "text-forest-deep"}>{name}</p>
        {sub && <p className="text-xs text-forest/55">{sub}</p>}
      </div>
      <p className={`text-right ${muted ? "text-forest/80" : "text-forest-deep"}`}>{value}</p>
    </div>
  );
}

/** /studio/earnings/[id]: one payout, refund or adjustment. */
export function EntryPage({ id }: { id: string }) {
  const { ready, ledger, orders, bankLabel } = useGate();
  const entry = ledger.find((item) => item.id === id);
  const bank = bankLabel ?? "your bank";
  if (!ready) return <StudioShell>{null}</StudioShell>;
  if (!entry)
    return (
      <StudioShell>
        <div className="mx-auto max-w-2xl rounded-2xl border border-forest/10 bg-white p-8">
          <h1 className="font-display text-2xl text-forest-deep">Nothing called {id} in your earnings</h1>
          <Link href="/studio/earnings?tab=all" className="mt-4 inline-block font-semibold text-clay">
            See all money in and out
          </Link>
        </div>
      </StudioShell>
    );
  const order = orders.find((item) => item.id === entry.order);
  const card = "rounded-2xl border border-forest/10 bg-white p-6";

  let body;
  let aside;
  if (entry.refundCase) {
    const refund = entry.refundCase;
    body = (
      <section className={card}>
        <p className={`${label} text-clay`}>
          Partial refund · case {refund.id} closed {refund.closed}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-forest-deep">{refund.piece}</h1>
        <p className="text-sm text-forest/65">
          {entry.order} · Tolu Ade, Lagos · &ldquo;{refund.quote}&rdquo;
        </p>
        <div className="mt-4">
          <Row name="Tolu paid" value={naira(refund.buyerPaid)} />
          <Row name="You agreed" value={refund.agreed} muted />
          <Row name="Refunded to Tolu" value={naira(Math.abs(entry.amount))} />
        </div>
        <div className="mt-2 flex items-baseline justify-between border-t-2 border-forest pt-4">
          <span className="font-semibold text-forest-deep">Taken from your next payout</span>
          <span className="font-display text-3xl text-forest-deep">{naira(entry.amount)}</span>
        </div>
        <p className="mt-2 text-sm text-forest/60">
          The rest of this order — {naira(refund.restPaid)} — was paid to you on {refund.restOn}.
        </p>
      </section>
    );
    aside = (
      <>
        <Link href={`/studio/orders/${entry.order}`} className="rounded-full border border-forest/20 bg-white px-5 py-3 text-center font-semibold text-forest-deep hover:border-forest/50">
          Open the case
        </Link>
        <p className="rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
          Refunds only come from the order they&rsquo;re for. If a payout is too small to cover one, the rest comes from your next payout — never from your bank.
        </p>
      </>
    );
  } else if (entry.kind === "adjustment") {
    body = (
      <section className={card}>
        <p className={`${label} text-forest/55`}>Adjustment · {entry.day}</p>
        <h1 className="mt-1 text-2xl font-semibold text-forest-deep">{entry.title}</h1>
        <p className="text-sm text-forest/65">{entry.line}</p>
        <div className="mt-4 flex items-baseline justify-between border-t-2 border-forest pt-4">
          <span className="font-semibold text-forest-deep">{entry.amount < 0 ? "Taken from your payout" : "Added to your next payout"}</span>
          <span className="font-display text-3xl text-forest-deep">{entry.amount < 0 ? naira(entry.amount) : `+${naira(entry.amount)}`}</span>
        </div>
      </section>
    );
    aside = (
      <p className="rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
        Couriers reweigh parcels at the hub. When it&rsquo;s lighter than booked, the difference comes back to you; when a parcel has to be re-sent because of a wrong address, it&rsquo;s taken from that order&rsquo;s payout.
      </p>
    );
  } else {
    const gross = entry.gross ?? 0;
    const abroad = entry.abroad;
    body = (
      <section className={card}>
        <div className="flex items-center gap-4">
          {entry.image && (
            <span className="relative block h-20 w-20 shrink-0 overflow-hidden rounded-xl">
              <Image src={entry.image} alt="" fill sizes="80px" className="object-cover" />
            </span>
          )}
          <div>
            <h1 className="text-2xl font-semibold text-forest-deep">{entry.title}</h1>
            <p className="text-sm text-forest/65">
              {entry.order ?? entry.id} · {order ? `${order.buyer.name}, ${order.buyer.city}` : entry.line.split(" · ").slice(1).join(", ")}
              {entry.confirmed ? ` · confirmed ${entry.confirmed}` : ""}
            </p>
          </div>
        </div>
        <div className="mt-4">
          {abroad ? (
            <>
              <Row name="Buyer paid" sub={`Includes £${abroad.dutyGBP} import duty, paid by FITS to UK customs`} value={`£${abroad.paidGBP.toFixed(2)}`} />
              <Row
                name="Converted to naira"
                sub={`£${abroad.paidGBP - abroad.dutyGBP} at ₦${abroad.rate.toLocaleString("en-NG")} on ${abroad.paidOn}, the day the buyer paid`}
                value={naira(gross)}
              />
            </>
          ) : (
            <Row name="Buyer paid" value={naira(gross)} />
          )}
          <Row name="FITS commission · jewellery 8%" value={naira(-Math.round(gross * 0.08))} />
          <Row name={`Courier · ${entry.courier ?? "GIG Logistics"}`} value="Paid by buyer" muted />
        </div>
        <div className="mt-2 flex items-baseline justify-between border-t-2 border-forest pt-4">
          <span className="font-semibold text-forest-deep">Paid to you</span>
          <span className="font-display text-3xl text-forest-deep">{naira(entry.amount)}</span>
        </div>
        <p className={`mt-2 text-sm ${entry.status === "paying" ? "text-clay-soft" : "text-forest/70"}`}>
          {entry.status === "paying" ? `● Paying today to ${bank}` : `✓ Paid to ${bank} on ${entry.day}`}
        </p>
      </section>
    );
    aside = (
      <>
        <button type="button" onClick={() => window.print()} className="rounded-full bg-forest-deep px-5 py-3 font-semibold text-cream">
          Download receipt
        </button>
        {order && (
          <Link href={`/studio/orders/${order.id}`} className="rounded-full border border-forest/20 bg-white px-5 py-3 text-center font-semibold text-forest-deep hover:border-forest/50">
            Open the order
          </Link>
        )}
        {abroad && (
          <p className="rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
            The exchange rate is fixed on the day the buyer pays, so it can&rsquo;t change while you make the piece.
          </p>
        )}
      </>
    );
  }

  return (
    <StudioShell>
      <div className="mx-auto max-w-[80rem]">
        <div className="print-hide">
          <Crumbs items={[{ label: "Earnings", href: "/studio/earnings?tab=all" }, { label: entry.title }]} />
        </div>
        <div className="mt-3 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_22rem]">
          <div className="min-w-0">{body}</div>
          <div className="print-hide grid content-start gap-3">{aside}</div>
        </div>
      </div>
    </StudioShell>
  );
}

/** /studio/earnings/statement/[month]: printable, without the studio around it. */
export function StatementPage({ month }: { month: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const { ready, months, bankLabel, name, shop } = useGate();
  const item = months.find((entry) => entry.key === month);
  useEffect(() => {
    if (ready && item && params.get("print") === "1") window.setTimeout(() => window.print(), 400);
  }, [ready, item, params]);
  const last = item ? new Date(Number(item.key.slice(0, 4)), Number(item.key.slice(5)), 0).getDate() : 30;
  const monthName = item?.label.split(" ")[0] ?? "";
  return (
    <div className="min-h-screen bg-[#D4CABB] print:bg-white">
      <div className="print-hide sticky top-0 z-10 flex items-center justify-between bg-forest-deep px-5 py-3 text-cream">
        <p className="text-sm font-semibold">Statement · {item?.label ?? month}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => window.print()} disabled={!item} className="rounded-full bg-clay px-4 py-1.5 text-sm font-semibold hover:bg-clay-deep">
            Download PDF
          </button>
          <button type="button" onClick={() => router.push("/studio/earnings?tab=statements")} className="rounded-full border border-cream/40 px-4 py-1.5 text-sm font-semibold">
            Close
          </button>
        </div>
      </div>
      <div className="px-4 py-8 print:p-0">
        {!ready ? null : !item ? (
          <p className="mx-auto max-w-xl rounded-2xl bg-white p-6 text-center text-forest/70">There&rsquo;s no statement for that month.</p>
        ) : item.open ? (
          <p className="mx-auto max-w-xl rounded-2xl bg-white p-6 text-center text-forest/70">{item.label} is still in progress — its statement is ready on 1 Dec.</p>
        ) : (
          <article className="mx-auto min-h-[60rem] w-full max-w-[44rem] bg-white p-8 text-forest-deep shadow-sm print:shadow-none sm:p-12">
            <div className="flex items-start justify-between">
              <span className="inline-flex rounded-lg bg-forest-deep px-2.5 py-1.5">
                <Image src="/logo.png" alt="FITS" width={68} height={32} className="h-6 w-auto" />
              </span>
              <div className="text-right">
                <p className="font-display text-2xl">{item.label}</p>
                <p className="text-sm text-forest/65">
                  {shop?.name ?? "Your shop"} · {name || "—"}
                </p>
              </div>
            </div>
            <div className="mt-8">
              <Row name={`Sales — ${item.orders} orders`} value={naira(item.sales)} />
              <Row name="of which buyers abroad" sub="Converted on the day each buyer paid" value={naira(item.abroad)} muted />
              <Row name="FITS commission" sub="8% jewellery" value={naira(-item.commission)} />
              <Row name="Refunds and adjustments" sub={item.adjustmentsNote} value={item.adjustments ? naira(item.adjustments) : "₦0"} />
            </div>
            <div className="mt-2 flex items-baseline justify-between border-t-2 border-forest pt-4">
              <span className="font-semibold">Paid to you</span>
              <span className="font-display text-3xl">{naira(item.paid)}</span>
            </div>
            <p className={`${label} mt-6 text-forest/55`}>Paid into</p>
            <p className="mt-1">
              {bankLabel ?? "Your bank"} · {item.payouts} payouts · 1–{last} {monthName}
            </p>
            <p className="mt-6 text-xs leading-relaxed text-forest/55">
              FITS doesn&rsquo;t deduct tax. Keep this for your own records and annual return. Statement ID ST-{item.key}-0441.
            </p>
          </article>
        )}
      </div>
    </div>
  );
}

/** /studio/earnings/fees */
export function FeesPage() {
  useGate();
  const [price, setPrice] = useState(84000);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]["id"]>("jewellery");
  const [abroad, setAbroad] = useState(true);
  const rate = CATEGORIES.find((item) => item.id === category)!.rate;
  const commission = Math.round(price * rate);
  return (
    <StudioShell>
      <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0">
          <Crumbs items={[{ label: "Earnings", href: "/studio/earnings" }, { label: "How fees work" }]} />
          <h1 className="mt-2 font-display text-3xl text-forest-deep sm:text-4xl">One fee, only when you sell</h1>
          <p className="mt-1 text-forest/70">No listing fee, no monthly fee, no payout fee. FITS takes a commission on each sale, set by category.</p>
          <section className="mt-5 rounded-2xl border border-forest/10 bg-white p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-forest-deep">Work out what you keep</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className={`${label} text-forest/55`}>Your price</span>
                <input
                  inputMode="numeric"
                  value={price ? naira(price) : ""}
                  placeholder="₦0"
                  onChange={(event) => setPrice(Number(event.target.value.replace(/\D/g, "")) || 0)}
                  className="mt-1.5 w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 text-lg text-forest-deep outline-none focus:border-forest-deep"
                />
              </label>
              <label className="block">
                <span className={`${label} text-forest/55`}>Category</span>
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value as typeof category)}
                  className="mt-1.5 w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3.5 text-forest-deep outline-none focus:border-forest-deep"
                >
                  {CATEGORIES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label.split(",")[0].replace(" and clothing", "")} · {Math.round(item.rate * 100)}%
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <span className={`${label} text-forest/55`}>Buyer is in</span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {[
                    [false, "Nigeria"],
                    [true, "Abroad"],
                  ].map(([value, text]) => (
                    <button
                      key={String(text)}
                      type="button"
                      aria-pressed={abroad === value}
                      onClick={() => setAbroad(value as boolean)}
                      className={`rounded-xl py-3.5 font-semibold ${abroad === value ? "bg-forest-deep text-cream" : "border-2 border-forest/10 bg-white text-forest-deep"}`}
                    >
                      {text}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-5">
              <Row
                name="Buyer sees"
                sub={abroad ? "Converted at today's rate; delivery and duty are added on top, paid by the buyer" : "Delivery is added on top, paid by the buyer"}
                value={abroad ? `£${Math.round(price / RATE_TODAY)} + delivery and duty` : `${naira(price)} + delivery`}
              />
              <Row name="Your price" value={naira(price)} />
              <Row name={`FITS commission · ${Math.round(rate * 100)}%`} value={naira(-commission)} />
              <Row name="Courier, duty, card fees" sub="Paid by the buyer or absorbed by FITS" value="₦0" muted />
            </div>
            <div className="mt-2 flex items-baseline justify-between border-t-2 border-forest pt-4">
              <span className="font-semibold text-forest-deep">You keep</span>
              <span className="font-display text-3xl text-forest-deep">{naira(price - commission)}</span>
            </div>
          </section>
        </div>
        <div className="grid content-start gap-4">
          <section className="overflow-hidden rounded-2xl border border-forest/10 bg-white">
            <p className={`${label} px-5 pt-5 text-forest/55`}>Commission by category</p>
            <ul className="mt-3 divide-y divide-forest/10">
              {CATEGORIES.map((item) => (
                <li key={item.id} className={`flex items-center justify-between gap-4 px-5 py-3 ${item.id === "jewellery" ? "bg-sage/50" : ""}`}>
                  <span className="text-forest-deep">
                    {item.label}
                    {item.id === "jewellery" && <span className={`${label} ml-2 text-forest/60`}>your shop</span>}
                  </span>
                  <span className="font-semibold text-forest-deep">{Math.round(item.rate * 100)}%</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border border-forest/10 bg-white p-5">
            <p className={`${label} text-forest/55`}>You never pay</p>
            <ul className="mt-2 space-y-1 text-sm text-forest-deep">
              <li>✓ Listing or monthly fees</li>
              <li>✓ Couriers — the buyer pays, FITS books</li>
              <li>✓ Import duty — prepaid by buyers abroad</li>
              <li>✓ Card, transfer and payout fees</li>
            </ul>
          </section>
          <p className="rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
            <strong className="font-semibold text-forest-deep">The one thing that can cost you:</strong> a refund on a problem case decided for the buyer, taken from that order only.
          </p>
        </div>
      </div>
    </StudioShell>
  );
}
