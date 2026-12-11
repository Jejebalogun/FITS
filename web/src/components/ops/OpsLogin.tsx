"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import CodeBoxes from "@/components/studio/CodeBoxes";
import { authFor, browserName, endSession, opsPasswordMatches, resumeSession, setAuth, setOpsPassword, startSession, useOps } from "@/components/ops/useOps";
import { pause } from "@/data/accounts";
import { findOpsAccount, OPS_ACCOUNTS, OPS_BACKUP, OPS_CODE, OPS_DOMAIN, OPS_TRIES, UNLOCKERS, type OpsAccount } from "@/data/ops";

export const opsLabel = "font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55";
export const opsField =
  "w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 text-forest-deep outline-none transition-colors placeholder:text-forest/40 focus:border-forest-deep";
export const opsBtn = {
  primary: "inline-flex w-full items-center justify-center rounded-xl bg-clay px-5 py-3 font-semibold text-cream transition-colors hover:bg-clay-deep disabled:cursor-not-allowed disabled:bg-clay-soft/60",
  ghost: "inline-flex items-center justify-center rounded-xl border border-forest/20 bg-white px-5 py-3 font-semibold text-forest-deep hover:border-forest/50",
};

export function OpsLogo({ light = true }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span className={`font-display text-2xl tracking-tight ${light ? "text-cream" : "text-forest-deep"}`}>FITS</span>
      <span className="rounded-md border border-clay-soft px-2 py-0.5 font-mono text-[11px] font-bold tracking-[0.2em] text-clay-soft">OPS</span>
    </span>
  );
}

