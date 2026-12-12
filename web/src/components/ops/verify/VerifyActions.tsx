"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import OpsShell, { opsFlash } from "@/components/ops/OpsShell";
import { useOps } from "@/components/ops/useOps";
import { useVerify } from "@/components/ops/verify/useVerify";
import { CaseHeader } from "@/components/ops/verify/VerifyCase";
import { monoLabel, opsCard } from "@/components/ops/verify/VerifyQueue";
import { ASK_OPTIONS, askMessage, FEE, REJECT_REASONS, rejectMessage, type Applicant, type AskKey, type RejectKey } from "@/data/verification";

const naira = `₦${FEE.toLocaleString("en-NG")}`;

function Happens({ items }: { items: string[] }) {
  return (
    <section className={`${opsCard} p-5`}>
      <h2 className={monoLabel}>What happens</h2>
      <ul className="mt-3 space-y-2 text-forest-deep">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span aria-hidden className="text-forest/50">
              ·
            </span>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Locked({ applicant }: { applicant: Applicant }) {
  const router = useRouter();
  return (
    <section className={`${opsCard} p-6`}>
      <p className="font-semibold text-forest-deep">This case has already been decided.</p>
      <button type="button" onClick={() => router.push(`/admin/verification/${applicant.id}?tab=history`)} className="mt-3 font-semibold text-clay hover:text-clay-deep">
        See what happened
      </button>
    </section>
  );
}

/** /admin/verification/[id]/ask */
export function AskPage({ applicant }: { applicant: Applicant }) {
  const router = useRouter();
  const ops = useOps();
  const verify = useVerify();
  const [picked, setPicked] = useState<AskKey[]>(applicant.askFor ?? []);
  const [message, setMessage] = useState(() => askMessage(applicant, applicant.askFor ?? []));
  const [edited, setEdited] = useState(false);
  const [error, setError] = useState(false);
  const first = applicant.first;

  function toggle(key: AskKey) {
    const next = picked.includes(key) ? picked.filter((item) => item !== key) : [...picked, key];
    setPicked(next);
    setError(false);
    if (!edited) setMessage(askMessage(applicant, next));
  }

  function send() {
    if (!picked.length || !message.trim()) return setError(true);
    verify.decide(applicant.id, { kind: "asked", at: Date.now(), by: ops.account?.email ?? "", items: picked, message: message.trim() });
    const what = picked.map((key) => ASK_OPTIONS.find((option) => option.id === key)!.short);
    const asked = `Asked ${first} for ${what[0]}${what.length > 1 ? ` and ${what.length - 1} more` : ""}`;
    const next = verify.nextOldest(applicant.id);
    if (next) {
      opsFlash(`${asked} — opening ${next.shop} next`);
      router.push(`/admin/verification?opening=${next.id}`);
    } else {
      opsFlash(`${asked} — that was the last one`);
      router.push("/admin/verification");
    }
  }

  return (
    <OpsShell>
      <CaseHeader applicant={applicant} tab="identity" ticks={verify.ticksFor(applicant)} onTab={(tab) => router.push(`/admin/verification/${applicant.id}?tab=${tab}`)} />
      <div className="mx-auto mt-6 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22.5rem]">
        {verify.decided(applicant.id) ? (
          <Locked applicant={applicant} />
        ) : (
          <form
            id="ask"
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
          >
            <h2 className="font-display text-2xl text-forest-deep">What does {first} need to send?</h2>
            <p className="mt-1 text-forest/70">
              {first} gets a text and an email with a link straight to the right step. Nothing else {first} sent is lost.
            </p>
            <fieldset className="mt-4 grid gap-2.5 sm:grid-cols-2">
              <legend className="sr-only">Ask for</legend>
              {ASK_OPTIONS.map((option) => {
                const on = picked.includes(option.id);
                return (
                  <label key={option.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 bg-white px-4 py-3 font-semibold text-forest-deep ${on ? "border-clay" : "border-forest/10 hover:border-forest/30"}`}>
                    <input type="checkbox" checked={on} onChange={() => toggle(option.id)} className="peer sr-only" />
                    <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs peer-focus-visible:ring-2 peer-focus-visible:ring-forest ${on ? "bg-forest-deep text-cream" : "border border-forest/25"}`}>
                      {on && "✓"}
                    </span>
                    {option.label(first)}
                  </label>
                );
              })}
            </fieldset>
            <label className="mt-5 block">
              <span className={monoLabel}>Message to {first} · you can edit it</span>
              <textarea
                value={message}
                onChange={(event) => {
                  setMessage(event.target.value);
                  setEdited(true);
                  setError(false);
                }}
                rows={5}
                className="mt-2 w-full rounded-xl border-2 border-forest/15 bg-white px-4 py-3 text-forest-deep outline-none focus:border-forest-deep"
              />
            </label>
            {error && (
              <p role="alert" className="mt-2 text-sm text-clay-deep">
                {picked.length ? "Write a line for the creator before sending." : `Tick what ${first} needs to send.`}
              </p>
            )}
          </form>
        )}
        <aside className="space-y-4">
          <Happens items={[`The case leaves the queue and waits for ${first}`, `The SLA clock stops until ${first} replies`, `When ${first} resubmits it comes back to the top`, "No reply in 14 days — closed, fee refunded"]} />
          <button type="submit" form="ask" disabled={Boolean(verify.decided(applicant.id))} className="w-full rounded-xl bg-clay px-4 py-3 font-semibold text-cream hover:bg-clay-deep disabled:opacity-50">
            Send request
          </button>
          <button type="button" onClick={() => router.push(`/admin/verification/${applicant.id}`)} className="w-full rounded-xl border border-forest/20 bg-white px-4 py-3 font-semibold text-forest-deep hover:border-forest/50">
            Cancel
          </button>
        </aside>
      </div>
    </OpsShell>
  );
}

/** /admin/verification/[id]/reject */
export function RejectPage({ applicant }: { applicant: Applicant }) {
  const router = useRouter();
  const ops = useOps();
  const verify = useVerify();
  const [reason, setReason] = useState<RejectKey | null>(applicant.reject?.reason ?? null);
  const [line, setLine] = useState(applicant.reject?.line ?? "");
  const [error, setError] = useState(false);
  const first = applicant.first;
  const picked = REJECT_REASONS.find((item) => item.id === reason);

  function reject() {
    if (!reason) return setError(true);
    verify.decide(applicant.id, { kind: "rejected", at: Date.now(), by: ops.account?.email ?? "", reason, message: rejectMessage(reason, line) });
    router.push(`/admin/verification?rejected=${applicant.id}`);
  }

  const happens = [
    picked?.refund === false ? `The ${naira} fee isn't refunded` : `${naira} refunded to ${first}'s card within 5 days`,
    ...(reason === "fake" ? ["This NIN and phone can't be used to apply again"] : []),
    `${first} can appeal once within 30 days`,
    ...(reason === "fake" ? [] : [`${first} can apply again with different work`]),
    "Logged with your reason",
  ];

  return (
    <OpsShell>
      <CaseHeader applicant={applicant} tab="craft" ticks={verify.ticksFor(applicant)} onTab={(tab) => router.push(`/admin/verification/${applicant.id}?tab=${tab}`)} />
      <div className="mx-auto mt-6 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22.5rem]">
        {verify.decided(applicant.id) ? (
          <Locked applicant={applicant} />
        ) : (
          <form
            id="reject"
            onSubmit={(event) => {
              event.preventDefault();
              reject();
            }}
          >
            <h2 className="font-display text-2xl text-forest-deep">Why can&rsquo;t {applicant.shop} sell on FITS?</h2>
            <p className="mt-1 text-forest/70">{first} sees the reason in plain words. The fee follows the reason — refunded unless the documents or work were fake.</p>
            <fieldset className="mt-4 space-y-2.5">
              <legend className="sr-only">Reason</legend>
              {REJECT_REASONS.map((item) => {
                const on = reason === item.id;
                return (
                  <label key={item.id} className={`flex cursor-pointer items-center gap-4 rounded-xl border-2 bg-white px-4 py-3 ${on ? "border-clay" : "border-forest/10 hover:border-forest/30"}`}>
                    <input type="radio" name="reason" checked={on} onChange={() => (setReason(item.id), setError(false))} className="peer sr-only" />
                    <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-forest ${on ? "border-clay" : "border-forest/30"}`}>
                      {on && <span className="h-2.5 w-2.5 rounded-full bg-clay" />}
                    </span>
                    <span className="flex-1">
                      <span className="block font-semibold text-forest-deep">{item.label}</span>
                      <span className="block text-sm text-forest/65">{item.line}</span>
                    </span>
                    <span className={`font-mono text-[11px] font-bold uppercase tracking-[0.1em] ${item.refund ? "text-forest-deep" : "text-clay"}`}>{item.refund ? "Refunded" : "Kept"}</span>
                  </label>
                );
              })}
            </fieldset>
            {error && (
              <p role="alert" className="mt-2 text-sm text-clay-deep">
                Pick the reason {first} will see.
              </p>
            )}
            <label className="mt-5 block">
              <span className={monoLabel}>A line for {first} · optional</span>
              <textarea value={line} onChange={(event) => setLine(event.target.value)} rows={3} placeholder="Anything that would help next time" className="mt-2 w-full rounded-xl border-2 border-forest/15 bg-white px-4 py-3 text-forest-deep outline-none placeholder:text-forest/40 focus:border-forest-deep" />
            </label>
          </form>
        )}
        <aside className="space-y-4">
          <Happens items={happens} />
          <button type="submit" form="reject" disabled={Boolean(verify.decided(applicant.id))} className="w-full rounded-xl border border-clay/50 bg-clay-wash/60 px-4 py-3 font-semibold text-clay-deep hover:border-clay disabled:opacity-50">
            {picked?.refund === false ? "Reject — fee kept" : `Reject and refund ${naira}`}
          </button>
          <button type="button" onClick={() => router.push(`/admin/verification/${applicant.id}`)} className="w-full rounded-xl border border-forest/20 bg-white px-4 py-3 font-semibold text-forest-deep hover:border-forest/50">
            Cancel
          </button>
        </aside>
      </div>
    </OpsShell>
  );
}
