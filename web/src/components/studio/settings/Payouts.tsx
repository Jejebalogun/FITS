"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Toast } from "@/components/orders/ui";
import { naira } from "@/components/studio/orders/useStudioOrders";
import CodeBoxes from "@/components/studio/CodeBoxes";
import { btn, Card, Field, field, holderName, label, Note, Rows, SettingsFrame, Title, useCountdown, useGate } from "@/components/studio/settings/parts";
import { pause } from "@/data/accounts";
import { DEMO_LOGIN_CODE, maskPhone } from "@/data/studio";
import { BANKS, type PayoutAccount } from "@/data/studio-account";
import { NEW_ACCOUNT_WAIT, OTHER_HOLDERS } from "@/data/studio-settings";

export function BankTile({ account, size = "lg" }: { account: Pick<PayoutAccount, "mark" | "tone">; size?: "lg" | "md" }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-xl font-bold text-white ${account.tone} ${size === "lg" ? "h-14 w-14 text-base" : "h-12 w-12 text-sm"}`}
    >
      {account.mark}
    </span>
  );
}

const tail = (account: PayoutAccount) => `${account.bank} ••${account.number.slice(-2)}`;
const startText = (at: number) =>
  new Date(at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).replace(",", "");
const startDay = (at: number) => new Date(at).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");

/** /studio/settings/payouts */
export function PayoutsPage() {
  const data = useGate();
  const { account, idName, pendingPayout, payoutLock, orders } = data;
  const delivered = orders.filter((order) => order.now === "delivered");
  const next = delivered[0];
  const held = orders.filter((order) => ["making", "ready", "shipped"].includes(order.now) || (order.now === "delivered" && order !== next));
  const heldTotal = held.reduce((sum, order) => sum + order.toYou, 0);

  return (
    <SettingsFrame section="payouts">
      <Title title="Payouts" line="Money is paid within 24 hours of a buyer confirming delivery — or on day 7 if they don't." />
      {pendingPayout && (
        <Note className="mb-4">
          <strong className="font-semibold text-forest-deep">{tail(pendingPayout.account)} starts {startText(pendingPayout.startsAt)}.</strong> Until then payouts go to{" "}
          {account ? tail(account) : "your current account"}.{" "}
          <Link href="/studio/settings/payouts/started" className="font-semibold text-clay hover:text-clay-deep">
            See the change
          </Link>
        </Note>
      )}
      {payoutLock && (
        <Note tone="red" className="mb-4">
          <strong className="font-semibold text-forest-deep">Payout changes are locked.</strong> You told us a change wasn&rsquo;t you, so nobody can change where your money goes until you call us on 0700 348 7000. Your money is safe in {account ? tail(account) : "your account"}.
        </Note>
      )}
      {data.ready && account && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_18rem]">
          <div className="grid min-w-0 content-start gap-4">
            <Card>
              <p className={label}>Paid into</p>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                <BankTile account={account} />
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-semibold text-forest-deep">{tail(account)}</p>
                  <p className="text-sm text-forest/70">
                    {holderName(account.holder).toUpperCase()}
                    {account.holder === idName && " · matches your NIN ✓"}
                  </p>
                </div>
                {payoutLock ? (
                  <span className="text-sm text-forest/60">Locked</span>
                ) : (
                  <Link href="/studio/settings/payouts/change" className={`${btn.ghost} !px-4 !py-2 text-sm`}>
                    Change account
                  </Link>
                )}
              </div>
            </Card>
            <Card className="!py-1">
              <Rows
                rows={[
                  { name: "Payout timing", value: "Every confirmed order, within 24 hours" },
                  { name: "Currency", value: "Naira — buyers abroad are converted at the rate on the day they paid" },
                  {
                    name: "Statements",
                    value: "Monthly summary emailed on the 1st",
                    action: (
                      <Link href="/studio/settings/notifications" className="text-forest-deep hover:text-clay">
                        Change
                      </Link>
                    ),
                  },
                  { name: "Two-step for payouts", value: "A code by SMS before any payout change" },
                ]}
              />
            </Card>
          </div>
          <Card className="self-start">
            <p className={label}>Next payout</p>
            {next ? (
              <>
                <p className="mt-1 font-display text-4xl text-forest-deep">{naira(next.toYou)}</p>
                <p className="text-sm text-forest/70">
                  {next.pieces[0].name} · by {next.confirmsOn ?? "day 7"}
                </p>
              </>
            ) : (
              <p className="mt-2 text-forest/70">Nothing due yet. Your next payout comes a day after a buyer confirms delivery.</p>
            )}
            {heldTotal > 0 && (
              <p className="mt-3 text-sm text-forest/70">
                {naira(heldTotal)} more is held for {held.length} {held.length === 1 ? "order" : "orders"} still being made or on the way to buyers.
              </p>
            )}
            <Link href="/studio/earnings" className="mt-3 inline-block text-sm font-semibold text-clay hover:text-clay-deep">
              All earnings →
            </Link>
          </Card>
        </div>
      )}
    </SettingsFrame>
  );
}

/** /studio/settings/payouts/change — the account, then a texted code. */
export function ChangePayoutPage() {
  const data = useGate();
  const router = useRouter();
  const params = useSearchParams();
  const { account, idName, studio, payoutLock } = data;
  const [kind, setKind] = useState<"bank" | "mobile">(params.get("kind") === "mobile" ? "mobile" : "bank");
  const [bank, setBank] = useState("GTBank");
  const [number, setNumber] = useState("");
  const [looking, setLooking] = useState(false);
  const [holder, setHolder] = useState<string | null>(null);
  const [step, setStep] = useState<"form" | "code">("form");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sent, setSent] = useState(0);
  const timer = useCountdown(45, sent);

  const banks = BANKS.filter((item) => (kind === "mobile" ? item.mobile : !item.mobile));
  const digits = number.replace(/\D/g, "");
  const matched = holder !== null && holder === idName;
  const mismatch = holder !== null && holder !== idName;
  const same = account && account.bank === bank && account.number === digits;
  const chosen = BANKS.find((item) => item.name === bank) ?? BANKS[0];
  const next: PayoutAccount = { bank: chosen.name, mark: chosen.mark, tone: chosen.tone, number: digits, holder: idName };

  useEffect(() => {
    if (!banks.some((item) => item.name === bank)) setBank(banks[0].name);
  }, [banks, bank]);

  // Stand-in for the bank's name lookup, once all ten digits are in.
  useEffect(() => {
    setHolder(null);
    if (digits.length !== 10) return;
    let live = true;
    setLooking(true);
    pause(600).then(() => {
      if (!live) return;
      setLooking(false);
      setHolder(OTHER_HOLDERS[digits] ?? idName);
    });
    return () => {
      live = false;
    };
  }, [digits, bank, idName]);

  async function confirm() {
    if (code.length < 6) return setCodeError("Enter the 6-digit code we texted you.");
    setSaving(true);
    await pause(600);
    if (code !== DEMO_LOGIN_CODE) {
      setSaving(false);
      setCode("");
      return setCodeError("That code didn't match — check you're using the newest text.");
    }
    data.setPayout(next, NEW_ACCOUNT_WAIT);
    router.push("/studio/settings/payouts/started?done=1");
  }

  if (payoutLock)
    return (
      <SettingsFrame section="payouts">
        <Title title="Payout changes are locked" line="You told us a change wasn't you. Call us on 0700 348 7000 and we'll unlock it once we know it's you." />
        <Link href="/studio/settings/payouts" className={btn.dark}>
          Back to payouts
        </Link>
      </SettingsFrame>
    );

  if (step === "code")
    return (
      <SettingsFrame section="payouts">
        <Title title="Confirm it's you" line={`We sent a 6-digit code to ${studio ? maskPhone(data.phone || studio.phone) : "your phone"}. It confirms where your money goes next.`} />
        <div className="max-w-xl">
          <Card className="!py-1">
            <Rows
              rows={[
                { name: "From", value: account ? `${tail(account)} · ${holderName(account.holder).toUpperCase()}` : "—" },
                { name: "To", value: `${chosen.name} ••${digits.slice(-3)} · ${idName}` },
                { name: "Starts", value: `${startText(Date.now() + NEW_ACCOUNT_WAIT)} — 48 hours from now` },
              ]}
            />
          </Card>
          <p className={`${label} mt-5`}>Code</p>
          <div className="mt-2">
            <CodeBoxes
              value={code}
              autoFocus
              onChange={(value) => {
                setCode(value);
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
          <p className="mt-3 text-sm text-forest/60">
            {timer.left > 0 ? (
              <>Send a new code in {timer.text}</>
            ) : (
              <button type="button" onClick={() => setSent((value) => value + 1)} className="font-semibold text-clay hover:text-clay-deep">
                Send a new code
              </button>
            )}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={confirm} disabled={saving} className={btn.primary}>
              {saving ? "Confirming…" : "Confirm change"}
            </button>
            <button type="button" onClick={() => setStep("form")} className={btn.ghost}>
              Back
            </button>
          </div>
        </div>
      </SettingsFrame>
    );

  return (
    <SettingsFrame section="payouts">
      <Title title="Change payout account" line="It has to be in your own name — the one on your NIN." />
      <div className="max-w-2xl">
        <div role="radiogroup" aria-label="Where to be paid" className="grid gap-3">
          {(
            [
              ["bank", "Bank account", "Any Nigerian bank · paid same working day"],
              ["mobile", "Mobile money", "Moniepoint, OPay, PalmPay · paid in minutes"],
            ] as const
          ).map(([id, title, sub]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={kind === id}
              onClick={() => setKind(id)}
              className={`flex items-center gap-4 rounded-2xl border-2 bg-white px-5 py-3.5 text-left ${kind === id ? "border-clay" : "border-forest/10 hover:border-forest/30"}`}
            >
              <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${kind === id ? "border-clay" : "border-forest/30"}`}>
                {kind === id && <span className="h-2.5 w-2.5 rounded-full bg-clay" />}
              </span>
              <span>
                <span className="block font-semibold text-forest-deep">{title}</span>
                <span className="block text-sm text-forest/60">{sub}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field name={kind === "mobile" ? "Provider" : "Bank"}>
            <select value={bank} onChange={(event) => setBank(event.target.value)} className={field}>
              {banks.map((item) => (
                <option key={item.name}>{item.name}</option>
              ))}
            </select>
          </Field>
          <Field name="Account number">
            <input
              id="account-number"
              inputMode="numeric"
              value={number}
              placeholder="10 digits"
              aria-invalid={mismatch || undefined}
              onChange={(event) => setNumber(event.target.value.replace(/[^\d ]/g, "").slice(0, 13))}
              className={`${field} ${mismatch ? "!border-clay" : ""}`}
            />
          </Field>
        </div>
        <div aria-live="polite" className="mt-3">
          {looking ? (
            <p className="text-sm text-forest/60">Checking the name on this account…</p>
          ) : same ? (
            <Note>That&rsquo;s the account you already use.</Note>
          ) : matched ? (
            <Note tone="green">
              <strong className="font-semibold text-forest-deep">✓ {holder}</strong> — matches your NIN.
            </Note>
          ) : mismatch ? (
            <Note tone="red">
              <strong className="font-semibold text-clay-deep">This account belongs to {holder}.</strong> Payouts can only go to an account in your own name — {idName}. If you sell as a
              registered business, contact us and we&rsquo;ll add it.
            </Note>
          ) : digits.length > 0 && digits.length < 10 ? (
            <p className="text-sm text-forest/55">{10 - digits.length} more digits</p>
          ) : null}
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          {mismatch ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setNumber("");
                  document.getElementById("account-number")?.focus();
                }}
                className={btn.primary}
              >
                Use a different account
              </button>
              <Link href="/studio/help?topic=paid" className={btn.ghost}>
                Contact us
              </Link>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={!matched || Boolean(same)}
                onClick={() => {
                  setStep("code");
                  setSent((value) => value + 1);
                }}
                className={btn.primary}
              >
                Continue
              </button>
              <Link href="/studio/settings/payouts" className={btn.ghost}>
                Cancel
              </Link>
            </>
          )}
        </div>
      </div>
    </SettingsFrame>
  );
}

