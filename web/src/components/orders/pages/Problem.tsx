"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { CaseReason, CaseRemedy, MeasurementCheck } from "@/components/marketplace/ShopperProvider";
import { ParcelGate, ParcelLayout, type LoadedParcel } from "@/components/orders/ParcelPage";
import { parcelHref } from "@/components/orders/status";
import { Action, Card, ChoiceCard, Eyebrow, Facts, Note, PhotoPicker } from "@/components/orders/ui";
import {
  CASE_REPLY_HOURS,
  REASONS,
  REMEDIES,
  caseContext,
  judge,
  newCaseId,
  pieceName,
  reasonTitle,
} from "@/lib/cases";
import { dateOf, formatDay, isCustom, isMadeToOrder, money, parcelTotal } from "@/lib/orders";

type PageProps = { orderId: string; slug: string };

const ORDER: CaseReason[] = ["fit", "described", "damaged", "wrong", "missing-part", "never-came"];
const FIELDS = [
  ["bust", "Bust"],
  ["waist", "Waist"],
  ["hips", "Hips"],
  ["length", "Length"],
] as const;
const NOTE_MAX = 600;

export function ProblemPage(props: PageProps) {
  return <ParcelGate {...props}>{(view) => <Problem view={view} />}</ParcelGate>;
}

