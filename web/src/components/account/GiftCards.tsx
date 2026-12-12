"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { cardName } from "@/components/account/Payments";
import { useAccount } from "@/components/account/useAccount";
import { useShopper, type GiftCardDesign, type SentGiftCard } from "@/components/marketplace/ShopperProvider";
import { Action, Card, Eyebrow, Facts } from "@/components/orders/ui";
import { formatAmount, getMarket } from "@/data/markets";
import { isExpired, giftCode } from "@/lib/account";
import { useToday } from "@/lib/delivery";

const GBP = getMarket("GB");
const AMOUNTS = [15, 25, 50, 100];
const DESIGNS: { key: GiftCardDesign; label: string; tone: string }[] = [
  { key: "forest", label: "Forest", tone: "bg-gradient-to-br from-forest to-forest-deep" },
  { key: "clay", label: "Clay", tone: "bg-gradient-to-br from-clay-deep to-clay-soft" },
  { key: "adire", label: "Adire", tone: "bg-[#6E2434]" },
];

function GiftPreview({ design, name, amount, className = "" }: { design: GiftCardDesign; name: string; amount: number; className?: string }) {
  const tone = DESIGNS.find((item) => item.key === design)?.tone ?? DESIGNS[0].tone;
  return (
    <div className={`relative flex aspect-[1.6] flex-col justify-between overflow-hidden rounded-3xl p-7 text-cream ${tone} ${className}`}>
      <span aria-hidden className="absolute -right-12 -top-16 h-56 w-56 rounded-full bg-cream/15" />
      <p className="relative font-display text-2xl">FITS</p>
      <div className="relative">
        <p className="text-cream/80">A gift for {name.trim().split(/\s+/)[0] || "someone"}</p>
        <p className="font-display text-5xl">{amount ? formatAmount(amount, GBP) : "£—"}</p>
      </div>
    </div>
  );
}

