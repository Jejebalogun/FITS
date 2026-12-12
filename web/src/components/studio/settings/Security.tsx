"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { copyText, Switch, Toast } from "@/components/orders/ui";
import CodeBoxes from "@/components/studio/CodeBoxes";
import { flash } from "@/components/studio/StudioShell";
import { btn, Card, Field, field, label, Note, Rows, SettingsFrame, Title, useCountdown, useGate } from "@/components/studio/settings/parts";
import { changePassword, findAccount, passwordMatches, pause } from "@/data/accounts";
import { DEMO_LOGIN_CODE, maskPhoneShort } from "@/data/studio";
import { backupCodes, DAY, DEVICES, STRANGE_DEVICE, type Device } from "@/data/studio-settings";

const METHODS = { sms: "code by SMS", whatsapp: "code on WhatsApp", app: "code from your authenticator app" } as const;

function ago(at?: number) {
  if (!at) return "Changed 2 months ago";
  const days = Math.floor((Date.now() - at) / DAY);
  return days < 1 ? "Changed today" : days === 1 ? "Changed yesterday" : `Changed ${days} days ago`;
}

function DeviceRow({ device, here, onSignOut }: { device: Device; here?: boolean; onSignOut?: () => void }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand/70 text-lg">
        {device.kind === "phone" ? "📱" : "💻"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-forest-deep">
          {device.name}
        </span>
        <span className={`block text-xs ${device.strange ? "text-clay-deep" : "text-forest/60"}`}>
          {device.place} · {here ? "this device, now" : device.when}
          {device.strange && " · not recognised"}
        </span>
      </span>
      {onSignOut && (
        <button type="button" onClick={onSignOut} className={`text-sm font-semibold ${device.strange ? "text-clay-deep hover:text-clay" : "text-forest-deep hover:text-clay"}`}>
          {device.strange ? "Sign it out" : "Sign out"}
        </button>
      )}
    </li>
  );
}

function useDevices(data: ReturnType<typeof useGate>, demoAlert: boolean) {
  const strangeShown = (demoAlert || data.strange === "me") && data.strange !== "not";
  const list = [DEVICES[0], ...(strangeShown ? [{ ...STRANGE_DEVICE, strange: data.strange !== "me" }] : []), ...DEVICES.slice(1)];
  return list.filter((device, index) => index === 0 || !data.signedOut.includes(device.id));
}

