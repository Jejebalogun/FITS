"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useAccount } from "@/components/account/useAccount";
import type { SavedCard } from "@/components/marketplace/ShopperProvider";
import { AccountFrame, PageTitle } from "@/components/orders/ParcelPage";
import { Action, Card, Eyebrow, Switch, Toast } from "@/components/orders/ui";
import { formatAmount, getMarket } from "@/data/markets";
import { BRAND_NAME, BRAND_SHORT, DEMO_GIFT_CODE, isExpired, issuerOf } from "@/lib/account";
import {
  DECLINE_CARD,
  cardBrand,
  formatCardNumber,
  formatExpiry,
  postcodeRules,
  validateCard,
  type CardErrors,
} from "@/lib/checkout";
import { useToday } from "@/lib/delivery";

const GBP = getMarket("GB");

export function cardName(card: SavedCard) {
  return `${card.issuer ? `${card.issuer} ` : ""}${BRAND_NAME[card.brand]} ending ${card.last4}`;
}

export function CardChip({ brand, issuer, className = "" }: { brand: SavedCard["brand"] | null; issuer?: string; className?: string }) {
  const tone =
    issuer === "Monzo" ? "bg-[#E8414E]" : brand === "mastercard" ? "bg-[#1A1A1A]" : brand === "amex" ? "bg-[#2E77BB]" : brand === "verve" ? "bg-[#0E4D3A]" : "bg-[#1A1F71]";
  return (
    <span aria-hidden className={`flex h-12 w-[4.5rem] shrink-0 items-center justify-center rounded-lg text-sm font-bold tracking-wide text-white ${tone} ${className}`}>
      {brand ? BRAND_SHORT[brand] : "CARD"}
    </span>
  );
}

// --- The list ---------------------------------------------------------------------------

