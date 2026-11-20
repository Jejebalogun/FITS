"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { pause } from "@/data/accounts";
import { DEMO_LOGIN_CODE, maskPhone } from "@/data/studio";
import { BANKS, BUSINESS_ACCOUNT, longAccount, recentPayouts, type PayoutAccount } from "@/data/studio-account";
import CodeBoxes from "@/components/studio/CodeBoxes";
import StudioShell from "@/components/studio/StudioShell";
import { useStudio } from "@/components/studio/useStudio";

const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;

function useGate(next: string) {
  const router = useRouter();
  const { ready, user } = useStudio();
  useEffect(() => {
    if (ready && !user) router.replace(`/studio/login?next=${next}`);
  }, [ready, user, router, next]);
}

export function BankTile({ account, size = "lg" }: { account: Pick<PayoutAccount, "mark" | "tone">; size?: "lg" | "md" }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-xl font-bold text-white ${account.tone} ${
        size === "lg" ? "h-16 w-16 text-lg" : "h-12 w-12 text-sm"
      }`}
    >
      {account.mark}
    </span>
  );
}

function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
      {items.map((item, index) => (
        <span key={item.label}>
          {index > 0 && " / "}
          {item.href ? (
            <Link href={item.href} className="hover:text-forest">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-forest-deep">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

function Aside({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-forest p-5 text-cream">
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay-soft">{title}</p>
      <div className="mt-2 text-cream/85">{children}</div>
    </section>
  );
}

const resume = (at: number) =>
  new Date(at).toLocaleString("en-GB", { weekday: "short", hour: "numeric", minute: "2-digit", hour12: true });

/** /studio/payouts */
export function PayoutDetails() {
  useGate("/studio/payouts");
  const params = useSearchParams();
  const { ready, account, idName, payoutsPausedUntil } = useStudio();
  const changed = params.get("changed") === "1";
  const pausedNow = payoutsPausedUntil > Date.now();

  return (
    <StudioShell>
      <div className="mx-auto max-w-[78rem]">
        <Crumbs items={[{ label: "Account" }, { label: "Payout details" }]} />
        <h1 className="mt-2 font-display text-3xl text-forest-deep sm:text-4xl">Payout details</h1>
        <p className="mt-2 text-forest/70">Money is sent within 24 hours of a buyer confirming delivery, or automatically after 7 days.</p>

        {ready && account && (
          <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[1fr_22rem]">
            <div className="grid min-w-0 content-start gap-5">
              {pausedNow && (
                <p role={changed ? "status" : undefined} className="rounded-2xl border border-clay/40 bg-clay-wash/50 px-5 py-4 text-forest/80">
                  <strong className="font-semibold text-forest-deep">
                    {changed ? "New account saved." : "Payouts are paused after your change."}
                  </strong>{" "}
                  For your safety, payouts start again {resume(payoutsPausedUntil)}. We&rsquo;ve texted and emailed you — if this
                  wasn&rsquo;t you, reply STOP to freeze payouts.
                </p>
              )}
              <section className="rounded-2xl border border-forest/10 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-4">
                  <BankTile account={account} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xl font-semibold text-forest-deep">{longAccount(account)}</p>
                    <p className="text-sm text-forest/70">
                      <span aria-hidden className="text-moss">✓</span> {account.holder}
                      {account.holder === idName && " — matches your ID"}
                    </p>
                  </div>
                  <Link
                    href="/studio/payouts/change"
                    className="rounded-full border border-forest/20 px-5 py-2.5 font-semibold text-forest-deep hover:border-forest/50"
                  >
                    Change account
                  </Link>
                </div>
                <dl className="mt-5 space-y-2.5 border-t border-forest/10 pt-5 text-sm sm:text-base">
                  {[
                    ["Paid in", "Naira (₦), whatever the buyer paid in"],
                    ["When", "Within 24 hours of delivery being confirmed"],
                    ["Transfer fee", "None"],
                    ["Auto-withdraw", "On — every payout goes straight to your bank"],
                  ].map(([term, value]) => (
                    <div key={term} className="flex justify-between gap-6">
                      <dt className="text-forest/70">{term}</dt>
                      <dd className="text-right font-medium text-forest-deep">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="rounded-2xl border border-forest/10 bg-white p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-lg font-semibold text-forest-deep">Recent payouts</h2>
                  <Link href="/studio/earnings" className="font-semibold text-clay hover:text-clay-deep">
                    All earnings <span aria-hidden>&rarr;</span>
                  </Link>
                </div>
                <ul className="mt-2 divide-y divide-forest/10">
                  {recentPayouts.map((payout) => (
                    <li key={payout.what} className="grid grid-cols-[5rem_1fr_auto] gap-4 py-3">
                      <span className="text-forest/75">{payout.when}</span>
                      <span className="truncate text-forest/85">{payout.what}</span>
                      <span className="font-semibold text-forest-deep">{naira(payout.amount)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <div className="grid content-start gap-5">
              <Aside title="Why the name matters">
                Payouts only go to an account in the name on your ID. It stops anyone redirecting your money, even if they get into
                your login.
              </Aside>
              <section className="rounded-2xl border border-forest/10 bg-white p-5">
                <h2 className="font-semibold text-forest-deep">Prefer mobile money?</h2>
                <p className="mt-1 text-sm text-forest/70">OPay, Moniepoint and PalmPay work too — same name check.</p>
                <Link href="/studio/payouts/change?bank=OPay" className="mt-3 inline-block text-sm font-semibold text-clay hover:text-clay-deep">
                  Switch to mobile money
                </Link>
              </section>
            </div>
          </div>
        )}
      </div>
    </StudioShell>
  );
}

/** /studio/payouts/change */
export function ChangeAccount() {
  useGate("/studio/payouts/change");
  const router = useRouter();
  const params = useSearchParams();
  const { ready, account, idName, studio, available, setPayout } = useStudio();
  const startBank = BANKS.find((bank) => bank.name === params.get("bank"))?.name ?? "Access Bank";
  const [bank, setBank] = useState(startBank);
  const [number, setNumber] = useState("");
  const [looking, setLooking] = useState(false);
  const [holder, setHolder] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const digits = number.replace(/\D/g, "");
  const mismatch = holder !== null && holder !== idName;
  const matched = holder !== null && holder === idName;
  const same = account && account.bank === bank && account.number === digits;

  // Stand-in for the bank's name check, run once all ten digits are in.
  useEffect(() => {
    setHolder(null);
    if (digits.length !== 10) return;
    let live = true;
    setLooking(true);
    pause(700).then(() => {
      if (!live) return;
      setLooking(false);
      setHolder(digits === BUSINESS_ACCOUNT.number ? BUSINESS_ACCOUNT.holder : idName);
    });
    return () => {
      live = false;
    };
  }, [digits, bank, idName]);

  async function save() {
    if (!matched || same) return;
    if (code.length < 6) {
      setCodeError("Enter the 6-digit code we texted you.");
      return;
    }
    setSaving(true);
    await pause(700);
    if (code !== DEMO_LOGIN_CODE) {
      setSaving(false);
      setCode("");
      setCodeError("That code didn't match — check you're using the newest text.");
      return;
    }
    const chosen = BANKS.find((item) => item.name === bank)!;
    setPayout({ bank: chosen.name, mark: chosen.mark, tone: chosen.tone, number: digits, holder: idName });
    router.push("/studio/payouts?changed=1");
  }

  function different() {
    setNumber("");
    setHolder(null);
    document.getElementById("account-number")?.focus();
  }

  return (
    <StudioShell>
      <div className="mx-auto max-w-[78rem]">
        <Crumbs items={[{ label: "Payout details", href: "/studio/payouts" }, { label: "Change account" }]} />
        <div className="mt-2 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem]">
          <div className="min-w-0">
            <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Change where your money goes</h1>
            <p className="mt-2 text-forest/70">For your safety, payouts pause for 24 hours after a change.</p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">Bank or mobile money</span>
                <select
                  value={bank}
                  onChange={(event) => setBank(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3.5 text-forest-deep outline-none focus:border-forest"
                >
                  <optgroup label="Banks">
                    {BANKS.filter((item) => !item.mobile).map((item) => (
                      <option key={item.name}>{item.name}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Mobile money">
                    {BANKS.filter((item) => item.mobile).map((item) => (
                      <option key={item.name}>{item.name}</option>
                    ))}
                  </optgroup>
                </select>
              </label>
              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">Account number</span>
                <input
                  id="account-number"
                  inputMode="numeric"
                  value={number}
                  onChange={(event) => setNumber(event.target.value.replace(/[^\d ]/g, "").slice(0, 13))}
                  placeholder="10 digits"
                  aria-invalid={mismatch || undefined}
                  className={`mt-1.5 w-full rounded-xl border-2 bg-white px-4 py-3.5 text-forest-deep outline-none ${
                    mismatch ? "border-clay" : "border-forest/10 focus:border-forest"
                  }`}
                />
              </label>
            </div>

            <div aria-live="polite" className="mt-3 min-h-[1.5rem] text-sm">
              {looking ? (
                <p className="text-forest/60">Checking the name on this account…</p>
              ) : same ? (
                <p className="text-forest/70">That&rsquo;s the account you already use.</p>
              ) : matched ? (
                <p className="text-forest-deep">
                  <span aria-hidden className="text-moss">✓</span> {holder} — matches your ID
                </p>
              ) : digits.length > 0 && digits.length < 10 ? (
                <p className="text-forest/55">{10 - digits.length} more digits</p>
              ) : null}
            </div>

            {mismatch && (
              <div role="alert" className="mt-1 flex gap-3 rounded-2xl border border-clay/50 bg-clay-wash/50 px-5 py-4 text-forest/80">
                <span aria-hidden className="font-bold text-clay">!</span>
                <p>
                  <strong className="font-semibold text-forest-deep">This account is in the name &ldquo;{holder}&rdquo;.</strong> Payouts
                  can only go to an account in your own name — {idName}. Use a personal account, or{" "}
                  <Link href="/studio/help" className="font-semibold text-clay">
                    contact us
                  </Link>{" "}
                  to register a business.
                </p>
              </div>
            )}

            <p className="mt-6 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">
              Code sent to {studio ? maskPhone(studio.phone) : "your phone"}
            </p>
            <div className="mt-2">
              <CodeBoxes
                value={code}
                onChange={(next) => {
                  setCode(next);
                  setCodeError(null);
                }}
                invalid={Boolean(codeError)}
                disabled={saving}
              />
            </div>
            {codeError && (
              <p role="alert" className="mt-2 text-sm text-clay-deep">
                {codeError}
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              {mismatch ? (
                <button type="button" onClick={different} className="rounded-full bg-clay px-6 py-3 font-semibold text-cream hover:bg-clay-deep">
                  Use a different account
                </button>
              ) : (
                <button
                  type="button"
                  onClick={save}
                  disabled={!matched || Boolean(same) || saving}
                  className="rounded-full bg-clay px-6 py-3 font-semibold text-cream hover:bg-clay-deep disabled:opacity-55"
                >
                  {saving ? "Saving…" : "Save new account"}
                </button>
              )}
              <Link href="/studio/payouts" className="rounded-full border border-forest/20 bg-white px-6 py-3 font-semibold text-forest-deep hover:border-forest/50">
                Cancel
              </Link>
            </div>
          </div>

          <div className="grid content-start gap-5">
            <Aside title="What happens next">
              When you save a new account, we text and email you. If it wasn&rsquo;t you, one tap freezes payouts.
            </Aside>
            {ready && account && (
              <dl className="space-y-2 rounded-2xl border border-forest/10 bg-white p-5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-forest/70">Current account</dt>
                  <dd className="font-semibold text-forest-deep">{`${account.bank} ••${account.number.slice(-4)}`}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-forest/70">Waiting to pay out</dt>
                  <dd className="font-semibold text-forest-deep">{naira(available)}</dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      </div>
    </StudioShell>
  );
}