/** /studio/settings/security */
export function SecurityPage() {
  const data = useGate();
  const router = useRouter();
  const params = useSearchParams();
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const alert = params.get("demo") === "alert" && !data.strange;
  const devices = useDevices(data, params.get("demo") === "alert");
  const { twoStep, phone, user } = data;

  function signOut(device: Device) {
    data.signOutDevice(device.id);
    if (device.strange) data.setStrange("not");
    setToast({ text: `${device.name.split(" · ")[0]} signed out` });
  }

  return (
    <SettingsFrame section="security">
      <Title title="Account and security" line="This is the same login you use to shop on FITS." />
      {alert && (
        <Note tone="red" className="mb-4">
          <strong className="font-semibold text-clay-deep">
            New sign-in from {STRANGE_DEVICE.place} on a {STRANGE_DEVICE.name.split(" · ")[0]}, {STRANGE_DEVICE.when}.
          </strong>{" "}
          If this wasn&rsquo;t you, sign it out and change your password. Payout changes are locked for 48 hours either way.
        </Note>
      )}
      {data.ready && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_21rem]">
          <Card className="min-w-0 self-start !py-1">
            <Rows
              rows={[
                {
                  name: "Phone",
                  value: phone ? maskPhoneShort(phone) : "Not added",
                  action: (
                    <Link href="/studio/settings/security/phone" className="text-forest-deep hover:text-clay">
                      Change
                    </Link>
                  ),
                },
                {
                  name: "Email",
                  value: <span className="break-all">{user?.email}</span>,
                  action: (
                    <Link href="/account/settings" className="text-forest-deep hover:text-clay">
                      Change
                    </Link>
                  ),
                },
                {
                  name: "Password",
                  value: ago(data.passwordChangedAt),
                  tone: alert ? "clay" : undefined,
                  action: (
                    <Link href="/studio/settings/security/password" className="text-forest-deep hover:text-clay">
                      {alert ? "Change now" : "Change"}
                    </Link>
                  ),
                },
                {
                  name: "Two-step sign-in",
                  value: twoStep.on ? `On — ${METHODS[twoStep.method]} on new devices` : "Off — anyone with your password can sign in",
                  tone: twoStep.on ? undefined : "clay",
                  action: (
                    <Switch
                      hideLabel
                      label="Two-step sign-in"
                      checked={twoStep.on}
                      onChange={(on) => router.push(on ? "/studio/settings/security/two-step" : "/studio/settings/security/two-step-off")}
                    />
                  ),
                },
              ]}
            />
          </Card>
          <div className="grid content-start gap-3">
            <Card className="!pb-3">
              <div className="flex items-baseline justify-between">
                <p className={label}>Signed in on</p>
                <Link href="/studio/settings/security/devices" className="text-xs font-semibold text-forest/70 hover:text-forest-deep">
                  See all
                </Link>
              </div>
              <ul className="mt-1 divide-y divide-forest/10">
                {devices.slice(0, 3).map((device, index) => (
                  <DeviceRow key={device.id} device={device} here={index === 0} onSignOut={index === 0 ? undefined : () => signOut(device)} />
                ))}
              </ul>
              {devices.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    devices.slice(1).forEach((device) => data.signOutDevice(device.id));
                    if (devices.some((device) => device.strange)) data.setStrange("not");
                    setToast({ text: "Signed out everywhere else" });
                  }}
                  className="mt-1 border-t border-forest/10 pt-3 text-sm font-semibold text-clay hover:text-clay-deep"
                >
                  Sign out everywhere else
                </button>
              )}
            </Card>
            {alert && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    data.signOutDevice(STRANGE_DEVICE.id);
                    data.setStrange("not");
                    flash("Windows laptop signed out — now choose a new password");
                    router.push("/studio/settings/security/password");
                  }}
                  className={`${btn.primary} !py-2.5 text-sm`}
                >
                  It wasn&rsquo;t me
                </button>
                <button
                  type="button"
                  onClick={() => {
                    data.setStrange("me");
                    setToast({ text: "Thanks — we'll remember that laptop" });
                  }}
                  className={`${btn.ghost} !py-2.5 text-sm`}
                >
                  That was me
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      <Toast message={toast?.text ?? null} onDone={() => setToast(null)} />
    </SettingsFrame>
  );
}