function dateInput(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function BuyGiftCard() {
  const router = useRouter();
  const today = useToday();
  const { ready, user, cards, update } = useAccount();
  const [amount, setAmount] = useState(50);
  const [other, setOther] = useState("");
  const [custom, setCustom] = useState(false);
  const [design, setDesign] = useState<GiftCardDesign>("forest");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [later, setLater] = useState(false);
  const [date, setDate] = useState("");
  const [tried, setTried] = useState(false);
  const [paying, setPaying] = useState(false);

  const value = custom ? Number(other) || 0 : amount;
  const card = today ? cards.find((item) => item.isDefault && !isExpired(item.expiry, today)) ?? cards.find((item) => !isExpired(item.expiry, today)) : undefined;
  const tomorrow = today ? new Date(today.getTime() + 86_400_000) : null;
  const errors = {
    amount: value < 5 || value > 500 ? "Choose an amount from £5 to £500." : undefined,
    name: name.trim() ? undefined : "Add their name for the card.",
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? undefined : "Add the email the gift card goes to.",
    date: later && !date ? "Pick the day it should arrive." : undefined,
  };
  const valid = !Object.values(errors).some(Boolean);
  const show = (key: keyof typeof errors) => (tried ? errors[key] : undefined);

  function pay() {
    setTried(true);
    if (!valid || !card) return;
    setPaying(true);
    const sendAt = later && date ? new Date(`${date}T09:00:00`) : new Date();
    const gift: SentGiftCard = {
      id: `gift-${Date.now().toString(36)}`,
      code: giftCode(),
      amountGBP: value,
      design,
      toName: name.trim(),
      toEmail: email.trim(),
      message: message.trim(),
      sendAt: sendAt.toISOString(),
      boughtAt: new Date().toISOString(),
      paidWith: cardName(card),
    };
    // Stand-in for the card payment going through.
    window.setTimeout(() => {
      update((current) => ({ ...current, giftsSent: [gift, ...(current.giftsSent ?? [])] }));
      router.push(`/gift-cards/sent?id=${gift.id}`);
    }, 1200);
  }

  const label = "font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/60";
  const input = (bad?: string) =>
    `mt-2 h-14 w-full rounded-xl border bg-white px-5 text-lg text-forest outline-none focus:border-2 focus:border-forest ${bad ? "border-2 border-clay" : "border-forest/15"}`;
  const err = (text?: string) => text && <span className="mt-1.5 block text-sm text-clay-deep">{text}</span>;

  return (
    <main className="mx-auto grid w-full max-w-[90rem] items-start gap-10 px-6 pb-24 pt-9 lg:grid-cols-[minmax(0,1fr)_28rem]">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          pay();
        }}
      >
        <h1 className="font-display text-4xl text-forest sm:text-5xl">Give a FITS gift card</h1>
        <p className="mt-3 max-w-2xl text-lg text-forest/70">
          They choose from over 1,200 handmade pieces. Works in pounds, dollars or naira, and never expires.
        </p>

        <fieldset className="mt-7">
          <legend className={label}>Amount</legend>
          <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
            {AMOUNTS.map((item) => {
              const active = !custom && amount === item;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setAmount(item);
                    setCustom(false);
                  }}
                  className={`h-16 rounded-2xl font-display text-xl transition-colors ${active ? "bg-forest text-cream" : "border border-forest/15 bg-white text-forest hover:border-forest/40"}`}
                >
                  £{item}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={custom}
              onClick={() => setCustom(true)}
              className={`h-16 rounded-2xl font-display text-xl transition-colors ${custom ? "bg-forest text-cream" : "border border-forest/15 bg-white text-forest hover:border-forest/40"}`}
            >
              Other
            </button>
          </div>
          {custom && (
            <label className="mt-3 block max-w-xs">
              <span className="sr-only">Amount in pounds</span>
              <span className="relative block">
                <span className="pointer-events-none absolute left-5 top-1/2 mt-1 -translate-y-1/2 text-lg text-forest/60">£</span>
                <input autoFocus inputMode="numeric" value={other} onChange={(event) => setOther(event.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="5–500" className={`${input(show("amount"))} pl-9`} />
              </span>
            </label>
          )}
          {err(show("amount"))}
        </fieldset>

        <fieldset className="mt-7">
          <legend className={label}>Design</legend>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {DESIGNS.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={design === item.key}
                aria-label={`${item.label} design`}
                onClick={() => setDesign(item.key)}
                className={`flex h-28 items-end rounded-2xl p-4 font-display text-lg text-cream transition-shadow ${item.tone} ${
                  design === item.key ? "ring-4 ring-clay ring-offset-2 ring-offset-cream" : ""
                }`}
              >
                FITS
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-7 grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={label}>Their name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} className={input(show("name"))} />
            {err(show("name"))}
          </label>
          <label className="block">
            <span className={label}>Their email</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className={input(show("email"))} />
            {err(show("email"))}
          </label>
        </div>
        <label className="mt-5 block">
          <span className={label}>A message — optional</span>
          <input value={message} onChange={(event) => setMessage(event.target.value.slice(0, 200))} placeholder="Happy anniversary — pick something from home." className={input()} />
        </label>

        <fieldset className="mt-7">
          <legend className={label}>Send it</legend>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" aria-pressed={!later} onClick={() => setLater(false)} className={`h-12 rounded-full px-6 font-medium ${!later ? "bg-forest text-cream" : "border border-forest/20 bg-white text-forest"}`}>
              Now
            </button>
            <button type="button" aria-pressed={later} onClick={() => setLater(true)} className={`h-12 rounded-full px-6 font-medium ${later ? "bg-forest text-cream" : "border border-forest/20 bg-white text-forest"}`}>
              On a date{later && date ? ` — ${new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}
            </button>
            {later && tomorrow && (
              <label>
                <span className="sr-only">Date to send</span>
                <input type="date" value={date} min={dateInput(tomorrow)} onChange={(event) => setDate(event.target.value)} className="h-12 rounded-xl border border-forest/20 bg-white px-4 text-forest outline-none focus:border-forest" />
              </label>
            )}
          </div>
          {err(show("date"))}
        </fieldset>
      </form>

      <div className="space-y-5 lg:sticky lg:top-6">
        <GiftPreview design={design} name={name} amount={value} />
        <Card>
          <Facts
            rows={[
              { label: "Gift card", value: formatAmount(value, GBP, { cents: true }) },
              { label: "Fee", value: "£0.00" },
            ]}
          />
          <div className="mt-4 flex items-baseline justify-between border-t border-forest/10 pt-4">
            <span className="text-xl font-semibold text-forest">Total</span>
            <span className="font-display text-2xl text-forest">{formatAmount(value, GBP, { cents: true })}</span>
          </div>
          {!ready ? null : !user ? (
            <Action href="/login?next=/gift-cards" className="mt-5 w-full">
              Log in to buy
            </Action>
          ) : card ? (
            <>
              <Action onClick={pay} disabled={paying} className="mt-5 w-full">
                {paying ? "Paying…" : `Pay ${formatAmount(value, GBP)}`}
              </Action>
              <p className="mt-3 text-center text-sm text-forest/60">
                Paid with your saved {cardName(card)} ·{" "}
                <Link href="/account/payments" className="underline hover:text-forest">
                  change
                </Link>
              </p>
            </>
          ) : (
            <>
              <Action href="/account/payments/add" className="mt-5 w-full">
                Add a card to pay
              </Action>
              <p className="mt-3 text-center text-sm text-forest/60">Gift cards are paid with a saved card.</p>
            </>
          )}
          {tried && !valid && (
            <p role="alert" className="mt-3 text-center text-sm text-clay-deep">
              Fill in the highlighted details first.
            </p>
          )}
        </Card>
      </div>
    </main>
  );
}

export function GiftCardSent({ id }: { id?: string }) {
  const { ready, account, user, update } = useAccount();
  const shopper = useShopper();
  const [changing, setChanging] = useState(false);
  const [date, setDate] = useState("");
  const gift = account.giftsSent?.find((item) => item.id === id);

  if (!ready) return <main className="min-h-[60vh]" />;
  if (!gift) {
    return (
      <main className="mx-auto w-full max-w-3xl px-6 pb-24 pt-16 text-center">
        <h1 className="font-display text-4xl text-forest">We can&rsquo;t find that gift card</h1>
        <p className="mt-3 text-lg text-forest/70">It may have been bought on another device.</p>
        <Action href="/gift-cards" className="mt-6">
          Buy a gift card
        </Action>
      </main>
    );
  }

  const sendAt = new Date(gift.sendAt);
  const scheduled = sendAt.getTime() > Date.now() + 60_000;
  const first = gift.toName.split(/\s+/)[0];
  const when = sendAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const buyer = user?.email ?? "";
  const from = shopper.addresses.find((address) => address.isDefault)?.name.split(" ")[0];

  return (
    <main className="mx-auto grid w-full max-w-[90rem] items-start gap-10 px-6 pb-24 pt-14 lg:grid-cols-[minmax(0,1fr)_32rem]">
      <div>
        <span aria-hidden className="flex h-16 w-16 items-center justify-center rounded-full bg-sage text-2xl text-forest">
          ✓
        </span>
        <h1 className="mt-6 font-display text-4xl text-forest sm:text-5xl">
          {scheduled ? "Your gift card is scheduled" : "Your gift card is on its way"}
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-forest/75">
          {scheduled ? (
            <>
              {first} will get an email at <strong className="font-semibold text-forest">9am on {when}</strong> with your message
              and a code.
            </>
          ) : (
            <>{first} will get an email in the next few minutes with your message and a code.</>
          )}{" "}
          We&rsquo;ll let you know when {first} opens it.
        </p>
        <Card className="mt-6 max-w-2xl">
          <Facts
            rows={[
              { label: "To", value: gift.toEmail },
              { label: "Amount", value: formatAmount(gift.amountGBP, GBP, { cents: true }) },
              { label: "Paid with", value: gift.paidWith },
              ...(buyer ? [{ label: "Receipt sent to", value: buyer }] : []),
            ]}
          />
        </Card>
        {changing ? (
          <form
            className="mt-6 flex flex-wrap items-center gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!date) return;
              update((current) => ({
                ...current,
                giftsSent: (current.giftsSent ?? []).map((item) =>
                  item.id === gift.id ? { ...item, sendAt: new Date(`${date}T09:00:00`).toISOString() } : item,
                ),
              }));
              setChanging(false);
            }}
          >
            <label>
              <span className="sr-only">New date</span>
              <input
                type="date"
                autoFocus
                value={date}
                min={dateInput(new Date(Date.now() + 86_400_000))}
                onChange={(event) => setDate(event.target.value)}
                className="h-12 rounded-xl border border-forest/20 bg-white px-4 text-forest outline-none focus:border-forest"
              />
            </label>
            <Action type="submit" variant="dark" disabled={!date}>
              Save date
            </Action>
            <Action variant="secondary" onClick={() => setChanging(false)}>
              Cancel
            </Action>
          </form>
        ) : (
          <div className="mt-6 flex flex-wrap gap-3">
            <Action href="/shop">Keep shopping</Action>
            {scheduled && (
              <Action variant="secondary" onClick={() => setChanging(true)}>
                Change the date
              </Action>
            )}
          </div>
        )}
        {scheduled && <p className="mt-3 text-forest/55">You can change the date or the email until it&rsquo;s sent.</p>}
      </div>
      <div>
        <Eyebrow>What {first} will see</Eyebrow>
        <GiftPreview design={gift.design} name={gift.toName} amount={gift.amountGBP} className="mt-3" />
        {gift.message && (
          <Card className="mt-4">
            <p className="text-lg text-forest">&ldquo;{gift.message}&rdquo;</p>
            <p className="mt-2 text-forest/60">— {from ?? "you"}</p>
          </Card>
        )}
      </div>
    </main>
  );
}
