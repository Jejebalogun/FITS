"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { pause } from "@/data/accounts";
import { DEMO_LOGIN_CODE, isTrusted, maskPhone } from "@/data/studio";
import { CODE_ABOVE, MIN_WITHDRAWAL } from "@/data/studio-account";
import CodeBoxes from "@/components/studio/CodeBoxes";
import { BankTile } from "@/components/studio/settings/Payouts";
import StudioShell from "@/components/studio/StudioShell";
import { useStudio, type Withdrawal } from "@/components/studio/useStudio";
import { useOnline } from "@/lib/use-online";

const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;
const CHIPS = [50000, 100000, 200000];

type Step = "amount" | "code" | "sending" | "sent" | "failed";

/**
 * /studio/earnings/withdraw. `?demo=bank-down` makes the bank refuse the first
 * attempt, to show what happens when a transfer can't go through.
 */
export default function Withdraw() {
  const router = useRouter();
  const params = useSearchParams();
  const online = useOnline();
  const { ready, user, studio, dashboard, account, available, pendingPayout, addWithdrawal } = useStudio();
  const [amount, setAmount] = useState<number | null>(null);
  const [step, setStep] = useState<Step>("amount");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [failedOnce, setFailedOnce] = useState(false);
  const [sent, setSent] = useState<Withdrawal | null>(null);

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login?next=/studio/earnings/withdraw");
  }, [ready, user, router]);

  // Start on "all of it" once the balance is known.
  useEffect(() => {
    if (ready && amount === null) setAmount(available);
  }, [ready, available, amount]);

  const value = amount ?? 0;
  // Money keeps going to the old account while a new one waits out its 48 hours.
  const paused = false;
  const error =
    available < MIN_WITHDRAWAL
      ? "There's nothing to withdraw yet — money arrives here as buyers confirm delivery."
      : value < MIN_WITHDRAWAL
        ? `The smallest withdrawal is ${naira(MIN_WITHDRAWAL)}.`
        : value > available
          ? `You have ${naira(available)} available.`
          : null;
  const bankName = account ? `${account.bank} ••${account.number.slice(-4)}` : "your bank";

  async function send() {
    setStep("sending");
    await pause(1200);
    if (params.get("demo") === "bank-down" && !failedOnce) {
      setFailedOnce(true);
      setStep("failed");
      return;
    }
    const item: Withdrawal = { ref: `FTW-${Math.floor(10000 + Math.random() * 89999)}`, amount: value, at: Date.now(), to: bankName };
    addWithdrawal(item);
    setSent(item);
    setStep("sent");
  }

  function start() {
    setTried(true);
    if (error || paused || !online) return;
    // Bigger amounts on a computer that isn't trusted ask for the texted code first.
    if (value > CODE_ABOVE && user && !isTrusted(user.email)) {
      setStep("code");
      return;
    }
    send();
  }

  async function confirmCode() {
    if (code.length < 6) {
      setCodeError("Enter all 6 digits.");
      return;
    }
    if (code !== DEMO_LOGIN_CODE) {
      setCode("");
      setCodeError("That code didn't match — check you're using the newest text.");
      return;
    }
    send();
  }

  return (
    <StudioShell>
      <div className="mx-auto max-w-[78rem]">
        <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
          <Link href="/studio/earnings" className="hover:text-forest">
            Earnings
          </Link>{" "}
          / <span className="font-semibold text-forest-deep">Withdraw</span>
        </nav>

        <div className="mt-2 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem]">
          <div className="min-w-0">
            {step === "sent" && sent ? (
              <>
                <span aria-hidden className="mt-2 flex h-16 w-16 items-center justify-center rounded-full bg-sage text-3xl text-forest-deep">
                  ✓
                </span>
                <h1 className="mt-5 font-display text-3xl text-forest-deep sm:text-4xl">{naira(sent.amount)} is on its way</h1>
                <p className="mt-2 text-forest/70">
                  To {sent.to}. Most banks show it within 10 minutes — we&rsquo;ll text you when it lands.
                </p>
                <dl className="mt-6 space-y-2.5 rounded-2xl border border-forest/10 bg-white p-5 sm:p-6">
                  {[
                    ["Reference", sent.ref],
                    [
                      "Sent",
                      new Date(sent.at)
                        .toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true })
                        .replace(" pm", "pm")
                        .replace(" am", "am"),
                    ],
                    ["Left in FITS", `${naira(available)} available · ${naira(dashboard?.pending ?? 0)} pending`],
                  ].map(([term, detail]) => (
                    <div key={term} className="flex justify-between gap-6">
                      <dt className="text-forest/70">{term}</dt>
                      <dd className="text-right font-semibold text-forest-deep">{detail}</dd>
                    </div>
                  ))}
                </dl>
                <div className="print-hide mt-6 flex flex-wrap gap-3">
                  <Link href="/studio/dashboard" className="rounded-full bg-clay px-6 py-3 font-semibold text-cream hover:bg-clay-deep">
                    Back to dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="rounded-full border border-forest/20 bg-white px-6 py-3 font-semibold text-forest-deep hover:border-forest/50"
                  >
                    Download receipt
                  </button>
                </div>
              </>
            ) : step === "failed" ? (
              <>
                <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Withdraw to your bank</h1>
                <div role="alert" className="mt-5 flex gap-3 rounded-2xl border border-clay/50 bg-clay-wash/50 px-5 py-4 text-forest/80">
                  <span aria-hidden className="font-bold text-clay">!</span>
                  <p>
                    <strong className="font-semibold text-forest-deep">{account?.bank ?? "Your bank"} isn&rsquo;t accepting transfers right now.</strong>{" "}
                    Your {naira(value)} hasn&rsquo;t left FITS — nothing is lost. We&rsquo;ll retry automatically every 30 minutes, or you can send it to
                    another account.
                  </p>
                </div>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" onClick={send} className="rounded-full bg-clay px-6 py-3 font-semibold text-cream hover:bg-clay-deep">
                    Retry now
                  </button>
                  <Link href="/studio/settings/payouts/change" className="rounded-full border border-forest/20 bg-white px-6 py-3 font-semibold text-forest-deep hover:border-forest/50">
                    Send to another account
                  </Link>
                  <Link href="/studio/dashboard" className="rounded-full border border-forest/20 bg-white px-6 py-3 font-semibold text-forest-deep hover:border-forest/50">
                    Leave it for now
                  </Link>
                </div>
              </>
            ) : (
              <>
                <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Withdraw to your bank</h1>
                <p className="mt-2 text-forest/70">Arrives in minutes on most Nigerian banks.</p>

                {pendingPayout && (
                  <p className="mt-5 rounded-2xl border border-clay/40 bg-clay-wash/50 px-5 py-4 text-forest/80">
                    <strong className="font-semibold text-forest-deep">Your new account starts {new Date(pendingPayout.startsAt).toLocaleString("en-GB", { weekday: "short", hour: "numeric", minute: "2-digit", hour12: true })}.</strong>{" "}
                    Until then, withdrawals go to the account below.
                  </p>
                )}

                <section className="mt-6 rounded-2xl border border-forest/10 bg-white p-5 sm:p-6">
                  {step === "code" ? (
                    <>
                      <h2 className="text-lg font-semibold text-forest-deep">Check it&rsquo;s you</h2>
                      <p className="mt-1 text-forest/70">
                        Withdrawals over {naira(CODE_ABOVE)} on a new device need the code we just texted to{" "}
                        <strong className="whitespace-nowrap font-semibold text-forest-deep">{studio ? maskPhone(studio.phone) : "your phone"}</strong>.
                      </p>
                      <div className="mt-4">
                        <CodeBoxes
                          value={code}
                          autoFocus
                          invalid={Boolean(codeError)}
                          onChange={(next) => {
                            setCode(next);
                            setCodeError(null);
                          }}
                        />
                      </div>
                      {codeError && (
                        <p role="alert" className="mt-2 text-sm text-clay-deep">
                          {codeError}
                        </p>
                      )}
                      <div className="mt-5 flex flex-wrap gap-3">
                        <button type="button" onClick={confirmCode} className="flex-1 rounded-full bg-clay px-6 py-3.5 font-semibold text-cream hover:bg-clay-deep">
                          Confirm and withdraw {naira(value)}
                        </button>
                        <button
                          type="button"
                          onClick={() => setStep("amount")}
                          className="rounded-full border border-forest/20 px-6 py-3.5 font-semibold text-forest-deep hover:border-forest/50"
                        >
                          Back
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <label className="block">
                        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">Amount</span>
                        <span
                          className={`mt-1.5 flex items-center gap-3 rounded-2xl border-2 bg-white px-5 py-4 focus-within:border-forest-deep ${
                            tried && error ? "border-clay" : "border-forest/15"
                          }`}
                        >
                          <span aria-hidden className="font-display text-3xl text-forest/40 sm:text-4xl">
                            ₦
                          </span>
                          <input
                            inputMode="numeric"
                            value={amount === null ? "" : value.toLocaleString("en-NG")}
                            onChange={(event) => setAmount(Number(event.target.value.replace(/\D/g, "")) || 0)}
                            aria-describedby="withdraw-error"
                            className="w-full min-w-0 bg-transparent font-display text-3xl text-forest-deep caret-clay outline-none sm:text-4xl"
                          />
                        </span>
                      </label>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {[...CHIPS.filter((chip) => chip < available), available].map((chip, index, all) => {
                          const isAll = index === all.length - 1;
                          const active = value === chip;
                          return (
                            <button
                              key={isAll ? "all" : chip}
                              type="button"
                              onClick={() => setAmount(chip)}
                              aria-pressed={active}
                              className={`rounded-full px-4 py-2 text-sm font-semibold ${
                                active ? "bg-forest-deep text-cream" : "border border-forest/20 text-forest-deep hover:border-forest/50"
                              }`}
                            >
                              {isAll ? "All of it" : naira(chip)}
                            </button>
                          );
                        })}
                      </div>
                      <p id="withdraw-error" role={tried && error ? "alert" : undefined} className="mt-2 min-h-[1.25rem] text-sm text-clay-deep">
                        {tried || available < MIN_WITHDRAWAL ? error : null}
                      </p>

                      <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">To</p>
                      {account && (
                        <div className="mt-1.5 flex items-center gap-4 rounded-2xl border border-forest/10 p-4">
                          <BankTile account={account} size="md" />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-forest-deep">{bankName}</p>
                            <p className="truncate text-sm text-forest/65">{account.holder}</p>
                          </div>
                          <Link href="/studio/settings/payouts/change" className="font-medium text-forest/80 hover:text-forest">
                            Change
                          </Link>
                        </div>
                      )}

                      <dl className="mt-5 space-y-1.5 text-forest/80">
                        <div className="flex justify-between">
                          <dt>Fee</dt>
                          <dd className="font-semibold text-forest-deep">₦0</dd>
                        </div>
                        <div className="flex justify-between">
                          <dt>You receive</dt>
                          <dd className="font-semibold text-forest-deep">{naira(error ? 0 : value)}</dd>
                        </div>
                      </dl>

                      <button
                        type="button"
                        onClick={start}
                        disabled={step === "sending" || paused || !online || available < MIN_WITHDRAWAL}
                        className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-clay px-6 py-3.5 font-semibold text-cream hover:bg-clay-deep disabled:opacity-60"
                      >
                        {step === "sending" ? (
                          <>
                            <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-cream/40 border-t-cream" />
                            Sending
                          </>
                        ) : !online ? (
                          "Withdraw works once you're back online"
                        ) : (
                          `Withdraw ${naira(error ? 0 : value)}`
                        )}
                      </button>
                    </>
                  )}
                </section>
              </>
            )}
          </div>

          <div className="print-hide grid content-start gap-5">
            <section className="rounded-2xl border border-forest/10 bg-white p-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">Available</p>
              <p className="mt-2 font-display text-3xl text-forest-deep">{naira(available)}</p>
              <p className="mt-1 text-sm text-forest/70">
                {naira(dashboard?.pending ?? 0)} more is pending — released as buyers confirm.
              </p>
            </section>
            <section className="rounded-2xl bg-forest p-5 text-cream">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay-soft">Keeps your money safe</p>
              <p className="mt-2 text-cream/85">
                Withdrawals over {naira(CODE_ABOVE)} on a new device ask for the code from your phone.
              </p>
            </section>
          </div>
        </div>
      </div>
    </StudioShell>
  );
}