/** /studio/settings/security/devices */
export function DevicesPage() {
  const data = useGate();
  const devices = useDevices(data, false);
  const [toast, setToast] = useState<string | null>(null);
  return (
    <SettingsFrame section="security">
      <Title title="Where you're signed in" line="Phones and computers signed in to your FITS account in the last 30 days. Sign out any you don't recognise, then change your password." />
      {data.ready && (
        <Card className="max-w-3xl !py-1">
          <ul className="divide-y divide-forest/10">
            {devices.map((device, index) => (
              <DeviceRow
                key={device.id}
                device={device}
                here={index === 0}
                onSignOut={
                  index === 0
                    ? undefined
                    : () => {
                        data.signOutDevice(device.id);
                        setToast(`${device.name.split(" · ")[0]} signed out`);
                      }
                }
              />
            ))}
          </ul>
        </Card>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {devices.length > 1 && (
          <button
            type="button"
            onClick={() => {
              devices.slice(1).forEach((device) => data.signOutDevice(device.id));
              setToast("Signed out everywhere else");
            }}
            className={btn.danger}
          >
            Sign out everywhere else
          </button>
        )}
        <Link href="/studio/settings/security" className={btn.ghost}>
          Back
        </Link>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </SettingsFrame>
  );
}

function strength(password: string, avoid: string[]) {
  const long = password.length >= 8;
  const own = Boolean(password) && !avoid.some((word) => word && password.toLowerCase().includes(word));
  const mixed = /[\d\W_]/.test(password);
  return { long, own, mixed, score: [long, own, mixed, password.length >= 12].filter(Boolean).length };
}

/** /studio/settings/security/password */
export function PasswordPage() {
  const data = useGate();
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState<{ current?: string; again?: string }>({});
  const [saving, setSaving] = useState(false);
  const avoid = [
    data.shop?.name.toLowerCase().replace(/\s+/g, "") ?? "",
    data.shop?.name.split(" ")[0].toLowerCase() ?? "",
    (data.name || "").split(" ")[0].toLowerCase(),
    data.phone.replace(/\D/g, "").slice(-7),
  ];
  const check = strength(next, avoid);
  const ok = check.long && check.own;

  async function submit() {
    const account = data.user ? findAccount(data.user.email) : undefined;
    if (!account) return;
    const problems: typeof error = {};
    if (!passwordMatches(account, current)) problems.current = "That isn't your current password.";
    if (next !== again) problems.again = "The two new passwords don't match.";
    setError(problems);
    if (problems.current || problems.again || !ok) return;
    if (next === current) return setError({ again: "Choose a password you haven't used here before." });
    setSaving(true);
    await pause(600);
    changePassword(account.email, next);
    DEVICES.slice(1).forEach((device) => data.signOutDevice(device.id));
    flash("Password changed — other devices are signed out");
    router.push("/studio/settings/security");
  }

  return (
    <SettingsFrame section="security">
      <Title title="Change your password" line="You'll stay signed in here. Other phones and computers will be signed out." />
      <form
        className="grid max-w-lg gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Field name="Current password" error={error.current}>
          <input type="password" value={current} autoComplete="current-password" onChange={(event) => setCurrent(event.target.value)} className={field} />
        </Field>
        <div>
          <Field name="New password">
            <input type="password" value={next} autoComplete="new-password" onChange={(event) => setNext(event.target.value)} className={field} />
          </Field>
          <div aria-hidden className="mt-2 grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((step) => (
              <span key={step} className={`h-1.5 rounded-full ${check.score >= step ? (check.score < 2 ? "bg-clay" : "bg-forest-deep") : "bg-forest/10"}`} />
            ))}
          </div>
          <ul className="mt-2 space-y-0.5 text-sm">
            {[
              [check.long, "At least 8 characters"],
              [check.own, "Not the same as your phone number or shop name"],
              [check.mixed, "A number or symbol makes it stronger"],
            ].map(([met, text]) => (
              <li key={String(text)} className={met ? "text-forest-deep" : "text-forest/55"}>
                {met ? "✓" : "○"} {text}
              </li>
            ))}
          </ul>
        </div>
        <Field name="Type it again" error={error.again}>
          <input type="password" value={again} autoComplete="new-password" onChange={(event) => setAgain(event.target.value)} className={field} />
        </Field>
        <div className="flex gap-3">
          <button type="submit" disabled={!current || !ok || !again || saving} className={btn.primary}>
            {saving ? "Changing…" : "Change password"}
          </button>
          <Link href="/studio/settings/security" className={btn.ghost}>
            Cancel
          </Link>
        </div>
        <Link href="/forgot-password" className="text-sm font-semibold text-forest-deep hover:text-clay">
          Forgotten your current password?
        </Link>
      </form>
    </SettingsFrame>
  );
}

/** Six boxes, a resend timer and an error line. */
function CodeStep({ code, setCode, error, sentTo, resend, sentKey }: { code: string; setCode: (code: string) => void; error?: string | null; sentTo: string; resend: () => void; sentKey: number }) {
  const timer = useCountdown(45, sentKey);
  return (
    <div>
      <p className={label}>Enter the code we just sent {sentTo}</p>
      <div className="mt-2">
        <CodeBoxes value={code} onChange={setCode} invalid={Boolean(error)} autoFocus />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-clay-deep">
          {error}
        </p>
      )}
      <p className="mt-2 text-sm text-forest/60">
        Didn&rsquo;t get it?{" "}
        {timer.left > 0 ? (
          <span className="text-clay">Send again in {timer.text}</span>
        ) : (
          <button type="button" onClick={resend} className="font-semibold text-clay hover:text-clay-deep">
            Send again
          </button>
        )}
      </p>
    </div>
  );
}

