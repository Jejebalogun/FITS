"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import OpsShell, { opsFlash } from "@/components/ops/OpsShell";
import { short$ } from "@/components/ops/promotions/PromoList";
import { startStatus, usePromoMe, usePromos, type LivePromo, type PromoExtra } from "@/components/ops/promotions/usePromos";
import { btn, Callout, monoLabel, naira, opsCard } from "@/components/ops/ui";
import {
  addDays,
  breakdown,
  BUYER_GROUPS,
  CATEGORIES,
  categoryText,
  COMMISSION,
  COUNTRIES,
  countryText,
  dayMonth,
  dealDetail,
  dealText,
  discountOn,
  EXAMPLE_ORDER,
  fitsShare,
  isoDay,
  KINDS,
  likelyCost,
  OPT_OUT_DAYS,
  overCommission,
  overlaps,
  parseDay,
  PAYERS,
  payerText,
  reach,
  spanText,
  today,
  type Promo,
  type PromoKind,
} from "@/data/promotions";

const STEPS = ["Type", "Discount and who pays", "Who it's for", "Dates and budget", "Check and launch"];
const NEXT = ["discount", "who it's for", "dates and budget", "check"];

function blank(me: string): Promo {
  const start = addDays(today(), 7);
  return {
    id: "",
    name: "",
    kind: "percent",
    percent: 10,
    amount: 3_000,
    minOrder: 0,
    maxOff: 0,
    payer: "fits",
    categories: [],
    countries: [],
    buyers: "everyone",
    start: isoDay(start),
    end: isoDay(addDays(start, 6)),
    budget: 0,
    perBuyer: 1,
    autoStop: true,
    warn80: true,
    banner: true,
    email: false,
    status: "draft",
    image: CATEGORIES[0].sample.image,
    spent: 0,
    orders: 0,
    extra: 0,
    createdBy: me,
  };
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "promotion";

export default function PromoWizard() {
  const params = useSearchParams();
  const promos = usePromos();
  const { ready, me, lead } = usePromoMe();
  const draftId = params.get("draft");
  const editId = params.get("edit");
  const sourceId = draftId ?? editId;
  const source = sourceId ? promos.find(sourceId) : undefined;
  const loaded = promos.ready && ready;
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        {!loaded ? (
          <p className="text-forest/70">Loading…</p>
        ) : !lead ? (
          <section className={`${opsCard} p-8`}>
            <h1 className="font-display text-2xl text-forest-deep">Only ops leads can start promotions</h1>
            <p className="mt-1 text-forest/70">A promotion spends FITS money, so a lead sets it up. Ask Tunde B. or Amaka E.</p>
            <Link href="/admin/promotions" className={`${btn.dark} mt-4`}>
              Back to promotions
            </Link>
          </section>
        ) : sourceId && (!source || (draftId && source.status !== "draft") || (editId && source.status === "ended")) ? (
          <section className={`${opsCard} p-8`}>
            <h1 className="font-display text-2xl text-forest-deep">{source ? "This can't be changed now" : "No such promotion"}</h1>
            <p className="mt-1 text-forest/70">{source ? `${source.name} has ${source.status === "ended" ? "ended" : "already been launched"}.` : "It may have been deleted."}</p>
            <Link href={source ? `/admin/promotions/${source.id}` : "/admin/promotions"} className={`${btn.dark} mt-4`}>
              {source ? "Open it" : "Back to promotions"}
            </Link>
          </section>
        ) : (
          <Wizard key={sourceId ?? "new"} initial={source ?? blank(me)} editing={Boolean(editId)} all={promos.all} />
        )}
      </div>
    </OpsShell>
  );
}

