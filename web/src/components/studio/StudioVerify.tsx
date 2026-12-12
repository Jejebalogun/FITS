"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";

import AuthButton from "@/components/auth/AuthButton";
import { useSession } from "@/components/auth/SessionProvider";
import { Switch } from "@/components/orders/ui";
import { StudioCard } from "@/components/studio/StudioAuthShell";
import { pause } from "@/data/accounts";
import {
  CODE_TRIES,
  DEMO_LOGIN_CODE,
  RESEND_SECONDS,
  clearPending,
  getStudioAccount,
  maskEmail,
  maskPhone,
  readPending,
  trustDevice,
  type PendingLogin,
} from "@/data/studio";

const EMPTY = ["", "", "", "", "", ""];

export default function StudioVerify() {
  const router = useRouter();
  const { signIn } = useSession();

  const [pending, setPending] = useState<PendingLogin | null>(null);
  const [digits, setDigits] = useState<string[]>(EMPTY);
  const [channel, setChannel] = useState<"sms" | "email">("sms");
  const [trust, setTrust] = useState(true);
  const [misses, setMisses] = useState(0);
  const [wrong, setWrong] = useState(false);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const [checking, setChecking] = useState(false);
  const [sentNote, setSentNote] = useState<string | null>(null);
  const [numberHelp, setNumberHelp] = useState(false);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  // The password step leaves the email behind for this tab; without it there's
  // nothing to check, so back to log in.
  useEffect(() => {
    const stored = readPending();
    if (!stored) router.replace("/studio/login");
    else setPending(stored);
  }, [router]);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  if (!pending) return null;

  const studio = getStudioAccount(pending.email);
  const used = misses >= CODE_TRIES;
  const code = digits.join("");
  const where =
    channel === "sms" ? (studio ? maskPhone(studio.phone) : "your phone") : maskEmail(pending.email);
  const firstEmpty = digits.findIndex((digit) => !digit);

  function focus(index: number) {
    boxes.current[Math.max(0, Math.min(5, index))]?.focus();
  }

  function fill(from: number, typed: string) {
    const clean = typed.replace(/\D/g, "");
    if (!clean) return;
    setWrong(false);
    setDigits((current) => {
      const next = wrong ? [...EMPTY] : [...current];
      const start = wrong ? 0 : from;
      clean.split("").slice(0, 6 - start).forEach((digit, offset) => {
        next[start + offset] = digit;
      });
      return next;
    });
    focus((wrong ? 0 : from) + clean.length);
  }

  function onKey(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace") {
      event.preventDefault();
      setWrong(false);
      setDigits((current) => {
        const next = [...current];
        if (next[index]) next[index] = "";
        else if (index > 0) next[index - 1] = "";
        return next;
      });
      if (!digits[index]) focus(index - 1);
    } else if (event.key === "ArrowLeft") focus(index - 1);
    else if (event.key === "ArrowRight") focus(index + 1);
  }

  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    fill(0, event.clipboardData.getData("text").slice(0, 6));
  }

  function sendNew(nextChannel = channel) {
    setChannel(nextChannel);
    setDigits(EMPTY);
    setMisses(0);
    setWrong(false);
    setWait(RESEND_SECONDS);
    setNumberHelp(false);
    const to =
      nextChannel === "sms" ? (studio ? maskPhone(studio.phone) : "your phone") : maskEmail(pending!.email);
    setSentNote(`New code sent to ${to}.`);
    focus(0);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (checking || used) return;
    if (wrong) {
      // "Try again" clears the boxes rather than resubmitting the same code.
      setWrong(false);
      setDigits(EMPTY);
      focus(0);
      return;
    }
    if (code.length < 6) {
      focus(firstEmpty);
      return;
    }

    setChecking(true);
    setSentNote(null);
    await pause(700);

    if (code === DEMO_LOGIN_CODE) {
      if (trust) trustDevice(pending!.email);
      clearPending();
      signIn(pending!.email, { remember: pending!.remember });
      router.push(pending!.next || "/studio");
      return;
    }
    setMisses((count) => count + 1);
    setWrong(true);
    setChecking(false);
  }

  const left = CODE_TRIES - misses;
  const why = studio?.payoutsAttached
    ? "Your shop has payouts attached, so we ask on new devices."
    : "Your shop is linked to this login, so we ask on new devices.";

  return (
    <StudioCard>
      <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-full bg-forest/[0.07] text-2xl">
        🔒
      </span>

      <h1 className="mt-6 font-display text-3xl text-forest-deep sm:text-[2rem]">Check it&rsquo;s you</h1>
      <p className="mt-2 leading-relaxed text-forest/70">
        We {channel === "sms" ? "texted" : "emailed"} a 6-digit code to{" "}
        <strong className="whitespace-nowrap font-semibold text-forest-deep">{where}</strong>. {why}
      </p>

      <form onSubmit={submit} noValidate className="mt-6">
        <fieldset disabled={checking || used}>
          <legend className="sr-only">Six-digit code</legend>
          <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(node) => {
                  boxes.current[index] = node;
                }}
                value={digit}
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                autoFocus={index === 0}
                aria-label={`Digit ${index + 1}`}
                aria-invalid={wrong || undefined}
                maxLength={6}
                onChange={(event) => fill(index, event.target.value.replace(digit, "") || event.target.value)}
                onKeyDown={(event) => onKey(index, event)}
                onPaste={onPaste}
                onFocus={(event) => event.target.select()}
                className={`h-14 w-full min-w-0 rounded-xl border-2 bg-white text-center font-display text-2xl text-forest-deep caret-clay outline-none transition-colors sm:h-16 ${
                  wrong ? "border-clay" : "border-forest/15 focus:border-forest-deep"
                } disabled:bg-white/60`}
              />
            ))}
          </div>
        </fieldset>

        <div aria-live="polite" className="mt-3 min-h-[1.25rem] text-sm">
          {used ? (
            <p className="text-clay-deep">
              That&rsquo;s {CODE_TRIES} wrong codes, so this one has stopped working. Send a new code to try again.
            </p>
          ) : wrong ? (
            <p className="text-clay-deep">
              That code didn&rsquo;t match. {left} {left === 1 ? "try" : "tries"} left — check you&rsquo;re using the
              newest {channel === "sms" ? "text" : "email"}.
            </p>
          ) : sentNote ? (
            <p className="text-forest/70">{sentNote}</p>
          ) : wait > 0 ? (
            <p className="text-forest/55">Resend in 0:{String(wait).padStart(2, "0")}</p>
          ) : (
            <p className="text-forest/55">
              Didn&rsquo;t get it?{" "}
              <button type="button" onClick={() => sendNew()} className="font-semibold text-clay hover:text-clay-deep">
                Send a new code
              </button>
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-forest/10 bg-white px-4 py-3">
          <span className="text-sm text-forest">Trust this computer for 30 days</span>
          <Switch checked={trust} onChange={setTrust} label="Trust this computer for 30 days" hideLabel />
        </div>

        {used ? (
          <AuthButton type="button" className="mt-5" onClick={() => sendNew()}>
            Send a new code
          </AuthButton>
        ) : (
          <AuthButton
            type="submit"
            className="mt-5"
            loading={checking}
            loadingLabel="Checking"
            disabled={!wrong && code.length < 6}
          >
            {wrong ? "Try again" : "Confirm"}
          </AuthButton>
        )}
      </form>

      <div className="mt-5 flex items-center justify-between gap-4 text-sm">
        {used ? (
          <span />
        ) : wrong ? (
          <button type="button" onClick={() => sendNew()} className="font-semibold text-clay hover:text-clay-deep">
            Send a new code
          </button>
        ) : (
          <button
            type="button"
            onClick={() => sendNew(channel === "sms" ? "email" : "sms")}
            className="font-semibold text-clay hover:text-clay-deep"
          >
            {channel === "sms" ? "Send it by email instead" : "Text it to me instead"}
          </button>
        )}
        {channel === "sms" && (
          <button
            type="button"
            aria-expanded={numberHelp}
            onClick={() => setNumberHelp((open) => !open)}
            className="font-medium text-forest/75 hover:text-forest"
          >
            Wrong number?
          </button>
        )}
      </div>

      {numberHelp && (
        <p className="mt-4 rounded-xl bg-forest/[0.05] px-4 py-3 text-sm leading-relaxed text-forest/75">
          To change it, log in on a computer you&rsquo;ve used before and update the number in your studio settings.
          Until then, have the code sent by email instead.
        </p>
      )}
    </StudioCard>
  );
}