/** /studio/settings/security/phone */
export function PhonePage() {
  const data = useGate();
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState(0);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const digits = phone.replace(/\D/g, "");
  const valid = /^(234|0)[789][01]\d{8}$/.test(digits);
  const full = valid ? `+234${digits.replace(/^(234|0)/, "")}` : "";
  const same = full && full === data.phone;

  async function confirm() {
    if (code.length < 6) return setError("Enter all 6 digits.");
    await pause(500);
    if (code !== DEMO_LOGIN_CODE) {
      setCode("");
      return setError("That code didn't match — check the newest text.");
    }
    data.setPhone(full);
    flash("Phone number changed — codes and SMS alerts go there now");
    router.push("/studio/settings/security");
  }

  return (
    <SettingsFrame section="security">
      <Title title="Change your phone number" line="Sign-in codes, payout codes and SMS alerts go to this number. Couriers keep using the number on your pickup address." />
      <div className="grid max-w-lg gap-4">
        <Field name="Current number">
          <p className="py-1 text-forest-deep">{data.phone ? maskPhoneShort(data.phone) : "None yet"}</p>
        </Field>
        <Field name="New number" error={phone && !valid && digits.length >= 11 ? "Use a Nigerian mobile number, like 0806 125 4088." : same ? "That's the number you already use." : null}>
          <input
            value={phone}
            inputMode="tel"
            autoComplete="tel"
            placeholder="0803 000 0000"
            disabled={sent > 0}
            onChange={(event) => setPhone(event.target.value)}
            className={field}
          />
        </Field>
        {sent > 0 ? (
          <>
            <CodeStep
              code={code}
              setCode={(value) => {
                setCode(value);
                setError(null);
              }}
              error={error}
              sentTo={`to ${maskPhoneShort(full)}`}
              resend={() => setSent((value) => value + 1)}
              sentKey={sent}
            />
            <div className="flex gap-3">
              <button type="button" onClick={confirm} disabled={code.length < 6} className={btn.primary}>
                Confirm new number
              </button>
              <button type="button" onClick={() => (setSent(0), setCode(""))} className={btn.ghost}>
                Use a different number
              </button>
            </div>
          </>
        ) : (
          <div className="flex gap-3">
            <button type="button" disabled={!valid || Boolean(same)} onClick={() => setSent(1)} className={btn.primary}>
              Send a code
            </button>
            <Link href="/studio/settings/security" className={btn.ghost}>
              Cancel
            </Link>
          </div>
        )}
      </div>
    </SettingsFrame>
  );
}

