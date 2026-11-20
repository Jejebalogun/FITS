"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useSession } from "@/components/auth/SessionProvider";
import { useStudio } from "@/components/studio/useStudio";
import StudioHeader from "@/components/studio/StudioHeader";
import { findAccount } from "@/data/accounts";
import { SETUP_STEPS, doneLine, getStudioAccount, type StudioAccount } from "@/data/studio";

/**
 * /studio: while the shop is being set up this is the checklist ("Welcome back"),
 * afterwards the dashboard. Signed-out visitors go to the creator log-in.
 */
export default function StudioHome() {
  const { user, ready } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login");
  }, [ready, user, router]);

  const { stage } = useStudio();
  const studio = user ? getStudioAccount(user.email) : undefined;
  // Once setup is handed in, the studio's front page is the dashboard.
  const finished = Boolean(studio && stage && stage !== "setup");

  useEffect(() => {
    if (finished) router.replace("/studio/dashboard");
  }, [finished, router]);

  return (
    <div className="min-h-screen bg-[#F6EFE5]">
      <StudioHeader />
      <main className="mx-auto w-full max-w-[50rem] px-5 py-10 sm:py-14">
        {!ready || !user || finished ? (
          <Skeleton />
        ) : studio ? (
          <Setup studio={studio} firstName={(findAccount(user.email)?.name ?? "").split(" ")[0]} />
        ) : (
          <NoShop email={user.email} />
        )}
      </main>
    </div>
  );
}

function Setup({ studio, firstName }: { studio: StudioAccount; firstName: string }) {
  const theirs = SETUP_STEPS.filter((step) => !step.ours);
  const left = theirs.filter((step) => !studio.done.includes(step.id));
  const current = left[0];
  const minutes = left.reduce((total, step) => total + step.minutes, 0);
  const progress = studio.done.length / SETUP_STEPS.length;

  return (
    <>
      <p className="font-mono text-xs font-bold uppercase tracking-[0.25em] text-clay">
        {left.length > 0 ? `${left.length} ${left.length === 1 ? "step" : "steps"} left` : "In review"}
      </p>
      <h1 className="mt-3 font-display text-4xl text-forest-deep sm:text-[2.75rem]">
        Welcome back{firstName ? `, ${firstName}` : ""}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-forest/70">
        {left.length > 0 ? (
          <>
            Your shop isn&rsquo;t open yet. Everything you&rsquo;ve filled in is saved — this takes about {minutes} more{" "}
            {minutes === 1 ? "minute" : "minutes"}.
          </>
        ) : (
          <>Everything&rsquo;s in. We&rsquo;re looking over your shop and will email you when it&rsquo;s open.</>
        )}
      </p>

      <div
        role="progressbar"
        aria-label="Shop setup"
        aria-valuemin={0}
        aria-valuemax={SETUP_STEPS.length}
        aria-valuenow={studio.done.length}
        className="mt-8 h-2 overflow-hidden rounded-full bg-forest/10"
      >
        <div className="h-full rounded-full bg-forest" style={{ width: `${progress * 100}%` }} />
      </div>

      <ol className="mt-6 space-y-3">
        {SETUP_STEPS.map((step, index) => {
          const done = studio.done.includes(step.id);
          const isCurrent = step === current;
          return (
            <li
              key={step.id}
              className={`flex items-center gap-4 rounded-2xl bg-white px-4 py-4 sm:px-5 ${
                isCurrent ? "border-2 border-clay" : "border border-forest/10"
              }`}
            >
              <Marker number={index + 1} done={done} current={isCurrent} />
              <div className="min-w-0 flex-1">
                <p className={`font-semibold ${done || isCurrent ? "text-forest-deep" : "text-forest/70"}`}>
                  {step.title}
                </p>
                <p className="mt-0.5 text-sm text-forest/65">{done ? doneLine(step.id, studio) : step.todo}</p>
              </div>
              {done && step.href ? (
                <StepLink href={step.href}>Edit</StepLink>
              ) : isCurrent && step.href ? (
                <Link
                  href={step.href}
                  className="shrink-0 rounded-full bg-clay px-5 py-2.5 font-semibold text-cream transition-colors hover:bg-clay-deep"
                >
                  Continue
                </Link>
              ) : null}
            </li>
          );
        })}
      </ol>

      <div className="mt-6 flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-forest/70">Want to look around first? You can add products while you finish.</p>
        <Link href="/studio/dashboard" className="shrink-0 font-semibold text-clay hover:text-clay-deep">
          Skip to my studio <span aria-hidden>&rarr;</span>
        </Link>
      </div>
    </>
  );
}

function Marker({ number, done, current }: { number: number; done: boolean; current: boolean }) {
  if (done) {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-cream">
        <span aria-hidden>✓</span>
        <span className="sr-only">Done:</span>
      </span>
    );
  }
  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
        current ? "bg-clay text-cream" : "border-2 border-forest/15 text-forest/55"
      }`}
    >
      {number}
      {current && <span className="sr-only"> (next)</span>}
    </span>
  );
}

function StepLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="shrink-0 px-2 text-sm font-medium text-forest/75 hover:text-forest">
      {children}
    </Link>
  );
}

/** Signed in with a buyer-only account. */
function NoShop({ email }: { email: string }) {
  return (
    <div className="rounded-3xl border border-forest/10 bg-white p-8 sm:p-10">
      <h1 className="font-display text-3xl text-forest-deep">No shop on this account yet</h1>
      <p className="mt-3 leading-relaxed text-forest/70">
        You&rsquo;re logged in as <strong className="font-semibold text-forest">{email}</strong>, which is set up for
        shopping. Opening a shop uses the same login — your orders and saved pieces stay where they are.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/creators" className="rounded-full bg-clay px-6 py-3 font-semibold text-cream hover:bg-clay-deep">
          Open a shop
        </Link>
        <Link href="/shop" className="rounded-full border-2 border-forest/15 px-6 py-3 font-semibold text-forest hover:border-forest/40">
          Back to shopping
        </Link>
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="h-3 w-28 rounded bg-forest/10" />
      <div className="mt-4 h-10 w-2/3 rounded bg-forest/10" />
      <div className="mt-8 h-2 rounded bg-forest/10" />
      <div className="mt-6 space-y-3">
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="h-[76px] rounded-2xl bg-white" />
        ))}
      </div>
    </div>
  );
}
