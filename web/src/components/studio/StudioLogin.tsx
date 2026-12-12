"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import AuthButton from "@/components/auth/AuthButton";
import { Field, PasswordField } from "@/components/auth/Field";
import { OfflineNotice } from "@/components/auth/Notices";
import { useSession } from "@/components/auth/SessionProvider";
import { StudioCard } from "@/components/studio/StudioAuthShell";
import { findAccount, passwordMatches, pause } from "@/data/accounts";
import { PASSWORD_TRIES, isTrusted, savePending } from "@/data/studio";
import { emailError } from "@/lib/auth-validation";
import { useOnline } from "@/lib/use-online";

export default function StudioLogin({ initialEmail = "", next = "/studio" }: { initialEmail?: string; next?: string }) {
  const router = useRouter();
  const { signIn } = useSession();
  const online = useOnline();

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [emailProblem, setEmailProblem] = useState<string | null>(null);
  const [passwordProblem, setPasswordProblem] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [googleNote, setGoogleNote] = useState(false);

  const left = PASSWORD_TRIES - misses;
  const paused = left <= 0;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting || paused) return;

    const badEmail = emailError(email);
    setEmailProblem(badEmail);
    setPasswordProblem(password ? null : "Enter your password.");
    if (badEmail || !password || !online) return;

    setSubmitting(true);
    await pause();

    const account = findAccount(email);
    if (!account || !passwordMatches(account, password)) {
      // One message whether or not the email exists, so the form can't be used
      // to find out who sells on FITS.
      setMisses((count) => count + 1);
      setPassword("");
      setSubmitting(false);
      return;
    }

    // A code on new devices for creators; buyers and trusted computers go straight in.
    if (account.isCreator && !isTrusted(account.email)) {
      savePending({ email: account.email, remember, next });
      router.push(`/studio/login/verify?next=${encodeURIComponent(next)}`);
      return;
    }
    signIn(account.email, { remember });
    router.push(next);
  }

  const forgot = `/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ""}`;

  return (
    <StudioCard>
      <h1 className="font-display text-[1.75rem] leading-tight text-forest-deep sm:text-[1.9rem]">Log in to your studio</h1>
      <p className="mt-2 text-forest/70">Same login you use to shop on FITS.</p>

      {!online && <div className="mt-6"><OfflineNotice /></div>}

      {misses > 0 && (
        <div role="alert" className="mt-6 flex gap-3 rounded-xl border border-clay/50 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">
          <span aria-hidden className="font-bold text-clay">!</span>
          {paused ? (
            <p>
              <strong className="font-semibold text-forest-deep">Log-ins are paused for 15 minutes.</strong> Reset your
              password to get back in sooner.
            </p>
          ) : (
            <p>
              <strong className="font-semibold text-forest-deep">That password didn&rsquo;t match.</strong> {left}{" "}
              {left === 1 ? "try" : "tries"} left before we pause log-ins for 15 minutes.
            </p>
          )}
        </div>
      )}

      <form onSubmit={submit} noValidate className="mt-6">
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          disabled={submitting || paused}
          error={emailProblem}
          onChange={(event) => setEmail(event.target.value)}
        />

        <PasswordField
          className="mt-5"
          autoComplete="current-password"
          placeholder="Your password"
          value={password}
          disabled={submitting || paused}
          error={passwordProblem}
          invalid={misses > 0 && !password}
          onChange={(event) => {
            setPassword(event.target.value);
            setPasswordProblem(null);
          }}
        />

        <div className="mt-3 flex items-center justify-between gap-3 text-sm">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-forest/80">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="h-4 w-4 accent-forest"
            />
            Keep me logged in
          </label>
          <Link
            href={forgot}
            className={`font-medium text-clay hover:text-clay-deep ${misses > 0 ? "underline underline-offset-2" : ""}`}
          >
            Forgot password?
          </Link>
        </div>

        <AuthButton type="submit" className="mt-6" loading={submitting} loadingLabel="Logging you in" disabled={paused}>
          {paused ? "Log-ins paused" : "Log in"}
        </AuthButton>
      </form>

      <div className="my-5 flex items-center gap-4">
        <span className="h-px flex-1 bg-forest/15" />
        <span className="text-sm text-forest/50">or</span>
        <span className="h-px flex-1 bg-forest/15" />
      </div>

      <button
        type="button"
        onClick={() => setGoogleNote(true)}
        disabled={submitting}
        className="flex w-full items-center justify-center gap-3 rounded-full border-2 border-forest/15 bg-white px-6 py-3.5 font-semibold text-forest transition-colors hover:border-forest/30 disabled:opacity-55"
      >
        Continue with Google
      </button>
      {googleNote && (
        <p role="status" className="mt-3 text-center text-sm text-forest/65">
          Google log-in isn&rsquo;t connected yet. Use your email and password for now.
        </p>
      )}

      <p className="mt-6 text-center text-sm text-forest/70">
        New to selling?{" "}
        <Link href="/creators" className="font-semibold text-clay hover:text-clay-deep">
          Open a shop
        </Link>
      </p>
    </StudioCard>
  );
}
