"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import OpsShell, { opsFlash, opsToast } from "@/components/ops/OpsShell";
import { KWIK_ROUTES } from "@/components/ops/logistics/LogisticsPages";
import { useLogistics, useLogisticsMe, type KwikRoute } from "@/components/ops/logistics/useLogistics";
import { Field, Head, input, ReadOnly, Table, td, tint } from "@/components/ops/logistics/parts";
import { btn, Callout, opsCard, RadioCards, Switch } from "@/components/ops/ui";

const STEPS = ["Courier", "Connect", "Test booking", "Routes"];
const CHECKS = [
  { key: "connect", label: "Connected to Kwik", ok: "220ms" },
  { key: "price", label: "Got a price for Ikeja → Lekki", ok: "₦2,400" },
  { key: "book", label: "Booked a test pickup", ok: "KWK-T-90213", fail: 'Kwik said "pickup account not set up"' },
  { key: "cancel", label: "Cancelled the test pickup", ok: "no charge", skipped: "skipped" },
];
const STEP_MS = 450;

export default function AddCourier() {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [pick, setPick] = useState<string | null>(null);
  const [form, setForm] = useState({ account: "", key: "", use: "Lagos same-day", role: "Backup to GIG" });
  const [tried, setTried] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [shown, setShown] = useState(0);
  const [routes, setRoutes] = useState<KwikRoute[]>([
    { key: "lagos", role: "Main", on: true },
    { key: "ogun", role: "Backup", on: true },
    { key: "nigeria", role: "Backup", on: false },
  ]);
  const [routesTried, setRoutesTried] = useState(false);

  // The test runs one check at a time; the first try fails at the booking.
  useEffect(() => {
    if (step !== 3 || !attempt) return;
    setShown(0);
    const timers = [1, 2, 3, 4].map((count) => window.setTimeout(() => setShown(count), count * STEP_MS));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [step, attempt]);
  const failing = attempt === 1;
  const finished = shown >= 4;
  useEffect(() => {
    if (finished && !failing && step === 3) opsToast("Kwik Delivery connected");
  }, [finished, failing, step]);

  if (!logistics.ready || !who.ready) return <OpsShell>{null}</OpsShell>;
  const trail = [{ label: "Logistics", href: "/admin/logistics" }, { label: "new courier" }];
  const title = step === 1 && !pick ? "Add a courier" : "Connect Kwik Delivery";
  const cancel = (
    <Link href="/admin/logistics" className={btn.ghost}>
      Cancel
    </Link>
  );

  if (!who.lead)
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <Head trail={trail} title="Add a courier">
            {cancel}
          </Head>
          <div className="mt-4">
            <ReadOnly who="an ops lead" />
          </div>
        </div>
      </OpsShell>
    );
  if (logistics.state.kwik)
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <Head trail={trail} title="Add a courier" />
          <section className={`${opsCard} mt-4 p-6`}>
            <p className="text-forest-deep">Kwik Delivery is already connected — the only courier ready to add. Engineering builds the connection before a new one shows here.</p>
            <Link href="/admin/logistics/couriers/kwik" className={`${btn.ghost} mt-4`}>
              See Kwik Delivery
            </Link>
          </section>
        </div>
      </OpsShell>
    );

  const errors = {
    account: /^KWK-[A-Z]+-\d{3,}$/i.test(form.account.trim()) ? null : "Kwik account IDs look like KWK-FITS-3381.",
    key: form.key.startsWith("kwk_live_") && form.key.length >= 20 ? null : "Paste the live key from Kwik — it starts with kwk_live_.",
  };
  function connect() {
    setTried(true);
    if (errors.account || errors.key) return;
    setAttempt(attempt + 1);
    setStep(3);
  }
  function live() {
    setRoutesTried(true);
    const on = routes.filter((route) => route.on);
    if (!on.length) return;
    logistics.set((now) => ({ ...now, kwik: { account: form.account.trim().toUpperCase(), routes, at: Date.now(), by: who.me } }));
    logistics.log("Added a courier", "Kwik Delivery", `${form.account.trim().toUpperCase()} · live on ${on.length} route${on.length > 1 ? "s" : ""} · key ending ${form.key.slice(-4)}`);
    opsFlash(`Kwik Delivery is live on ${on.length} route${on.length > 1 ? "s" : ""}`);
    router.push("/admin/logistics");
  }
  const onCount = routes.filter((route) => route.on).length;

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={trail} title={title}>
          {cancel}
        </Head>
        <ol className="mt-4 grid grid-cols-4 gap-1.5 sm:gap-2" aria-label="Steps">
          {STEPS.map((label, index) => {
            const at = index + 1;
            return (
              <li key={label} aria-current={at === step ? "step" : undefined}>
                <span className={`block h-1 rounded-full ${at === step ? "bg-clay" : at < step ? "bg-forest-deep" : "bg-forest/15"}`} />
                <span className={`mt-2 hidden text-sm sm:block ${at <= step ? "text-forest-deep" : "text-forest/55"}`}>
                  {at} {label}
                </span>
                <span className="sr-only sm:hidden">
                  {at} {label}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-sm text-forest/70 sm:hidden">
          Step {step} of 4 · {STEPS[step - 1]}
        </p>

        {step === 1 && (
          <div className="mt-5 max-w-2xl">
            <RadioCards
              name="courier"
              value={pick}
              onChange={setPick}
              options={[
                { key: "kwik", label: "Kwik Delivery", line: "Lagos same-day · connection built and ready", tag: { text: "Ready", tone: "green" } },
                { key: "aramex", label: "Aramex", line: "International · engineering hasn't built this connection yet", tag: { text: "Not ready", tone: "clay" } },
              ]}
            />
            {pick === "aramex" && <p className="mt-3 text-sm text-clay-deep">Aramex can&apos;t be added yet. Ask engineering to build the connection first — then it shows as ready here.</p>}
            <button type="button" onClick={() => setStep(2)} disabled={pick !== "kwik"} className={`${btn.clay} mt-4`}>
              Next — connect
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="min-w-0 space-y-4">
              <Field label="Account ID">
                <input value={form.account} onChange={(event) => setForm({ ...form, account: event.target.value })} placeholder="KWK-FITS-3381" className={`${input} ${tried && errors.account ? "border-2 border-clay" : "border-forest/20"}`} />
                {tried && errors.account && <span className="mt-1 block text-sm text-clay-deep">{errors.account}</span>}
              </Field>
              <Field label="API key">
                <input value={form.key} onChange={(event) => setForm({ ...form, key: event.target.value.trim() })} placeholder="kwk_live_…" autoComplete="off" spellCheck={false} className={`${input} font-mono ${tried && errors.key ? "border-2 border-clay" : "border-forest/20"}`} />
                {tried && errors.key && <span className="mt-1 block text-sm text-clay-deep">{errors.key}</span>}
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Use for">
                  <input value={form.use} onChange={(event) => setForm({ ...form, use: event.target.value })} className={`${input} border-forest/20`} />
                </Field>
                <Field label="Role">
                  <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} className={`${input} border-forest/20`}>
                    <option>Backup to GIG</option>
                    <option>Main in Lagos</option>
                  </select>
                </Field>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setStep(1)} className={btn.ghost}>
                  Back
                </button>
                <button type="button" onClick={connect} className={btn.clay}>
                  Connect and test
                </button>
              </div>
            </div>
            <div>
              <Callout>Keys are stored encrypted and only shown once. Adding a courier is logged and needs an ops lead.</Callout>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mt-5">
            <section className={`${opsCard} space-y-2 p-4`} aria-live="polite">
              {CHECKS.map((check, index) => {
                const reached = shown > index;
                const failed = failing && check.key === "book" && reached;
                const skipped = failing && check.key === "cancel" && reached;
                return (
                  <div key={check.key} className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 rounded-lg px-3 py-2.5 ${!reached ? `${tint} text-forest/40` : failed ? "bg-clay-wash/60 text-clay-deep" : skipped ? `${tint} text-forest/55` : "bg-sage/50 text-forest-deep"}`}>
                    <span>
                      {!reached ? "· " : failed ? "✕ " : skipped ? "– " : "✓ "}
                      {check.label}
                    </span>
                    <span>{!reached ? "…" : failed ? check.fail : skipped ? check.skipped : check.ok}</span>
                  </div>
                );
              })}
            </section>
            {finished && failing && (
              <>
                <div className="mt-4">
                  <Callout>
                    This usually means Kwik hasn&apos;t linked a pickup address to the FITS account yet. Ask your Kwik contact to add <strong className="font-semibold text-forest-deep">14 Allen Avenue, Ikeja</strong>, then test again. Kwik isn&apos;t live and no orders are affected.
                  </Callout>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setStep(2)} className={btn.ghost}>
                    Back — check the keys
                  </button>
                  <button type="button" onClick={() => setAttempt(attempt + 1)} className={btn.clay}>
                    Test again
                  </button>
                </div>
              </>
            )}
            {finished && !failing && (
              <button type="button" onClick={() => setStep(4)} className={`${btn.clay} mt-4`}>
                Next — choose routes
              </button>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="mt-5">
            <Table label="Routes for Kwik" head={["Route", "Now", "Kwik as", "On"]}>
              {KWIK_ROUTES.map((route) => {
                const row = routes.find((one) => one.key === route.key);
                return (
                  <tr key={route.key} className="border-t border-forest/10">
                    <td className={`${td} font-semibold`}>{route.name}</td>
                    <td className={td}>{route.now}</td>
                    <td className={td}>
                      {!route.available ? (
                        <span className="text-forest/60">Not available</span>
                      ) : row?.on ? (
                        <select aria-label={`Kwik as · ${route.name}`} value={row.role} onChange={(event) => setRoutes(routes.map((one) => (one.key === route.key ? { ...one, role: event.target.value as KwikRoute["role"] } : one)))} className="w-full min-w-[10rem] rounded-xl border border-forest/20 bg-white px-3 py-2.5 font-semibold text-forest-deep">
                          <option>Main</option>
                          <option>Backup</option>
                        </select>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={td}>
                      <Switch on={Boolean(row?.on)} disabled={!route.available} name={`Kwik on ${route.name}`} onChange={(on) => setRoutes(routes.map((one) => (one.key === route.key ? { ...one, on } : one)))} />
                    </td>
                  </tr>
                );
              })}
            </Table>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className={routesTried && !onCount ? "text-clay-deep" : "text-forest/75"}>
                {!onCount ? "Switch on at least one route." : `Kwik starts on ${onCount} route${onCount > 1 ? "s" : ""}.${routes.find((route) => route.key === "lagos")?.on ? " Creators in Lagos see same-day delivery to Lagos buyers." : ""}`}
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setStep(3)} className={btn.ghost}>
                  Back
                </button>
                <button type="button" onClick={live} className={btn.clay}>
                  Make Kwik live
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </OpsShell>
  );
}