/** /studio/settings/payouts/started — the 48-hour wait. */
export function PayoutStartedPage() {
  const data = useGate();
  const router = useRouter();
  const params = useSearchParams();
  const [toast, setToast] = useState<string | null>(params.get("done") ? "Payout change confirmed" : null);
  const { pendingPayout, account } = data;

  if (data.ready && !pendingPayout)
    return (
      <SettingsFrame section="payouts">
        <Title title="No change waiting" line={account ? `Payouts go to ${tail(account)}.` : undefined} />
        <Link href="/studio/settings/payouts" className={btn.dark}>
          Back to payouts
        </Link>
      </SettingsFrame>
    );
  if (!pendingPayout) return <SettingsFrame section="payouts">{null}</SettingsFrame>;

  const hours = Math.max(1, Math.ceil((pendingPayout.startsAt - Date.now()) / 3_600_000));
  return (
    <SettingsFrame section="payouts">
      <Title
        title={`Your new account starts on ${startDay(pendingPayout.startsAt)}`}
        line={`For your safety, new payout accounts wait 48 hours. Payouts before then still go to ${account ? tail(account) : "your current account"}.`}
      />
      <div className="max-w-3xl">
        <Card className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold text-forest-deep">
              {pendingPayout.account.bank} ••{pendingPayout.account.number.slice(-3)}
            </p>
            <p className="text-sm text-forest/65">
              {pendingPayout.account.holder} · starts {startText(pendingPayout.startsAt)}
            </p>
          </div>
          <span className="rounded-xl bg-clay-wash/70 px-4 py-2 text-center">
            <span className="block font-display text-2xl text-forest-deep">{hours}h</span>
            <span className="block text-xs text-forest/60">to go</span>
          </span>
        </Card>
        <Note className="mt-4">
          We&rsquo;ve emailed and texted you about this change. <strong className="font-semibold text-forest-deep">Didn&rsquo;t make it?</strong> Cancel it now and we&rsquo;ll lock payout
          changes until you call us.
        </Note>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/studio/settings/payouts" className={btn.dark}>
            Back to payouts
          </Link>
          <button
            type="button"
            onClick={() => {
              data.cancelPayout();
              router.push("/studio/settings/payouts");
            }}
            className={btn.danger}
          >
            This wasn&rsquo;t me — cancel it
          </button>
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </SettingsFrame>
  );
}