export function PaymentsOverview({ added }: { added?: string }) {
  const router = useRouter();
  const today = useToday();
  const { ready, cards, giftBalance, update, account } = useAccount();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  // Arriving from "Save card" announces it once.
  useEffect(() => {
    if (!ready || !added) return;
    const card = cards.find((item) => item.id === added);
    if (card) setToast(`${cardName(card)} saved${card.isDefault ? " and set as default" : ""}`);
    router.replace("/account/payments", { scroll: false });
  }, [ready, added, cards, router]);

  if (!ready || !today) {
    return (
      <AccountFrame>
        <div aria-hidden className="space-y-4 motion-safe:animate-pulse">
          <div className="h-24 rounded-3xl bg-white/70" />
          <div className="h-24 rounded-3xl bg-white/70" />
        </div>
      </AccountFrame>
    );
  }

  function setCards(change: (cards: SavedCard[]) => SavedCard[]) {
    update((current) => ({ ...current, cards: change(current.cards ?? cards) }));
  }

  function makeDefault(card: SavedCard) {
    setCards((list) => list.map((item) => ({ ...item, isDefault: item.id === card.id })));
    setToast(`${cardName(card)} is now your default`);
  }

  function remove(card: SavedCard) {
    setCards((list) => {
      const rest = list.filter((item) => item.id !== card.id);
      if (card.isDefault && rest.length) {
        // The next card that still works takes over.
        const next = rest.find((item) => !isExpired(item.expiry, today!)) ?? rest[0];
        return rest.map((item) => ({ ...item, isDefault: item.id === next.id }));
      }
      return rest;
    });
    setConfirming(null);
    setToast(`${cardName(card)} removed`);
  }

  const fresh = (card: SavedCard) => today.getTime() - new Date(card.addedAt).getTime() < 86_400_000;
  const ordered = [...cards].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));

  return (
    <AccountFrame>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-4xl text-forest sm:text-5xl">Payments</h1>
              <p className="mt-2 text-lg text-forest/70">Cards are stored by Stripe, not by FITS. We only keep the last four digits.</p>
            </div>
            <Action href="/account/payments/add">+ Add a card</Action>
          </div>
          <Eyebrow className="mt-7">Saved cards</Eyebrow>
          {ordered.length === 0 ? (
            <Card className="mt-3">
              <p className="text-lg text-forest/75">
                No cards saved. Add one and checkout skips the card form — or keep paying each time, it&rsquo;s up to you.
              </p>
            </Card>
          ) : (
            <ul className="mt-3 space-y-3">
              {ordered.map((card) => {
                const expired = isExpired(card.expiry, today);
                if (confirming === card.id) {
                  return (
                    <li key={card.id}>
                      <section className="rounded-3xl border-2 border-clay/60 bg-white p-6">
                        <h2 className="text-lg font-semibold text-forest">Remove {cardName(card)}?</h2>
                        <p className="mt-1 text-forest/70">You can add it again any time. Orders already paid with it aren&rsquo;t affected.</p>
                        <div className="mt-4 flex gap-3">
                          <Action onClick={() => remove(card)}>Remove card</Action>
                          <Action variant="secondary" onClick={() => setConfirming(null)}>
                            Keep it
                          </Action>
                        </div>
                      </section>
                    </li>
                  );
                }
                return (
                  <li key={card.id}>
                    <div className={`flex flex-wrap items-center gap-5 rounded-3xl bg-white px-6 py-5 ${fresh(card) ? "border-2 border-clay/30" : "border border-forest/[0.06]"}`}>
                      <CardChip brand={card.brand} issuer={card.issuer} />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2.5 text-lg font-semibold text-forest">
                          {cardName(card)}
                          {card.isDefault && <span className="rounded-full bg-sage px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.15em]">Default</span>}
                          {fresh(card) && <span className="rounded-full bg-clay-wash px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay-deep">New</span>}
                        </p>
                        <p className={expired ? "text-clay-deep" : "text-forest/65"}>
                          {expired ? `Expired ${card.expiry} — update it or remove it` : `Expires ${card.expiry}${card.isDefault ? " · used for £ and $ orders" : ""}`}
                        </p>
                      </div>
                      <div className="flex gap-6 font-medium">
                        {expired ? (
                          <Link href={`/account/payments/add?replace=${card.id}`} className="text-clay hover:text-clay-deep">
                            Update
                          </Link>
                        ) : (
                          !card.isDefault && (
                            <button type="button" onClick={() => makeDefault(card)} className="text-forest hover:text-clay-deep">
                              Make default
                            </button>
                          )
                        )}
                        <button type="button" onClick={() => setConfirming(card.id)} className="text-forest/55 hover:text-forest">
                          Remove<span className="sr-only"> {cardName(card)}</span>
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Eyebrow className="mt-8">Paying in naira</Eyebrow>
          <Card className="mt-3">
            <p className="text-forest/80">
              Naira payments go through Paystack each time — card, bank transfer or USSD — so nothing is saved here.
            </p>
          </Card>
        </div>
        <GiftBalance balance={giftBalance} redeemed={account.redeemed ?? []} onRedeem={(code, amount) => {
          update((current) => ({
            ...current,
            giftBalanceGBP: (current.giftBalanceGBP ?? giftBalance) + amount,
            redeemed: [...(current.redeemed ?? []), code],
          }));
          setToast(`${formatAmount(amount, GBP, { cents: true })} added to your balance`);
        }} />
      </div>
      <Toast message={toast} onDone={clearToast} />
    </AccountFrame>
  );
}

function GiftBalance({ balance, redeemed, onRedeem }: { balance: number; redeemed: string[]; onRedeem: (code: string, amountGBP: number) => void }) {
  const { account } = useAccount();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  function redeem(event: React.FormEvent) {
    event.preventDefault();
    const clean = code.trim().toUpperCase().replace(/\s+/g, "");
    if (!/^FITS-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(clean)) {
      setError("Gift card codes look like FITS-AB12-CD34.");
      return;
    }
    if (redeemed.includes(clean)) {
      setError("That code has already been added to your balance.");
      return;
    }
    // Stand-in for the gift card service: the demo code, or a card bought on this device.
    const bought = account.giftsSent?.find((gift) => gift.code === clean);
    const amount = clean === DEMO_GIFT_CODE ? 20 : bought?.amountGBP;
    if (!amount) {
      setError("We can't find that code. Check it against the email — 0 and O look alike.");
      return;
    }
    onRedeem(clean, amount);
    setCode("");
    setOpen(false);
    setError(null);
  }

  return (
    <Card>
      <Eyebrow>Gift card balance</Eyebrow>
      <p className="mt-3 font-display text-5xl text-forest">{formatAmount(balance, GBP, { cents: true })}</p>
      <p className="mt-2 text-forest/65">{balance > 0 ? "Used first at checkout. Doesn't expire." : "Add a gift card and it's used first at checkout."}</p>
      {open ? (
        <form onSubmit={redeem} className="mt-5 space-y-3" noValidate>
          <label className="block">
            <span className="sr-only">Gift card code</span>
            <input
              autoFocus
              value={code}
              onChange={(event) => {
                setCode(event.target.value.toUpperCase());
                setError(null);
              }}
              placeholder="FITS-AB12-CD34"
              aria-invalid={Boolean(error)}
              className={`h-12 w-full rounded-xl border px-4 font-mono text-forest outline-none focus:border-forest ${error ? "border-clay" : "border-forest/20"}`}
            />
          </label>
          {error && <p role="alert" className="text-sm text-clay-deep">{error}</p>}
          <div className="flex gap-3">
            <Action type="submit" variant="dark" disabled={!code.trim()}>
              Add to balance
            </Action>
            <Action variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Action>
          </div>
        </form>
      ) : (
        <Action variant="secondary" onClick={() => setOpen(true)} className="mt-5 w-full">
          Redeem a gift card
        </Action>
      )}
      <Link href="/gift-cards" className="mt-4 inline-block font-medium text-clay hover:text-clay-deep">
        Buy a gift card →
      </Link>
    </Card>
  );
}

// --- Adding a card ------------------------------------------------------------------------

type Step = "form" | "approve" | "declined";

export function AddCard({ replace }: { replace?: string }) {
  const router = useRouter();
  const today = useToday();
  const { ready, cards, update } = useAccount();
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [postcode, setPostcode] = useState("");
  const [name, setName] = useState("");
  const [makeDefault, setMakeDefault] = useState(true);
  const [tried, setTried] = useState(false);
  const [step, setStep] = useState<Step>("form");
  const [left, setLeft] = useState(300);
  const [texting, setTexting] = useState(false);
  const [smsCode, setSmsCode] = useState("");

  const digits = number.replace(/\D/g, "");
  const brand = cardBrand(digits);
  const issuer = issuerOf(digits);
  const errors: CardErrors & { postcode?: string } = today ? validateCard({ number, expiry, cvc, name }, today) : {};
  if (!postcode.trim()) errors.postcode = "The postcode your bank has for this card.";
  else if (postcodeRules.GB.pattern && !postcodeRules.GB.pattern.test(postcode.trim()) && /^[A-Z]/i.test(postcode)) {
    errors.postcode = "Check the postcode — UK ones look like SE5 9NR.";
  }
  const shown = (field: keyof typeof errors) => (tried ? errors[field] : undefined);
  const replacing = cards.find((card) => card.id === replace);

  const save = useCallback(() => {
    const [mm, yy] = expiry.split("/").map((part) => part.trim());
    const card: SavedCard = {
      id: `card-${Date.now().toString(36)}`,
      brand: brand ?? "visa",
      last4: digits.slice(-4),
      expiry: `${mm}/${yy}`,
      issuer,
      isDefault: makeDefault || cards.length === 0,
      addedAt: new Date().toISOString(),
    };
    update((current) => {
      let list = (current.cards ?? cards).filter((item) => item.id !== replace);
      if (card.isDefault) list = list.map((item) => ({ ...item, isDefault: false }));
      return { ...current, cards: [card, ...list] };
    });
    router.push(`/account/payments?added=${card.id}`);
  }, [expiry, brand, digits, issuer, makeDefault, cards, update, replace, router]);

  // The bank approves in its app after a few seconds; the timer is what's left to do it.
  useEffect(() => {
    if (step !== "approve" || texting) return;
    const tick = window.setInterval(() => setLeft((value) => Math.max(0, value - 1)), 1000);
    const approve = window.setTimeout(save, 4500);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(approve);
    };
  }, [step, texting, save]);

  if (!ready || !today) return <AccountFrame>{null}</AccountFrame>;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setTried(true);
    if (Object.keys(errors).length) return;
    if (digits === DECLINE_CARD) {
      setStep("declined");
      return;
    }
    setLeft(300);
    setStep("approve");
  }

  const bank = issuer ?? (brand ? BRAND_NAME[brand] : "Your bank");
  const label = "font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/60";
  const input = (bad?: string) =>
    `mt-2 h-14 w-full rounded-xl border bg-white px-5 text-lg text-forest outline-none focus:border-2 focus:border-forest ${bad ? "border-2 border-clay" : "border-forest/15"}`;
  const err = (message?: string) => message && <span className="mt-1.5 block text-sm text-clay-deep">{message}</span>;
  const crumbs = [{ label: "Payments", href: "/account/payments" }, { label: replacing ? "Update card" : "Add a card" }];

  const preview = (
    <div className="space-y-5">
      <div
        className={`flex aspect-[1.7] flex-col justify-between rounded-3xl p-7 text-white shadow-lg ${
          issuer === "Monzo" ? "bg-gradient-to-br from-[#FF5A5F] to-[#D6264B]" : "bg-gradient-to-br from-forest to-forest-deep"
        }`}
      >
        <div className="flex justify-between text-lg font-bold">
          <span>{issuer ?? "FITS"}</span>
          <span>{brand ? BRAND_SHORT[brand] : ""}</span>
        </div>
        <div>
          <p className="font-mono text-2xl tracking-[0.2em]">•••• •••• •••• {digits.slice(-4).padStart(4, "•")}</p>
          <div className="mt-3 flex justify-between text-sm uppercase">
            <span className="truncate pr-3">{name || "Name on card"}</span>
            <span>{expiry.replace(/\s/g, "") || "MM/YY"}</span>
          </div>
        </div>
      </div>
      <Card className="!py-5">
        <p className="flex gap-3 text-forest/75">
          <span aria-hidden>🔒</span>
          Stored by Stripe, not FITS. We keep only the last four digits and the expiry.
        </p>
      </Card>
    </div>
  );

  if (step === "approve") {
    const minutes = Math.floor(left / 60);
    const seconds = String(left % 60).padStart(2, "0");
    return (
      <AccountFrame>
        <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <div>
            <PageTitle crumbs={crumbs} title="Confirm it’s you" subtitle={`${bank} wants to check this card is yours before it's saved.`} />
            <Card className="mt-6">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                <span aria-hidden className="h-24 w-24 shrink-0 rounded-full border-[6px] border-clay/25 border-t-clay motion-safe:animate-spin" />
                {texting ? (
                  <form
                    className="flex-1"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (/^\d{6}$/.test(smsCode)) save();
                    }}
                  >
                    <h2 className="text-xl font-semibold text-forest">Enter the code {bank} texted you</h2>
                    <div className="mt-3 flex gap-3">
                      <label className="min-w-0 flex-1">
                        <span className="sr-only">Six-digit code</span>
                        <input autoFocus inputMode="numeric" value={smsCode} onChange={(event) => setSmsCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit code" className="h-12 w-full rounded-xl border border-forest/20 px-4 font-mono text-lg tracking-widest text-forest outline-none focus:border-forest" />
                      </label>
                      <Action type="submit" disabled={smsCode.length !== 6}>
                        Confirm
                      </Action>
                    </div>
                  </form>
                ) : (
                  <div>
                    <h2 className="text-xl font-semibold text-forest">Approve it in your {bank} app</h2>
                    <p className="mt-1 text-forest/75">We&rsquo;ve sent a request to your phone. Open {bank} and tap Approve — this page updates by itself.</p>
                    <p className="mt-3 text-forest/55" aria-live="off">
                      Waiting · {minutes}:{seconds} left
                    </p>
                  </div>
                )}
              </div>
              <div className="mt-6 flex gap-6 border-t border-forest/10 pt-4 font-medium">
                {!texting && (
                  <button type="button" onClick={() => setTexting(true)} className="text-clay hover:text-clay-deep">
                    Use a text code instead
                  </button>
                )}
                <button type="button" onClick={() => setStep("form")} className="text-forest/70 hover:text-forest">
                  Cancel
                </button>
              </div>
            </Card>
          </div>
          {preview}
        </div>
      </AccountFrame>
    );
  }

  return (
    <AccountFrame>
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <form onSubmit={submit} noValidate>
          <PageTitle
            crumbs={crumbs}
            title={replacing ? "Update your card" : "Add a card"}
            subtitle={
              replacing
                ? `Your ${BRAND_NAME[replacing.brand]} ending ${replacing.last4} expired. Add the new one and the old one goes.`
                : "Used for orders in pounds and dollars. Naira payments go through Paystack each time."
            }
          />
          {step === "declined" && (
            <p role="alert" className="mt-6 rounded-2xl border border-clay/40 bg-clay-wash/50 px-6 py-4 text-forest">
              <span aria-hidden className="mr-2 font-bold text-clay-deep">!</span>
              <strong className="font-semibold">{bank} declined this card.</strong> They didn&rsquo;t say why — this usually means the
              bank check wasn&rsquo;t approved. Try again, or use a different card.
            </p>
          )}
          <label className="mt-6 block">
            <span className={label}>Card number</span>
            <span className="relative block">
              <input
                value={formatCardNumber(digits)}
                onChange={(event) => {
                  setNumber(event.target.value.replace(/\D/g, "").slice(0, 19));
                  if (step === "declined") setStep("form");
                }}
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="1234 5678 9012 3456"
                className={`${input(shown("number") ?? (step === "declined" ? "x" : undefined))} pr-24`}
              />
              {brand && (
                <span className="absolute right-4 top-1/2 mt-1 -translate-y-1/2 rounded-md bg-[#1A1F71] px-2.5 py-1 text-xs font-bold text-white">
                  {BRAND_SHORT[brand]}
                </span>
              )}
            </span>
            {err(shown("number"))}
          </label>
          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            <label className="block">
              <span className={label}>Expiry</span>
              <input value={expiry} onChange={(event) => setExpiry(formatExpiry(event.target.value))} inputMode="numeric" autoComplete="cc-exp" placeholder="MM / YY" className={input(shown("expiry"))} />
              {err(shown("expiry"))}
            </label>
            <label className="block">
              <span className={label}>Security code</span>
              <input value={cvc} onChange={(event) => setCvc(event.target.value.replace(/\D/g, "").slice(0, 4))} type="password" inputMode="numeric" autoComplete="cc-csc" className={input(shown("cvc"))} />
              {err(shown("cvc"))}
            </label>
            <label className="block">
              <span className={label}>Billing postcode</span>
              <input value={postcode} onChange={(event) => setPostcode(event.target.value.toUpperCase())} autoComplete="postal-code" className={input(shown("postcode"))} />
              {err(shown("postcode"))}
            </label>
          </div>
          <label className="mt-5 block">
            <span className={label}>Name on card</span>
            <input value={name} onChange={(event) => setName(event.target.value.toUpperCase())} autoComplete="cc-name" className={input(shown("name"))} />
            {err(shown("name"))}
          </label>
          <div className="mt-5 flex items-center justify-between rounded-2xl border border-forest/[0.06] bg-white px-5 py-4">
            <span className="text-forest">Make this my default card</span>
            <Switch checked={makeDefault} onChange={setMakeDefault} label="Make this my default card" hideLabel />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Action type="submit">{step === "declined" ? "Try again" : "Save card"}</Action>
            {step === "declined" ? (
              <Action
                variant="secondary"
                onClick={() => {
                  setNumber("");
                  setCvc("");
                  setExpiry("");
                  setTried(false);
                  setStep("form");
                }}
              >
                Use a different card
              </Action>
            ) : (
              <Action variant="secondary" href="/account/payments">
                Cancel
              </Action>
            )}
          </div>
        </form>
        {preview}
      </div>
    </AccountFrame>
  );
}