/** The dark panel beside every sign-in step. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#F2EDE7] lg:grid-cols-[36%_1fr]">
      <aside className="flex flex-col bg-[#13251F] px-8 py-8 text-cream lg:px-14 lg:py-12">
        <OpsLogo />
        <div className="mt-10 lg:mt-auto">
          <h2 className="font-display text-3xl lg:text-[2.5rem] lg:leading-tight">FITS operations</h2>
          <p className="mt-3 max-w-sm text-cream/75">For the FITS team only. Every action you take here is logged against your name.</p>
          <dl className="mt-8 hidden divide-y divide-cream/10 border-y border-cream/10 lg:block">
            {[
              ["Verification", "34 waiting"],
              ["Moderation", "128 waiting"],
              ["Disputes", "7 open"],
            ].map(([name, value]) => (
              <div key={name} className="flex justify-between py-4 text-sm">
                <dt>{name}</dt>
                <dd className="text-clay-soft">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 hidden font-mono text-xs text-cream/40 lg:block">ops.fits.ng · v4.12 · WAT</p>
        </div>
      </aside>
      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[27.5rem]">{children}</div>
      </main>
    </div>
  );
}

function Heading({ title, line }: { title: string; line: ReactNode }) {
  return (
    <>
      <h1 className="font-display text-3xl text-forest-deep">{title}</h1>
      <p className="mt-2 text-forest/70">{line}</p>
    </>
  );
}

const lockTime = (at: number) =>
  `${new Date(at).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).replace(",", "")} WAT`;

type Step = "password" | "code" | "locked" | "requested" | "newpassword" | "expired";

/** /admin/login — every sign-in state, with `?demo=` to show each one. */
export default function OpsLogin() {
  const router = useRouter();
  const params = useSearchParams();
  const ops = useOps();
  const demo = params.get("demo");
  const next = params.get("next")?.startsWith("/admin") ? params.get("next")! : "/admin/dashboard";
  const [step, setStep] = useState<Step>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [trust, setTrust] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [backup, setBackup] = useState(false);
  const [lostPhone, setLostPhone] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [tick, setTick] = useState(0);
  const [newPassword, setNewPassword] = useState("");

  const account = findOpsAccount(email);
  const notWork = email.includes("@") && !email.trim().toLowerCase().endsWith(OPS_DOMAIN);
  const state = account ? authFor(account.email) : { fails: 0 };
  const left = OPS_TRIES - state.fails;
  const seconds = 30 - (Math.floor(Date.now() / 1000) % 30);

  // The code timer, and the admin's unlock arriving.
  useEffect(() => {
    const timer = window.setInterval(() => setTick((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (step === "requested" && account && authFor(account.email).unlocked) setStep("newpassword");
  }, [tick, step, account]);

  // Arrive at the right step: idle sign-out, a demo, or already signed in.
  useEffect(() => {
    if (!ops.ready) return;
    const chidinma = OPS_ACCOUNTS[0];
    if (demo) {
      setEmail(chidinma.email);
      if (demo === "notwork") setEmail("chidinma.okafor@gmail.com");
      if (demo === "wrong") setError(`That password isn't right. ${OPS_TRIES - 3} tries left before your account locks.`);
      if (demo === "code" || demo === "wrongcode") setStep("code");
      if (demo === "wrongcode") {
        setCode("419288");
        setCodeError("wrong");
      }
      if (demo === "locked") setStep("locked");
      if (demo === "requested") setStep("requested");
      if (demo === "expired") setStep("expired");
      return;
    }
    if (params.get("expired") && ops.session) {
      setEmail(ops.session.email);
      setStep("expired");
      return;
    }
    if (ops.session && !ops.expired) router.replace(next);
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ops.ready]);

  function fail(target: OpsAccount, kind: "password" | "code") {
    const now = authFor(target.email);
    const fails = now.fails + 1;
    if (fails >= OPS_TRIES) {
      setAuth(target.email, { fails, lockedAt: Date.now(), from: browserName() });
      setStep("locked");
      return;
    }
    setAuth(target.email, { ...now, fails });
    const remaining = OPS_TRIES - fails;
    if (kind === "password") setError(`That password isn't right. ${remaining} ${remaining === 1 ? "try" : "tries"} left before your account locks.`);
    else setCodeError("wrong");
  }

  async function submitPassword() {
    setError(null);
    if (notWork || !email.trim() || !password) return;
    setBusy(true);
    await pause(500);
    setBusy(false);
    if (!account) return setError("We don't have an ops account for that email. Ask your ops lead to invite you.");
    const current = authFor(account.email);
    if (current.lockedAt) return setStep(current.unlocked ? "newpassword" : current.unlockAskedAt ? "requested" : "locked");
    if (!opsPasswordMatches(account, password)) return fail(account, "password");
    setStep("code");
  }

  async function submitCode() {
    if (!account) return;
    setBusy(true);
    await pause(400);
    setBusy(false);
    const ok = backup ? code.trim().toUpperCase() === OPS_BACKUP : code === OPS_CODE;
    if (!ok) return fail(account, "code");
    setAuth(account.email, undefined);
    startSession(account.email, trust);
    router.replace(next);
  }

  async function resume() {
    const target = findOpsAccount(email);
    if (!target || !password) return;
    setBusy(true);
    await pause(400);
    setBusy(false);
    if (!opsPasswordMatches(target, password)) return fail(target, "password");
    setAuth(target.email, undefined);
    resumeSession(target.email);
    router.replace(next);
  }

  const who = findOpsAccount(email) ?? OPS_ACCOUNTS[0];

  if (step === "locked") {
    const locked = authFor(who.email);
    return (
      <Frame>
        <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-full bg-clay-wash text-2xl">
          🔒
        </span>
        <div className="mt-5">
          <Heading title="Your account is locked" line={`${OPS_TRIES} wrong attempts in a row, so we've locked it to be safe. Only an admin can unlock ops accounts.`} />
        </div>
        <dl className="mt-6 space-y-2 rounded-2xl border border-forest/10 bg-white p-5 text-sm">
          {[
            ["Account", who.email],
            ["Locked at", lockTime(locked.lockedAt ?? Date.now())],
            ["From", locked.from ?? browserName()],
          ].map(([name, value]) => (
            <div key={name} className="flex justify-between gap-4">
              <dt className="text-forest/65">{name}</dt>
              <dd className="text-right text-forest-deep">{value}</dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          onClick={() => {
            const now = authFor(who.email);
            setAuth(who.email, { ...now, fails: now.fails || OPS_TRIES, lockedAt: now.lockedAt ?? Date.now(), unlockAskedAt: Date.now() });
            setStep("requested");
          }}
          className={`${opsBtn.primary} mt-4`}
        >
          Ask an admin to unlock me
        </button>
        <p className="mt-4 rounded-xl border border-clay/40 bg-clay-wash/50 px-4 py-3 text-sm text-forest/80">
          Wasn&rsquo;t you? Tell <strong className="font-semibold text-forest-deep">security@fits.ng</strong> straight away — someone may have your password.
        </p>
      </Frame>
    );
  }

  if (step === "requested")
    return (
      <Frame>
        <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-full bg-sage text-2xl text-forest-deep">
          ✓
        </span>
        <div className="mt-5">
          <Heading title="Request sent" line="The two admins on shift have been asked to unlock your account. You'll get an email when it's done — usually within 15 minutes." />
        </div>
        <div className="mt-6 rounded-2xl border border-forest/10 bg-white p-5">
          <p className={opsLabel}>Asked</p>
          <ul className="mt-3 space-y-3">
            {UNLOCKERS.map((person) => (
              <li key={person.name} className="flex items-center gap-3">
                <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-moss font-semibold text-forest-deep">
                  {person.name.charAt(0)}
                </span>
                <span>
                  <span className="block font-semibold text-forest-deep">{person.name}</span>
                  <span className="block text-xs text-forest/60">{person.role} · on shift</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-4 text-sm text-forest/65">When it&rsquo;s unlocked you&rsquo;ll set a new password before signing in.</p>
      </Frame>
    );

  if (step === "newpassword")
    return (
      <Frame>
        <Heading title="Set a new password" line={`${who.email} is unlocked. Choose a new password, then sign in with your 2-step code.`} />
        <form
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (newPassword.length < 10) return;
            setOpsPassword(who.email, newPassword);
            setAuth(who.email, undefined);
            setEmail(who.email);
            setPassword(newPassword);
            setStep("code");
          }}
        >
          <label className="block">
            <span className={opsLabel}>New password</span>
            <input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className={`${opsField} mt-1.5`} />
          </label>
          <p className={`mt-2 text-sm ${newPassword.length >= 10 ? "text-forest-deep" : "text-forest/60"}`}>{newPassword.length >= 10 ? "✓" : "○"} At least 10 characters</p>
          <button type="submit" disabled={newPassword.length < 10} className={`${opsBtn.primary} mt-4`}>
            Save and continue
          </button>
        </form>
      </Frame>
    );

  if (step === "expired")
    return (
      <Frame>
        <Heading
          title="You've been signed out"
          line={
            params.get("expired") === "out"
              ? "An ops lead signed you out of every device. Sign in again to carry on — your drafts were saved."
              : `${ops.session?.trusted ? "12 hours" : "30 minutes"} with no activity. Sign in again to carry on — you'll go straight back to ${next.includes("verification") || demo ? "the verification queue" : "where you were"}.`
          }
        />
        <form
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault();
            resume();
          }}
        >
          <div className="flex items-center gap-3 rounded-2xl border border-forest/10 bg-white p-4">
            <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-full bg-moss font-semibold text-forest-deep">
              {who.name.charAt(0)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-forest-deep">{who.name}</span>
              <span className="block truncate text-xs text-forest/60">{who.email}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                endSession();
                setEmail("");
                setPassword("");
                setStep("password");
              }}
              className="text-sm font-semibold text-forest-deep hover:text-clay"
            >
              Not you?
            </button>
          </div>
          <label className="mt-5 block">
            <span className={opsLabel}>Password</span>
            <input type="password" autoFocus autoComplete="current-password" value={password} onChange={(event) => (setPassword(event.target.value), setError(null))} aria-invalid={Boolean(error)} className={`${opsField} mt-1.5 ${error ? "!border-clay" : ""}`} />
          </label>
          {error && (
            <p role="alert" className="mt-2 text-sm text-clay-deep">
              {error}
            </p>
          )}
          <button type="submit" disabled={!password || busy} className={`${opsBtn.primary} mt-4`}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-4 rounded-xl border border-moss/60 bg-sage/60 px-4 py-3 text-sm text-forest/80">
          Nothing was lost. The creator you had open (Fatima Bello Beads) is still reserved for you for 10 minutes.
        </p>
      </Frame>
    );

  if (step === "code") {
    const wrong = codeError === "wrong";
    return (
      <Frame>
        <Heading title="Enter your 2-step code" line={backup ? "Type one of the backup codes you saved when you set up 2-step. Each works once." : "Open your authenticator app and type the 6-digit code for FITS Ops."} />
        <form
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault();
            if (wrong) {
              setCode("");
              setCodeError(null);
              return;
            }
            submitCode();
          }}
        >
          {backup ? (
            <label className="block">
              <span className={opsLabel}>Backup code</span>
              <input
                value={code}
                autoFocus
                onChange={(event) => (setCode(event.target.value), setCodeError(null))}
                placeholder="XXXX-XXXX"
                aria-invalid={wrong}
                className={`${opsField} mt-1.5 font-mono uppercase tracking-[0.2em] ${wrong ? "!border-clay" : ""}`}
              />
            </label>
          ) : (
            <CodeBoxes value={code} onChange={(value) => (setCode(value), setCodeError(null))} invalid={wrong} autoFocus label="Six-digit code from your authenticator app" />
          )}
          {wrong ? (
            <div role="alert" className="mt-3 text-sm">
              <p className="text-clay-deep">That code didn&rsquo;t match. {backup ? "Check you typed it exactly." : "Wait for the next one and try again."}</p>
              <p className="text-forest/65">
                {left} {left === 1 ? "try" : "tries"} left — this counts with your password attempts.
              </p>
            </div>
          ) : (
            !backup && (
              <div className="mt-3 flex justify-between text-sm">
                <span className="text-forest/65">
                  Code changes in <strong className="font-semibold text-forest-deep">0:{String(seconds).padStart(2, "0")}</strong>
                </span>
                <button type="button" onClick={() => (setBackup(true), setCode(""))} className="font-semibold text-forest-deep hover:text-clay">
                  Use a backup code
                </button>
              </div>
            )
          )}
          <button type="submit" disabled={!wrong && (backup ? code.trim().length < 8 : code.length < 6) || busy} className={`${opsBtn.primary} mt-5`}>
            {wrong ? "Try again" : busy ? "Checking…" : "Verify"}
          </button>
        </form>
        {(wrong || backup) && (
          <p className="mt-4 flex justify-center gap-5 text-sm font-semibold text-forest-deep">
            {backup ? (
              <button type="button" onClick={() => (setBackup(false), setCode(""), setCodeError(null))} className="hover:text-clay">
                Use the app instead
              </button>
            ) : (
              <button type="button" onClick={() => (setBackup(true), setCode(""), setCodeError(null))} className="hover:text-clay">
                Use a backup code
              </button>
            )}
            <button type="button" onClick={() => setLostPhone(true)} className="hover:text-clay">
              Lost my phone
            </button>
          </p>
        )}
        {lostPhone ? (
          <p className="mt-4 rounded-xl border border-clay/40 bg-clay-wash/50 px-4 py-3 text-sm text-forest/80">
            Ask your ops lead or an admin to reset your 2-step. They&rsquo;ll check it&rsquo;s you on a call first — nobody can reset it by email.
          </p>
        ) : (
          !wrong && (
            <p className="mt-4 rounded-xl border border-clay/40 bg-clay-wash/50 px-4 py-3 text-sm text-forest/80">
              Ops accounts can only use an authenticator app or a security key. Text codes can be intercepted, and these tools move money.
            </p>
          )
        )}
      </Frame>
    );
  }

  return (
    <Frame>
      <Heading title="Sign in" line={`Use your ${OPS_DOMAIN} work email.`} />
      <form
        className="mt-6"
        onSubmit={(event) => {
          event.preventDefault();
          submitPassword();
        }}
      >
        <label className="block">
          <span className={opsLabel}>Work email</span>
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => (setEmail(event.target.value), setError(null))}
            aria-invalid={notWork}
            className={`${opsField} mt-1.5 ${notWork ? "!border-clay" : ""}`}
          />
        </label>
        {notWork && (
          <p role="alert" className="mt-2 text-sm text-clay-deep">
            Only {OPS_DOMAIN} addresses can use ops tools. Are you looking for the creator studio?
          </p>
        )}
        <label className="mt-5 block">
          <span className={opsLabel}>Password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => (setPassword(event.target.value), setError(null))}
            aria-invalid={Boolean(error)}
            className={`${opsField} mt-1.5 ${error ? "!border-clay" : ""}`}
          />
        </label>
        {error ? (
          <p role="alert" className="mt-2 text-sm text-clay-deep">
            {error}
          </p>
        ) : (
          !notWork && (
            <div className="mt-3 flex items-center justify-between gap-3 text-sm">
              <label className="flex items-center gap-2 text-forest/80">
                <input type="checkbox" checked={trust} onChange={(event) => setTrust(event.target.checked)} className="h-5 w-5 accent-[#1E3E33]" />
                Trust this computer for 12 hours
              </label>
              <button type="button" onClick={() => setForgot(true)} className="font-semibold text-forest-deep hover:text-clay">
                Forgot password?
              </button>
            </div>
          )
        )}
        <button type="submit" disabled={notWork || !email.trim() || !password || busy} className={`${opsBtn.primary} mt-5`}>
          {busy ? "Checking…" : "Continue"}
        </button>
      </form>
      {notWork ? (
        <p className="mt-4 flex justify-center gap-5 text-sm font-semibold text-forest-deep">
          <Link href="/studio/login" className="hover:text-clay">
            Go to the creator studio
          </Link>
          <Link href="/" className="hover:text-clay">
            Go to the shop
          </Link>
        </p>
      ) : error ? (
        <p className="mt-4 text-center text-sm">
          <button type="button" onClick={() => setForgot(true)} className="font-semibold text-forest-deep hover:text-clay">
            Forgot password?
          </button>
        </p>
      ) : (
        <p className="mt-5 text-sm text-forest/60">Shared or public computer? Leave &ldquo;trust&rdquo; unticked — you&rsquo;ll be signed out after 30 minutes idle.</p>
      )}
      {forgot && (
        <p role="status" className="mt-4 rounded-xl border border-clay/40 bg-clay-wash/50 px-4 py-3 text-sm text-forest/80">
          Ops passwords are reset by an admin, not by email. Ask your ops lead — they&rsquo;ll check it&rsquo;s you on a call first.
        </p>
      )}
    </Frame>
  );
}