/** /studio/settings/security/two-step */
export function TwoStepPage() {
  const data = useGate();
  const router = useRouter();
  const [method, setMethod] = useState<"sms" | "whatsapp" | "app">("sms");
  const [sent, setSent] = useState(1);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const shown = useMemo(() => codes ?? [], [codes]);
  const phone = data.phone ? maskPhoneShort(data.phone) : "your phone";

  async function turnOn() {
    if (code.length < 6) return setError("Enter all 6 digits.");
    await pause(500);
    if (code !== DEMO_LOGIN_CODE) {
      setCode("");
      return setError("That code didn't match — try the newest one.");
    }
    data.setTwoStep({ on: true, method });
    setCodes(backupCodes());
  }

  if (codes) {
    const text = `FITS backup codes for ${data.user?.email ?? "your account"}\nEach works once.\n\n${shown.join("\n")}\n`;
    return (
      <SettingsFrame section="security">
        <Note tone="green" className="mb-5">
          <strong className="font-semibold text-forest-deep">2-step sign-in is on.</strong> You&rsquo;ll get a {METHODS[method]} when you sign in somewhere new.
        </Note>
        <Title title="Save your backup codes" line="If you lose your phone, each of these lets you sign in once. This is the only time we'll show them." />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_16rem]">
          <div className="min-w-0">
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {shown.map((item) => (
                <li key={item} className="rounded-xl border border-forest/10 bg-white py-2.5 text-center font-mono text-lg font-bold tracking-[0.12em] text-forest-deep">
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`} download="fits-backup-codes.txt" className={btn.dark}>
                Download as a file
              </a>
              <button type="button" onClick={() => window.print()} className={btn.ghost}>
                Print them
              </button>
              <button type="button" onClick={async () => setToast((await copyText(shown.join("\n"))) ? "Codes copied" : "Couldn't copy — write them down instead")} className={btn.ghost}>
                Copy
              </button>
            </div>
          </div>
          <aside className="grid content-start gap-3">
            <Card>
              <p className={label}>Keep them safe</p>
              <ul className="mt-2 space-y-1.5 text-sm text-forest-deep">
                <li>· Print them and keep them with your ID</li>
                <li>· Don&rsquo;t send them to anyone — FITS will never ask</li>
                <li>· Lost them? Make new ones here any time</li>
              </ul>
            </Card>
            <button
              type="button"
              onClick={() => {
                flash("2-step sign-in is on");
                router.push("/studio/settings/security");
              }}
              className={btn.primary}
            >
              I&rsquo;ve saved them
            </button>
          </aside>
        </div>
        <Toast message={toast} onDone={() => setToast(null)} />
      </SettingsFrame>
    );
  }

  return (
    <SettingsFrame section="security">
      <Title title="Turn on 2-step sign-in" line="When you sign in on a new phone or computer, we'll ask for a code too. It's what stops someone with your password from changing your payout account." />
      <div className="max-w-2xl">
        <p className={label}>How should we send the code?</p>
        <div role="radiogroup" aria-label="How should we send the code?" className="mt-2 grid gap-2">
          {(
            [
              ["sms", "Text message", `To ${phone} — works without data`],
              ["whatsapp", "WhatsApp", "To the same number"],
              ["app", "An authenticator app", "Google Authenticator or similar"],
            ] as const
          ).map(([id, title, sub]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={method === id}
              onClick={() => {
                setMethod(id);
                setSent((value) => value + 1);
                setCode("");
                setError(null);
              }}
              className={`flex items-center gap-4 rounded-2xl border-2 bg-white px-5 py-3 text-left ${method === id ? "border-clay" : "border-forest/10 hover:border-forest/30"}`}
            >
              <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${method === id ? "border-clay" : "border-forest/30"}`}>
                {method === id && <span className="h-2.5 w-2.5 rounded-full bg-clay" />}
              </span>
              <span>
                <span className="block font-semibold text-forest-deep">{title}</span>
                <span className="block text-sm text-forest/60">{sub}</span>
              </span>
            </button>
          ))}
        </div>
        {method === "app" && (
          <Note className="mt-3">
            Open your authenticator app, add an account and enter this key: <span className="font-mono font-bold text-forest-deep">FITS 7KQ2 M4XP 2TNV</span>. Then type the 6-digit code it shows.
          </Note>
        )}
        <div className="mt-4">
          <CodeStep
            code={code}
            setCode={(value) => {
              setCode(value);
              setError(null);
            }}
            error={error}
            sentTo={method === "app" ? "— from your app" : `to ${phone}`}
            resend={() => setSent((value) => value + 1)}
            sentKey={sent}
          />
        </div>
        <div className="mt-5 flex gap-3">
          <button type="button" onClick={turnOn} disabled={code.length < 6} className={btn.primary}>
            Turn it on
          </button>
          <Link href="/studio/settings/security" className={btn.ghost}>
            Cancel
          </Link>
        </div>
      </div>
    </SettingsFrame>
  );
}

/** /studio/settings/security/two-step-off */
export function TwoStepOffPage() {
  const data = useGate();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(1);
  const phone = data.phone ? maskPhoneShort(data.phone) : "your phone";
  return (
    <SettingsFrame section="security">
      <Title title="Turn off 2-step sign-in?" line="Without it, anyone who learns your password can sign in from anywhere and try to change where your money goes." />
      <div className="max-w-xl">
        <Note tone="red">
          Payout changes still need a texted code, and new payout accounts still wait 48 hours — but your messages, orders and shop would be open to them.
        </Note>
        <div className="mt-4">
          <CodeStep
            code={code}
            setCode={(value) => {
              setCode(value);
              setError(null);
            }}
            error={error}
            sentTo={`to ${phone} to confirm`}
            resend={() => setSent((value) => value + 1)}
            sentKey={sent}
          />
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/studio/settings/security" className={btn.dark}>
            Keep it on
          </Link>
          <button
            type="button"
            disabled={code.length < 6}
            onClick={async () => {
              await pause(400);
              if (code !== DEMO_LOGIN_CODE) {
                setCode("");
                return setError("That code didn't match — try the newest one.");
              }
              data.setTwoStep({ ...data.twoStep, on: false });
              flash("2-step sign-in is off");
              router.push("/studio/settings/security");
            }}
            className={btn.danger}
          >
            Turn it off
          </button>
        </div>
      </div>
    </SettingsFrame>
  );
}