function Problem({ view }: { view: LoadedParcel }) {
  const { order, parcel, stage } = view;
  const custom = isCustom(parcel);
  const [step, setStep] = useState<1 | 2 | "missing">(1);
  const [reason, setReason] = useState<CaseReason | null>(null);
  const piece = pieceName(parcel);
  const short = parcel.creator.shortName;
  const held = money(order, parcelTotal(order, parcel));

  if (stage.kind === "problem") {
    return (
      <ParcelLayout view={view} crumb="Report a problem" title="A case is already open" subtitle={`About the ${piece} from ${short}.`}>
        <Action href={parcelHref(order, parcel, "case")}>Open the case</Action>
      </ParcelLayout>
    );
  }
  if (stage.kind !== "delivered") {
    return (
      <ParcelLayout view={view} crumb="Report a problem" title={`What's wrong with the ${piece}?`}>
        <Card>
          <p className="text-lg text-forest/80">
            {stage.kind === "confirmed"
              ? "You've confirmed this piece arrived, so the payment has gone to the creator. For a fault that showed up later, FITS support can still help."
              : `You can report a problem once the ${piece} has been delivered. Until then, ${short} is the person to ask.`}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Action href={`/orders/${order.id}/help`}>Help with this order</Action>
            <Action variant="secondary" href={parcelHref(order, parcel)}>
              Back to my order
            </Action>
          </div>
        </Card>
      </ParcelLayout>
    );
  }

  if (step === "missing") return <Missing view={view} onBack={() => setStep(1)} />;
  if (step === 2 && reason) return <Details view={view} reason={reason} onBack={() => setStep(1)} />;

  return (
    <ParcelLayout
      view={view}
      crumb="Report a problem"
      title={`What’s wrong with the ${piece}?`}
      subtitle={`Pick the closest one. Your ${held} stays held while it’s sorted out.`}
      chip="Step 1 of 2"
      aside={{ status: { text: "Delivered", tone: "forest" }, money: stays(short) }}
    >
      <fieldset>
        <legend className="sr-only">What&rsquo;s wrong</legend>
        <div className="grid gap-4 md:grid-cols-2">
          {ORDER.map((key) => (
            <ChoiceCard
              key={key}
              name="problem"
              checked={reason === key}
              onChange={() => setReason(key)}
              title={reasonTitle(key, custom)}
              sub={REASONS[key].sub}
            />
          ))}
        </div>
      </fieldset>
      {isMadeToOrder(parcel) && (
        <Note className="mt-5">
          Made-to-order pieces can&rsquo;t be returned just because you&rsquo;ve changed your mind — they were made
          for you. Anything that doesn&rsquo;t match what you ordered is covered.{" "}
          <Link href={`/orders/${order.id}/help`} className="font-medium text-clay underline hover:text-clay-deep">
            How problems are handled
          </Link>
        </Note>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Action disabled={!reason} onClick={() => setStep(reason === "never-came" ? "missing" : 2)}>
          Continue
        </Action>
        <Action variant="secondary" href={parcelHref(order, parcel)}>
          Back to my order
        </Action>
      </div>
    </ParcelLayout>
  );
}

function stays(short: string) {
  return {
    title: "Your money stays held",
    body: `${short} isn't paid while a problem is open. Reporting one can't cost you anything.`,
  };
}

function Details({ view, reason, onBack }: { view: LoadedParcel; reason: CaseReason; onBack: () => void }) {
  const { order, parcel, patch } = view;
  const router = useRouter();
  const ctx = caseContext(order, parcel);
  const { short } = ctx;
  const measured = parcel.lines.find((item) => item.line.measurements)?.line.measurements ?? null;
  const showChecks = reason === "fit" && measured;

  const [photos, setPhotos] = useState(0);
  const [note, setNote] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [prefer, setPrefer] = useState<CaseRemedy>("fix");
  const [tried, setTried] = useState(false);
  const noteMissing = note.trim().length < 10;

  const checks: MeasurementCheck[] = measured
    ? FIELDS.filter(([key]) => values[key]?.trim()).map(([key, label]) => ({
        field: label,
        asked: `${measured[key]} ${measured.unit}`,
        measured: `${values[key].trim()} ${measured.unit}`,
      }))
    : [];

  return (
    <ParcelLayout
      view={view}
      crumb="Report a problem"
      title="Show us what happened"
      subtitle={
        showChecks
          ? "Photos and the exact measurement are what settle this quickly."
          : "Photos and a few words are what settle this quickly."
      }
      chip="Step 2 of 2"
      aside={{ status: { text: "Delivered", tone: "forest" }, money: stays(short) }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setTried(true);
          if (noteMissing) return;
          patch({
            case: {
              id: newCaseId(),
              reason,
              openedAt: new Date().toISOString(),
              note: note.trim(),
              photos,
              checks: checks.length ? checks : undefined,
              prefer,
            },
          });
          router.push(parcelHref(order, parcel, "case"));
        }}
        className="grid items-start gap-5 xl:grid-cols-2"
      >
        <div className="space-y-5">
          <Card>
            <Eyebrow>Photos · {photos} of up to 6</Eyebrow>
            <div className="mt-4">
              <PhotoPicker max={6} count={photos} onCount={setPhotos} />
            </div>
            <p className="mt-4 text-forest/70">
              {showChecks
                ? "Best: one photo being worn, and one laid flat next to a tape measure."
                : reason === "damaged"
                  ? "Best: the damage up close, and the packaging it came in."
                  : "Best: the whole piece, and a close-up of what's wrong."}
            </p>
          </Card>
          {showChecks && measured && (
            <Card>
              <Eyebrow>Which measurement is off?</Eyebrow>
              <table className="mt-4 w-full text-left">
                <thead>
                  <tr className="border-b border-forest/10 text-sm text-forest/60">
                    <th className="pb-2.5 font-medium">Measurement</th>
                    <th className="pb-2.5 font-medium">You asked for</th>
                    <th className="pb-2.5 font-medium">It measures</th>
                    <th className="pb-2.5">
                      <span className="sr-only">Result</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {FIELDS.map(([key, label]) => {
                    const result = values[key] ? judge(measured[key], values[key], measured.unit) : null;
                    return (
                      <tr key={key} className="border-b border-forest/10 last:border-0">
                        <th scope="row" className="py-3 font-normal text-forest">
                          {label}
                        </th>
                        <td className="py-3 text-forest">
                          {measured[key]} {measured.unit}
                        </td>
                        <td className="py-3">
                          <label className="flex items-center gap-1.5">
                            <span className="sr-only">{label} measures</span>
                            <input
                              inputMode="decimal"
                              value={values[key] ?? ""}
                              onChange={(event) =>
                                setValues((current) => ({ ...current, [key]: event.target.value.replace(/[^\d.]/g, "") }))
                              }
                              placeholder="—"
                              className={`h-10 w-20 rounded-lg border px-3 outline-none focus:border-forest ${
                                result && !result.ok ? "border-clay text-clay-deep" : "border-forest/20 text-forest"
                              }`}
                            />
                            <span className="text-sm text-forest/60">{measured.unit}</span>
                          </label>
                        </td>
                        <td className={`py-3 text-sm ${result && !result.ok ? "font-medium text-clay-deep" : "text-forest/70"}`}>
                          {result ? `${result.ok ? "✓ " : ""}${result.text}` : ""}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="mt-4 text-sm text-forest/60">The measurements from your order are attached automatically.</p>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          <Card>
            <label htmlFor="case-note">
              <Eyebrow as="p">Tell {short} what happened</Eyebrow>
            </label>
            <textarea
              id="case-note"
              value={note}
              onChange={(event) => setNote(event.target.value.slice(0, NOTE_MAX))}
              rows={4}
              aria-invalid={tried && noteMissing}
              aria-describedby="case-note-help"
              placeholder={
                showChecks
                  ? "Which part doesn't fit, and by how much?"
                  : "What's different from what you ordered?"
              }
              className={`mt-4 w-full rounded-xl border px-5 py-4 text-lg text-forest outline-none focus:border-2 focus:border-forest ${
                tried && noteMissing ? "border-clay" : "border-forest/20"
              }`}
            />
            <div id="case-note-help" className="mt-1 flex justify-between gap-3 text-sm">
              <span className={tried && noteMissing ? "font-medium text-clay-deep" : "text-forest/55"}>
                {tried && noteMissing ? "Add a sentence or two, so it's clear what's wrong." : ""}
              </span>
              <span className="text-forest/55">
                {note.length} / {NOTE_MAX}
              </span>
            </div>
          </Card>
          <Card>
            <fieldset>
              <legend>
                <Eyebrow as="p">What would put it right?</Eyebrow>
              </legend>
              <div className="mt-4 space-y-3">
                {(["fix", "partial", "full"] as CaseRemedy[]).map((remedy) => (
                  <ChoiceCard
                    key={remedy}
                    name="remedy"
                    checked={prefer === remedy}
                    onChange={() => setPrefer(remedy)}
                    title={
                      remedy === "fix"
                        ? reason === "fit" && ctx.custom
                          ? "Alter it"
                          : reason === "missing-part"
                            ? "Send what's missing"
                            : "Replace it"
                        : REMEDIES[remedy].title
                    }
                    sub={
                      remedy === "fix" && reason === "missing-part"
                        ? `${short} posts the missing part at no cost`
                        : REMEDIES[remedy].sub(ctx)
                    }
                  />
                ))}
              </div>
            </fieldset>
            <p className="mt-4 text-forest/60">
              This tells {short} what you&rsquo;d prefer. {short} can offer something else.
            </p>
          </Card>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Action type="submit">Open a case</Action>
            <p className="text-forest/70">
              {short} is told straight away and has {CASE_REPLY_HOURS} hours to reply.
            </p>
          </div>
          <button type="button" onClick={onBack} className="font-medium text-forest/60 hover:text-forest">
            ← Pick a different problem
          </button>
        </div>
      </form>
    </ParcelLayout>
  );
}

const CHECKS = [
  "Behind bins, plants or a side gate",
  "With a neighbour on either side",
  "Building reception or post room",
  "Someone else at home took it in",
];

function Missing({ view, onBack }: { view: LoadedParcel; onBack: () => void }) {
  const { order, parcel, stage, patch } = view;
  const router = useRouter();
  const [checked, setChecked] = useState<string[]>([]);
  const piece = pieceName(parcel);
  const delivered = stage.milestones.delivered ? dateOf(order, stage.milestones.delivered) : null;
  const door = order.address.split(",")[0];

  return (
    <ParcelLayout
      view={view}
      crumb="Report a problem"
      title={`Let’s find your ${piece}`}
      subtitle="DHL marked it as delivered. Here’s what they recorded."
      aside={{
        status: { text: "Marked delivered · not received", tone: "clay" },
        money: stays(parcel.creator.shortName),
      }}
    >
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Card>
          <Eyebrow>What DHL recorded</Eyebrow>
          <div className="mt-4">
            <Facts
              rows={[
                {
                  label: "Delivered",
                  value: delivered
                    ? `${formatDay(delivered, true)}, ${delivered.toTimeString().slice(0, 5)}`
                    : "—",
                },
                { label: "Left at", value: `Front door, ${door}` },
                { label: "Signed by", value: "No signature taken", tone: "clay" },
              ]}
            />
          </div>
          <div className="relative mt-5 flex h-56 items-end rounded-2xl bg-sand/70 p-4">
            <span className="rounded-lg bg-white/80 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.2em] text-forest/70">
              DHL&rsquo;s photo at delivery
            </span>
          </div>
        </Card>
        <Card>
          <fieldset>
            <legend>
              <Eyebrow as="p">Worth a quick check first</Eyebrow>
            </legend>
            <ul className="mt-4 space-y-3">
              {CHECKS.map((item) => (
                <li key={item}>
                  <label className="flex cursor-pointer items-center gap-3 text-lg text-forest">
                    <input
                      type="checkbox"
                      checked={checked.includes(item)}
                      onChange={() =>
                        setChecked((current) =>
                          current.includes(item) ? current.filter((value) => value !== item) : [...current, item],
                        )
                      }
                      className="h-6 w-6 rounded border-forest/30 accent-forest"
                    />
                    {item}
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
          <div className="mt-6 border-t border-forest/10 pt-6">
            <h2 className="text-xl font-semibold text-forest">Still can&rsquo;t find it?</h2>
            <Action
              className="mt-4 w-full"
              onClick={() => {
                patch({
                  case: {
                    id: newCaseId(),
                    reason: "never-came",
                    openedAt: new Date().toISOString(),
                    note: checked.length ? `Checked: ${checked.join("; ").toLowerCase()}.` : "",
                    photos: 0,
                  },
                });
                router.push(parcelHref(order, parcel, "case"));
              }}
            >
              Report it missing
            </Action>
            <p className="mt-3 text-forest/65">
              We&rsquo;ll ask DHL for GPS proof of delivery. If they can&rsquo;t show it reached you, you get the full{" "}
              {money(order, parcelTotal(order, parcel))} back within 5 working days.
            </p>
          </div>
          <button type="button" onClick={onBack} className="mt-4 font-medium text-forest/60 hover:text-forest">
            ← It&rsquo;s something else
          </button>
        </Card>
      </div>
    </ParcelLayout>
  );
}