function Wizard({ initial, editing, all }: { initial: Promo; editing: boolean; all: LivePromo[] }) {
  const router = useRouter();
  const promos = usePromos();
  const { me, approver } = usePromoMe();
  const [form, setForm] = useState<Promo>(initial);
  const [step, setStep] = useState(editing ? 2 : Math.min(initial.step ?? 1, 5));
  const [tried, setTried] = useState(false);
  const [checked, setChecked] = useState(false);
  const [askApproval, setAskApproval] = useState(Boolean(initial.approvedBy));
  const heading = useRef<HTMLHeadingElement>(null);
  const set = (patch: Partial<Promo>) => setForm((now) => ({ ...now, ...patch }));
  const reached = reach(form);
  const firstCategory = CATEGORIES.find((category) => form.categories.includes(category.key));
  const loss = overCommission(form);
  const others = all.filter((promo) => promo.id !== form.id && ["live", "paused", "scheduled", "approval"].includes(promo.status) && overlaps(form, promo));
  const clash = others[0];
  const creatorsAffected = form.payer !== "fits" && form.kind !== "delivery";
  const earliest = addDays(today(), creatorsAffected ? OPT_OUT_DAYS : 0);

  useEffect(() => {
    heading.current?.focus();
    window.scrollTo({ top: 0 });
  }, [step]);

  // Some kinds fix who pays or who it's for.
  function pickKind(kind: PromoKind) {
    set({ kind, payer: kind === "creator" ? "creator" : kind === "delivery" || kind === "first" ? "fits" : form.payer === "creator" && form.kind === "creator" ? "fits" : form.payer, buyers: kind === "first" ? "first" : form.buyers === "first" && form.kind === "first" ? "everyone" : form.buyers, code: kind === "code" ? (form.code ?? "") : undefined });
  }

  const stepProblem = (at: number): string | null => {
    if (at === 1) return form.name.trim().length < 3 ? "Give it a name buyers will see — at least 3 letters." : null;
    if (at === 2) {
      if (form.kind === "code" && !/^[A-Z0-9]{4,15}$/.test(form.code ?? "")) return "Codes are 4–15 capital letters or numbers, like ADIRE10.";
      if ((form.kind === "percent" || form.kind === "code" || form.kind === "creator") && (form.percent < 1 || form.percent > 70)) return "The discount should be between 1% and 70%.";
      if ((form.kind === "fixed" || form.kind === "first") && form.amount < 500) return "Take at least ₦500 off.";
      if ((form.kind === "fixed" || form.kind === "first") && form.minOrder && form.amount >= form.minOrder) return "The amount off should be less than the minimum order.";
      return null;
    }
    if (at === 3) return !form.categories.length ? "Pick at least one category." : !form.countries.length ? "Pick at least one country." : null;
    return null;
  };

  type Problem = { key: string; text: string };
  const checks: Problem[] = [];
  const start = parseDay(form.start);
  const end = parseDay(form.end);
  if (!editing || form.status === "scheduled" || form.status === "draft") {
    if (start < today()) checks.push({ key: "past", text: `It starts before today. Start on ${dayMonth(isoDay(today()))} or later.` });
    else if (creatorsAffected && start < earliest) checks.push({ key: "notice", text: `Creators need ${OPT_OUT_DAYS} days to opt out — start on ${dayMonth(isoDay(earliest))} or later.` });
  }
  if (end < start) checks.push({ key: "end", text: "It ends before it starts." });
  if (fitsShare(form) > 0 && form.budget < 10_000) checks.push({ key: "budget", text: "Set a budget for FITS's share — at least ₦10,000." });
  if (loss && !askApproval) checks.push({ key: "commission", text: `More than FITS's ${COMMISSION}% commission — FITS would lose ${naira(loss.loss)} on a ${naira(EXAMPLE_ORDER)} order${form.payer === "split" ? " at 50/50" : ""}.` });
  if (clash && !form.stacking) checks.push({ key: "overlap", text: `Overlaps with "${clash.name}" (${spanText(clash.start, clash.end)}).` });

  function next() {
    setTried(true);
    if (step < 4) {
      if (stepProblem(step)) return;
      setTried(false);
      setStep(step + 1);
      return;
    }
    if (step === 4) {
      setChecked(true);
      if (checks.length) return;
      setTried(false);
      setStep(5);
    }
  }

  function save(status: Promo["status"], extra: PromoExtra = {}) {
    const id = form.id || `new-${slug(form.name)}-${Date.now().toString(36).slice(-4)}`;
    const name = form.name.trim() || "Untitled promotion";
    const line = form.line && editing ? form.line : `${categoryText(form.categories) || "Nothing yet"}${form.countries.length && form.countries.length < COUNTRIES.length ? ` · ${countryText(form.countries)}` : ""}`;
    const promo: Promo = { ...form, id, name, line, status, step: status === "draft" ? step : undefined, image: firstCategory?.sample.image ?? form.image, code: form.kind === "code" ? form.code : undefined };
    promos.set((now) => ({
      ...now,
      added: form.id ? now.added : [...now.added, promo],
      changes: { ...now.changes, [id]: { ...now.changes[id], ...promo, ...extra } },
    }));
    return promo;
  }

  function saveDraft() {
    if (editing) return;
    const promo = save("draft");
    opsFlash(`${promo.name} saved as a draft`);
    router.push("/admin/promotions?show=drafts");
  }

  const needsApproval = Boolean(loss && askApproval && !initial.approvedBy);
  const launchNow = form.start <= isoDay(today());
  function launch() {
    if (editing) {
      const promo = save(form.status);
      promos.log("Changed a promotion", promo.name, `${dealDetail(promo)} · ${spanText(promo.start, promo.end)}`);
      opsFlash(`${promo.name} updated`);
      router.push(`/admin/promotions/${promo.id}`);
      return;
    }
    if (needsApproval) {
      const promo = save("approval", { approval: { at: Date.now(), by: me, approver } });
      promos.log("Asked to approve a promotion", promo.name, `${dealDetail(promo)} · FITS loses ${naira(loss!.loss)} an order · for ${approver} to approve`, "money");
      opsFlash(`Sent to ${approver} to approve`);
      router.push(`/admin/promotions/${promo.id}`);
      return;
    }
    const promo = save(startStatus(form));
    promos.log(launchNow ? "Launched a promotion" : "Scheduled a promotion", promo.name, `${dealDetail(promo)} · ${payerText(promo.payer)} · ${spanText(promo.start, promo.end)}`, "money");
    opsFlash(launchNow ? `${promo.name} is live` : `Scheduled for ${dayMonth(promo.start)}${creatorsAffected ? ` — ${reached.creators} creators told` : ""}`);
    router.push(`/admin/promotions/${promo.id}`);
  }

  const problem = tried ? stepProblem(step) : null;
  const title = step === 1 && !form.name ? "What kind of promotion?" : form.name || "New promotion";

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
            <Link href="/admin/promotions" className="hover:text-forest-deep hover:underline">
              Promotions
            </Link>{" "}
            / {editing ? "edit" : "new"}
          </nav>
          <h1 ref={heading} tabIndex={-1} className="font-display text-3xl text-forest-deep outline-none">
            {title}
          </h1>
        </div>
        <div className="flex gap-2">
          {!editing && (
            <button type="button" onClick={saveDraft} className={btn.ghost}>
              Save draft
            </button>
          )}
          <Link href={editing ? `/admin/promotions/${form.id}` : "/admin/promotions"} className={btn.ghost}>
            Cancel
          </Link>
        </div>
      </div>

      <ol className="mt-4 grid grid-cols-5 gap-1.5 sm:gap-2" aria-label="Steps">
        {STEPS.map((label, index) => {
          const at = index + 1;
          const done = at < step;
          return (
            <li key={label} aria-current={at === step ? "step" : undefined}>
              <button type="button" disabled={at >= step} onClick={() => setStep(at)} className="block w-full text-left disabled:cursor-default">
                <span className={`block h-1 rounded-full ${at === step ? "bg-clay" : done ? "bg-forest-deep" : "bg-forest/15"}`} />
                <span className={`mt-2 hidden text-sm sm:block ${at === step ? "text-forest-deep" : done ? "text-forest-deep" : "text-forest/55"}`}>
                  {at} {label}
                </span>
                <span className="sr-only sm:hidden">
                  {at} {label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-sm text-forest/70 sm:hidden">
        Step {step} of 5 · {STEPS[step - 1]}
      </p>

      {step === 4 && checked && checks.length > 0 && (
        <p role="alert" className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 font-semibold text-clay-deep">
          {checks.length === 1 ? "1 thing" : `${checks.length} things`} to fix before this can launch.
        </p>
      )}

      <div className={`mt-4 grid items-start gap-4 ${step === 1 ? "" : "lg:grid-cols-[1fr_21.5rem]"}`}>
        <div className="min-w-0">
          {step === 1 && (
            <>
              <fieldset>
                <legend className="sr-only">Kind of promotion</legend>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {KINDS.map((kind) => {
                    const on = form.kind === kind.key;
                    return (
                      <label key={kind.key} className={`relative cursor-pointer rounded-2xl border-2 bg-white p-4 ${on ? "border-clay" : "border-forest/10 hover:border-forest/30"}`}>
                        <input type="radio" name="kind" checked={on} onChange={() => pickKind(kind.key)} className="peer sr-only" />
                        <span aria-hidden className={`absolute right-4 top-4 flex h-5 w-5 items-center justify-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-forest ${on ? "border-clay" : "border-forest/30"}`}>
                          {on && <span className="h-2.5 w-2.5 rounded-full bg-clay" />}
                        </span>
                        <span className="block pr-8 font-display text-lg text-forest-deep">{kind.label}</span>
                        <span className="mt-1 block text-forest-deep">{kind.line}</span>
                        <span className="mt-2 block text-sm text-forest/60">{kind.example}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              <label className="mt-5 block max-w-xl">
                <span className={monoLabel}>Name · buyers see this</span>
                <input value={form.name} onChange={(event) => set({ name: event.target.value })} placeholder="e.g. Wedding season · jewellery" maxLength={48} className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-forest-deep ${problem ? "border-clay" : "border-forest/20"}`} />
              </label>
            </>
          )}

          {step === 2 && (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                {form.kind === "code" && (
                  <Field label="Code">
                    <input value={form.code ?? ""} onChange={(event) => set({ code: event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} placeholder="ADIRE10" maxLength={15} className={`${inputBox} border-forest/20 font-mono uppercase`} />
                  </Field>
                )}
                {(form.kind === "percent" || form.kind === "code" || form.kind === "creator") && <Percent label="Discount" value={form.percent} onChange={(percent) => set({ percent })} />}
                {(form.kind === "fixed" || form.kind === "first") && <Money label="Amount off" value={form.amount} onChange={(amount) => set({ amount })} placeholder="₦3,000" />}
                <Money label={form.kind === "delivery" ? "Free on orders over" : "Only on orders over"} value={form.minOrder} onChange={(minOrder) => set({ minOrder })} placeholder="No minimum" />
                {(form.kind === "percent" || form.kind === "code" || form.kind === "creator") && <Money label="Most off one order" value={form.maxOff} onChange={(maxOff) => set({ maxOff })} placeholder="No cap" />}
              </div>
              <fieldset className="mt-5">
                <legend className={monoLabel}>Who pays for the {form.kind === "delivery" ? "courier" : "discount"}</legend>
                {form.kind === "delivery" ? (
                  <p className="mt-2 rounded-xl border border-forest/10 bg-white px-4 py-3 text-forest-deep">FITS pays the courier. Creators are paid as usual.</p>
                ) : form.kind === "creator" ? (
                  <p className="mt-2 rounded-xl border border-forest/10 bg-white px-4 py-3 text-forest-deep">The creators who join pay for it — their payout is lower. FITS pays nothing.</p>
                ) : (
                  <div className="mt-2 space-y-2.5">
                    {PAYERS.filter((payer) => payer.key !== "creator" || form.kind !== "first").map((payer) => {
                      const on = form.payer === payer.key;
                      return (
                        <label key={payer.key} className={`flex cursor-pointer items-center gap-4 rounded-xl border-2 bg-white px-4 py-3 ${on ? "border-clay" : "border-forest/10 hover:border-forest/30"}`}>
                          <input type="radio" name="payer" checked={on} onChange={() => set({ payer: payer.key })} className="peer sr-only" />
                          <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-forest ${on ? "border-clay" : "border-forest/30"}`}>
                            {on && <span className="h-2.5 w-2.5 rounded-full bg-clay" />}
                          </span>
                          <span>
                            <span className="block font-semibold text-forest-deep">{payer.label}</span>
                            <span className="block text-sm text-forest/65">{payer.line}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </fieldset>
            </>
          )}

          {step === 3 && (
            <>
              <Chips label="On these categories" items={CATEGORIES.map((category) => ({ key: category.key, label: category.label }))} picked={form.categories} onChange={(categories) => set({ categories })} />
              <Chips label="For buyers in" items={COUNTRIES.map((country) => ({ key: country.key, label: country.label, flag: country.flag }))} picked={form.countries} onChange={(countries) => set({ countries })} />
              <fieldset className="mt-5">
                <legend className={monoLabel}>Which buyers</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {BUYER_GROUPS.map((group) => {
                    const on = form.buyers === group.key;
                    const locked = form.kind === "first" && group.key !== "first";
                    return (
                      <button key={group.key} type="button" aria-pressed={on} disabled={locked} onClick={() => set({ buyers: group.key })} className={chip(on)}>
                        {on && "✓ "}
                        {group.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </>
          )}

          {step === 4 && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Starts · 00:00 WAT">
                  <input type="date" value={form.start} min={editing && form.status !== "scheduled" ? undefined : isoDay(today())} disabled={editing && form.status !== "scheduled"} onChange={(event) => event.target.value && set({ start: event.target.value })} className={`${inputBox} ${checked && checks.some((check) => check.key === "past" || check.key === "notice") ? "border-2 border-clay" : "border-forest/20"}`} />
                </Field>
                <Field label="Ends · 23:59 WAT">
                  <input type="date" value={form.end} min={form.start} onChange={(event) => event.target.value && set({ end: event.target.value })} className={`${inputBox} ${checked && checks.some((check) => check.key === "end") ? "border-2 border-clay" : "border-forest/20"}`} />
                </Field>
                {loss && checked && !askApproval && (form.kind === "percent" || form.kind === "code") && <Percent label="Discount" value={form.percent} onChange={(percent) => set({ percent })} invalid />}
                {fitsShare(form) > 0 || form.kind === "delivery" ? <Money label="Budget — FITS share" value={form.budget} onChange={(budget) => set({ budget })} placeholder="₦800,000" invalid={checked && checks.some((check) => check.key === "budget")} /> : null}
                <Field label="One buyer can use it">
                  <select value={form.perBuyer} onChange={(event) => set({ perBuyer: Number(event.target.value) })} className={`${inputBox} border-forest/20`}>
                    {[1, 2, 3, 5, 0].map((times) => (
                      <option key={times} value={times}>
                        {times ? `${times} time${times === 1 ? "" : "s"}` : "No limit"}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              {checked && checks.length > 0 && (
                <ul className="mt-3 space-y-3">
                  {checks
                    .filter((check) => check.key !== "overlap")
                    .map((check) => (
                      <li key={check.key} className="text-sm text-clay-deep">
                        {check.text}
                        {check.key === "commission" && loss && (
                          <span className="mt-2 flex flex-wrap gap-2">
                            {form.kind !== "fixed" && form.kind !== "first" && (
                              <button type="button" onClick={() => set({ percent: loss.highest })} className={`${btn.ghost} py-1.5 text-sm`}>
                                Lower to {loss.highest}%
                              </button>
                            )}
                            <button type="button" onClick={() => setAskApproval(true)} className={`${btn.ghost} py-1.5 text-sm`}>
                              Ask {approver} to approve
                            </button>
                          </span>
                        )}
                      </li>
                    ))}
                </ul>
              )}

              {checked && clash && (
                <section className={`mt-4 rounded-2xl border-2 bg-white p-4 ${form.stacking ? "border-forest/10" : "border-clay/40"}`}>
                  <h2 className="font-semibold text-forest-deep">
                    <span aria-hidden className="mr-2 text-clay">
                      !
                    </span>
                    Overlaps with &ldquo;{clash.name}&rdquo; ({spanText(clash.start, clash.end)})
                  </h2>
                  <p className="mt-1 text-sm text-forest/75">A buyer {clash.countries.some((key) => key !== "ng") && form.countries.some((key) => key !== "ng") ? "abroad " : ""}would get both. Choose which applies when both match.</p>
                  <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="When both match">
                    {(
                      [
                        ["bigger", "The bigger discount only"],
                        ["both", "Both, added together"],
                      ] as const
                    ).map(([key, label]) => (
                      <button key={key} type="button" aria-pressed={form.stacking === key} onClick={() => set({ stacking: key })} className={form.stacking === key ? btn.dark : btn.ghost}>
                        {label}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <section className={`${opsCard} mt-4 space-y-3 p-4`}>
                <Toggle label="Stop automatically when the budget runs out" on={form.autoStop} onChange={(autoStop) => set({ autoStop })} />
                <Toggle label="Warn me at 80% of budget" on={form.warn80} onChange={(warn80) => set({ warn80 })} />
                <Toggle label="Show a banner on the homepage and category" on={form.banner} onChange={(banner) => set({ banner })} />
                <Toggle label={`Email buyers who saved ${firstCategory ? `a ${firstCategory.label.split(" ")[0].toLowerCase()} piece` : "a piece it covers"}`} on={form.email} onChange={(email) => set({ email })} />
              </section>
              {askApproval && loss && !initial.approvedBy && (
                <div className="mt-3">
                  <Callout tone="green">
                    {approver} will be asked to approve FITS losing {naira(loss.loss)} on a {naira(EXAMPLE_ORDER)} order.{" "}
                    <button type="button" onClick={() => setAskApproval(false)} className="font-semibold text-forest-deep underline">
                      Don&apos;t ask
                    </button>
                  </Callout>
                </div>
              )}
            </>
          )}

          {step === 5 && (
            <>
              <section className={`${opsCard} p-4 sm:p-5`}>
                <h2 className={monoLabel}>The promotion</h2>
                <dl className="mt-3 space-y-2">
                  {[
                    ["Discount", dealDetail(form)],
                    ...(form.kind === "code" ? [["Code", form.code ?? ""]] : []),
                    ["Who pays", payerText(form.kind === "delivery" ? "fits" : form.payer)],
                    ["On", `${categoryText(form.categories)} · ${reached.pieces.toLocaleString("en-NG")} pieces`],
                    ["For", `${countryText(form.countries)} · ${BUYER_GROUPS.find((group) => group.key === form.buyers)?.label.toLowerCase()}`],
                    ["When", spanText(form.start, form.end)],
                    ...(fitsShare(form) > 0 || form.kind === "delivery" ? [["Budget", `${naira(form.budget)} FITS share · ${form.autoStop ? "stops at the cap" : "keeps going past it"}`]] : []),
                    ...(form.stacking ? [["With other promotions", form.stacking === "bigger" ? "The bigger discount only" : "Both, added together"]] : []),
                    ...(loss && askApproval ? [["Approval", initial.approvedBy ? `Approved by ${initial.approvedBy}` : `${approver} approves the ${naira(loss.loss)} loss an order`]] : []),
                  ].map(([label, value]) => (
                    <div key={label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg bg-[#F6EFE5] px-3.5 py-2.5">
                      <dt className="text-forest-deep">{label}</dt>
                      <dd className="text-right font-semibold text-forest-deep">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              {firstCategory && (
                <section className={`${opsCard} mt-4 p-4 sm:p-5`}>
                  <h2 className={monoLabel}>What buyers see</h2>
                  <div className="mt-3 flex items-center gap-4">
                    <span className="relative shrink-0">
                      <Image src={firstCategory.sample.image} alt="" width={90} height={108} className="h-[108px] w-[90px] rounded-lg object-cover" />
                      <span className="absolute left-1.5 top-1.5 rounded bg-clay px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-cream">{form.kind === "delivery" ? "Free delivery" : dealText(form)}</span>
                    </span>
                    <span>
                      <span className="block font-semibold text-forest-deep">{firstCategory.sample.title}</span>
                      {form.kind === "delivery" ? (
                        <span className="block font-display text-xl text-forest-deep">{naira(firstCategory.sample.price)}</span>
                      ) : (
                        <span className="block">
                          <span className="font-display text-xl text-forest-deep">{naira(firstCategory.sample.price - discountOn(form, firstCategory.sample.price))}</span> <span className="text-sm text-forest/55 line-through">{naira(firstCategory.sample.price)}</span>
                        </span>
                      )}
                      <span className="block text-sm text-forest/65">
                        {form.name.split(" · ")[0]} · until {dayMonth(form.end)}
                        {form.kind === "code" && ` · with ${form.code}`}
                      </span>
                    </span>
                  </div>
                </section>
              )}
            </>
          )}

          {problem && (
            <p role="alert" className="mt-3 text-sm font-semibold text-clay-deep">
              {problem}
            </p>
          )}

          {step < 5 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {step > 1 && (
                <button type="button" onClick={() => setStep(step - 1)} className={btn.ghost}>
                  Back
                </button>
              )}
              <button type="button" onClick={next} className={btn.clay}>
                Next — {NEXT[step - 1]}
              </button>
            </div>
          )}
        </div>

        <aside className="min-w-0 space-y-3">
          {step === 2 && form.kind !== "delivery" && <Preview form={form} category={firstCategory?.label.split(" ")[0].toLowerCase()} />}
          {step === 2 && form.payer !== "fits" && form.kind !== "delivery" && <Callout>Creators are told exactly what {form.payer === "split" ? "a split" : "it"} will cost them before the promotion starts, and can opt out.</Callout>}
          {step === 2 && form.kind === "delivery" && (
            <section className={`${opsCard} p-4`}>
              <h2 className={monoLabel}>Courier, roughly</h2>
              <ul className="mt-2 space-y-1.5 text-forest-deep">
                {COUNTRIES.map((country) => (
                  <li key={country.key} className="flex justify-between">
                    <span>{country.label}</span>
                    <span className="font-semibold">{naira(country.delivery)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {step === 3 && (
            <section className={`${opsCard} p-4`}>
              <h2 className={monoLabel}>This reaches</h2>
              <p className="mt-1 font-display text-3xl text-forest-deep">{reached.pieces.toLocaleString("en-NG")} pieces</p>
              <p className="text-forest/70">
                from {reached.creators} creators · about {reached.buyers.toLocaleString("en-NG")} buyers a month
              </p>
              <div className="mt-3">
                <Callout tone="green">Pieces from creators who are on holiday or paused aren&apos;t included.</Callout>
              </div>
            </section>
          )}
          {step === 4 && !checked && (
            <section className={`${opsCard} p-4`}>
              <h2 className={monoLabel}>Likely cost</h2>
              <p className="mt-1 font-display text-3xl text-forest-deep">{naira(likelyCost(form))}</p>
              <p className="text-sm text-forest/70">
                Based on November&apos;s {firstCategory && form.categories.length === 1 ? firstCategory.label.split(" ")[0].toLowerCase() : ""} orders{parseDay(form.start).getMonth() === 11 ? ", plus the usual December rise" : ""}.{" "}
                {form.budget > 0 && (likelyCost(form) <= form.budget ? `The ${naira(form.budget)} cap leaves room for a busy week.` : `That's more than the ${naira(form.budget)} cap — it would stop early.`)}
              </p>
            </section>
          )}
          {step === 4 && checked && checks.some((check) => check.key === "commission") && <Callout>Discounts above the commission are allowed only when the creator pays or a lead approves.</Callout>}
          {step === 5 && (
            <>
              <section className={`${opsCard} p-4`}>
                <h2 className={monoLabel}>Creators</h2>
                <p className="mt-2 text-forest-deep">
                  {creatorsAffected
                    ? `${reached.creators} creators are told today and have until ${dayMonth(isoDay(addDays(parseDay(form.start), -1)))} to opt out. Those who opt out keep their normal prices.`
                    : form.kind === "delivery"
                      ? "Creators aren't affected — FITS pays the courier. They're told today so they can get stock ready."
                      : "Creators are paid as if there was no discount. They're told today so they can get stock ready."}
                </p>
              </section>
              <button type="button" onClick={launch} className={`${btn.clay} w-full py-3.5 text-lg`}>
                {editing ? "Save changes" : needsApproval ? `Send to ${approver} to approve` : launchNow ? "Launch now" : `Schedule for ${dayMonth(form.start)}`}
              </button>
              <button type="button" onClick={() => setStep(4)} className={`${btn.ghost} w-full py-3.5 text-lg`}>
                Back
              </button>
              {fitsShare(form) > 0 && <p className="text-center text-sm text-forest/60">Likely cost {short$(likelyCost(form))} · cap {short$(form.budget)}</p>}
            </>
          )}
        </aside>
      </div>
    </>
  );
}

const inputBox = "mt-1.5 w-full rounded-xl border bg-white px-4 py-3 font-semibold text-forest-deep disabled:bg-forest/[0.03] disabled:text-forest/60";
const chip = (on: boolean) => `rounded-full border px-4 py-2 text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${on ? "border-forest-deep bg-forest-deep text-cream" : "border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={monoLabel}>{label}</span>
      {children}
    </label>
  );
}

function Money({ label, value, onChange, placeholder, invalid }: { label: string; value: number; onChange: (value: number) => void; placeholder: string; invalid?: boolean }) {
  return (
    <Field label={label}>
      <input inputMode="numeric" value={value ? naira(value) : ""} placeholder={placeholder} onChange={(event) => onChange(Number(event.target.value.replace(/[^0-9]/g, "").slice(0, 9)) || 0)} className={`${inputBox} ${invalid ? "border-2 border-clay" : "border-forest/20"}`} />
    </Field>
  );
}

function Percent({ label, value, onChange, invalid }: { label: string; value: number; onChange: (value: number) => void; invalid?: boolean }) {
  return (
    <Field label={label}>
      <span className="relative block">
        <input inputMode="numeric" value={value || ""} onChange={(event) => onChange(Math.min(99, Number(event.target.value.replace(/[^0-9]/g, "").slice(0, 2)) || 0))} className={`${inputBox} pr-10 ${invalid ? "border-2 border-clay" : "border-forest/20"}`} />
        <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 mt-[3px] -translate-y-1/2 font-semibold text-forest/60">
          %
        </span>
      </span>
    </Field>
  );
}

function Chips({ label, items, picked, onChange }: { label: string; items: { key: string; label: string; flag?: string }[]; picked: string[]; onChange: (picked: string[]) => void }) {
  return (
    <fieldset className="mb-5">
      <legend className={monoLabel}>{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((item) => {
          const on = picked.includes(item.key);
          return (
            <button key={item.key} type="button" aria-pressed={on} onClick={() => onChange(on ? picked.filter((key) => key !== item.key) : [...picked, item.key])} className={chip(on)}>
              {on && "✓ "}
              {item.flag && (
                <span aria-hidden className="mr-1">
                  {item.flag}
                </span>
              )}
              {item.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center gap-3 text-left text-forest-deep">
      <span aria-hidden className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${on ? "bg-forest-deep" : "bg-forest/15"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[1.125rem]" : "left-0.5"}`} />
      </span>
      {label}
    </button>
  );
}

function Preview({ form, category }: { form: Promo; category?: string }) {
  const order = breakdown(form);
  return (
    <section className={`${opsCard} p-4`}>
      <h2 className={monoLabel}>
        On a {naira(EXAMPLE_ORDER)} {category ?? ""} order
      </h2>
      <dl className="mt-2 space-y-1.5 text-forest-deep">
        {[
          ["Buyer pays", naira(order.buyerPays)],
          ["Discount", naira(order.discount), "text-clay-deep"],
          ["From FITS", naira(order.fromFits)],
          ["From the creator", naira(order.fromCreator)],
          [`Creator keeps (after ${COMMISSION}%)`, naira(order.creatorKeeps)],
        ].map(([label, value, tone]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt>{label}</dt>
            <dd className={`font-semibold ${tone ?? ""}`}>{value}</dd>
          </div>
        ))}
      </dl>
      {order.fitsKeeps < 0 && <p className="mt-2 text-sm text-clay-deep">FITS loses {naira(-order.fitsKeeps)} on this order.</p>}
    </section>
  );
}
