"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import OpsShell, { opsFlash, opsToast } from "@/components/ops/OpsShell";
import { useDelivery } from "@/components/ops/delivery/useDelivery";
import { clock, close, courierStatus, HELD_FOR_DHL, OUTAGE_AGO, when } from "@/components/ops/logistics/LogisticsHome";
import { gigState, useLogistics, useLogisticsMe } from "@/components/ops/logistics/useLogistics";
import { Field, Head, input, Line, Missing, Modal, ReadOnly, Side, Table, td, tint } from "@/components/ops/logistics/parts";
import { btn, Callout, monoLabel, naira, opsCard, RadioCards, Switch } from "@/components/ops/ui";
import {
  COURIER_NAMES,
  CUSTOMS_CODES,
  FAILED,
  HS,
  inCurrency,
  inside,
  millions,
  money,
  RATE_CHANGE,
  RETURN_PAYERS,
  RETURN_RULES,
  REFUND_UNDER,
  rise,
  short,
  signed,
  SIZES,
  type Courier,
  type Route,
  type Size,
} from "@/data/logistics";

const home = { label: "Logistics", href: "/admin/logistics" };
const backupOf: Record<string, string> = { gig: "Sendbox", sendbox: "GIG Logistics", kwik: "GIG Logistics" };
const HELD = [
  { id: "FT-20471", creator: "Adaeze Crochet", buyer: "Grace T. · Toronto", piece: "Cotton crochet throw" },
  { id: "FT-20473", creator: "Kurmi Leather", buyer: "Hannah W. · Leeds", piece: "Leather tote, tan" },
  { id: "FT-20476", creator: "Fatima Bello Beads", buyer: "Ngozi E. · Houston", piece: "Coral bead necklace" },
  { id: "FT-20479", creator: "Yinka Adeyemi", buyer: "Tolu O. · Manchester", piece: "Aso-oke wrap skirt" },
];

function useReady() {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const delivery = useDelivery();
  return { logistics, who, delivery, ready: logistics.ready && who.ready && delivery.ready };
}

// Courier ----------------------------------------------------------------------

export function CourierPage({ id }: { id: string }) {
  const { logistics, who, delivery, ready } = useReady();
  const [pausing, setPausing] = useState(false);
  if (!ready) return <OpsShell>{null}</OpsShell>;
  const courier = logistics.couriers.find((one) => one.id === id);
  if (!courier)
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <Missing what="courier" />
        </div>
      </OpsShell>
    );
  const trail = [home, { label: "Couriers", href: "/admin/logistics" }];
  const pause = logistics.state.paused[courier.id];
  const status = courierStatus(courier, logistics, Boolean(delivery.outage));
  const gig = gigState(logistics.state, Boolean(delivery.outage));

  if (courier.status === "not-live")
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <Head trail={trail} title={courier.name} line={`${courier.line} · not live yet`} logo={courier} />
          <section className={`${opsCard} mt-4 p-5`}>
            <h2 className={monoLabel}>Planned route</h2>
            <ul className="mt-3 space-y-2">
              {courier.routes.map((route) => (
                <li key={route.name} className={`${tint} flex justify-between gap-4 px-3 py-2.5 text-forest-deep`}>
                  <span className="font-semibold">{route.name}</span>
                  {route.days}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-forest/70">Shippo isn&apos;t connected yet. It&apos;s planned for US buyers sending returns back, once returns go to a US address in phase 2.</p>
          </section>
        </div>
      </OpsShell>
    );

  function resume() {
    logistics.set((now) => ({ ...now, paused: { ...now.paused, [courier!.id]: undefined } }));
    logistics.log("Resumed a courier", courier!.name, pause?.mode === "hold" ? `${HELD_FOR_DHL} held orders booked` : "Taking new bookings again");
    opsToast(courier!.id === "dhl" && pause?.mode === "hold" ? `DHL resumed — ${HELD_FOR_DHL} held orders are being booked now` : `${courier!.name} is taking new bookings again`);
  }
  function back() {
    logistics.set((now) => ({ ...now, gigBack: { at: Date.now(), by: who.me } }));
    logistics.log("Marked a courier outage over", "GIG Logistics · Lagos outage", "GIG answering again; bookings go back to GIG");
    opsToast("GIG is back — new Lagos bookings go to GIG again");
  }
  const routes = courier.id === "kwik" ? (logistics.state.kwik?.routes ?? []).filter((route) => route.on).map((route) => ({ name: KWIK_ROUTES.find((one) => one.key === route.key)!.name, days: route.key === "lagos" ? "Same day" : "1 day", onTime: 0, role: route.role })) : courier.routes;
  const scope = courier.line.split(" · ")[0];

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={trail} title={courier.name} line={[scope, courier.contract && `contract until ${courier.contract}`, courier.account && `account ${courier.account}`, courier.id === "kwik" && logistics.state.kwik && `account ${logistics.state.kwik.account}`].filter(Boolean).join(" · ")} logo={courier}>
          {who.edit && (pause ? <button type="button" onClick={resume} className={btn.dark}>Resume {courier.name.split(" ")[0]}</button> : <button type="button" onClick={() => setPausing(true)} className={btn.ghost}>Pause new bookings</button>)}
          {who.edit && (
            <Link href={`/admin/logistics/couriers/${courier.id}/connection`} className={btn.ghost}>
              Edit connection
            </Link>
          )}
        </Head>

        {(status.flag || pause) && (
          <div className="mt-4">
            <Callout>
              <strong className="font-semibold text-clay-deep">{status.text}.</strong>{" "}
              {pause ? `${pause.reason} — paused by ${pause.by} at ${clock(pause.at)}. ${pause.mode === "stop" ? "International checkout is off." : courier.id === "dhl" ? `${HELD_FOR_DHL} new orders are held until it's back.` : `New bookings go to ${backupOf[courier.id]}.`}` : `GIG's booking system stopped answering at ${when(Date.now() - OUTAGE_AGO)}. New Lagos bookings go to Sendbox automatically.`}
            </Callout>
            {!pause && courier.id === "gig" && gig !== "back" && who.edit && (
              <button type="button" onClick={back} className={`${btn.ghost} mt-3`}>
                GIG is answering again
              </button>
            )}
          </div>
        )}

        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <section className={`${opsCard} min-w-0 p-4`}>
            <h2 className={monoLabel}>Routes it carries</h2>
            {routes.length ? (
              <ul className="mt-3 space-y-2">
                {routes.map((route) => (
                  <li key={route.name} className={`${tint} grid grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-0.5 px-3 py-2.5 text-forest-deep sm:grid-cols-[minmax(0,1fr)_7rem_4rem]`}>
                    <span className="font-semibold">{route.name}</span>
                    <span className="text-right sm:text-left">{route.days}</span>
                    <span className={`col-span-2 sm:col-span-1 sm:text-right ${route.onTime && route.onTime < 90 ? "text-clay-deep" : ""}`}>{route.onTime ? `${route.onTime}%` : "role" in route ? String(route.role) : "—"}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-forest/70">No routes switched on yet.</p>
            )}
          </section>
          <div className="space-y-3">
            <Side title={courier.month ? "November" : "So far"}>
              {courier.month ? (
                <dl className="space-y-2">
                  <Line label="Parcels" value={courier.month.parcels.toLocaleString("en-NG")} />
                  <Line label="Lost or damaged" value={courier.month.lost ? `${courier.month.lost} · claim${courier.month.lost > 1 ? "s" : ""} open` : "None"} flag={courier.month.lost > 0} />
                  <Line label="Billed" value={short(courier.month.billed)} />
                  <Line label="Booking success" value={`${courier.month.booked}%`} />
                </dl>
              ) : (
                <p className="text-forest/70">Connected {logistics.state.kwik ? `by ${logistics.state.kwik.by} at ${clock(logistics.state.kwik.at)}` : "today"}. Figures show after its first week.</p>
              )}
            </Side>
            {courier.warning && <Callout>{courier.warning}</Callout>}
          </div>
        </div>

        {pause?.mode === "hold" && courier.id === "dhl" && (
          <section id="held" className="mt-6 scroll-mt-24">
            <h2 className="font-display text-xl text-forest-deep">Held for DHL · {HELD_FOR_DHL}</h2>
            <p className="text-forest/70">Booked automatically when DHL is resumed. Creators see &ldquo;courier booking soon&rdquo;.</p>
            <div className="mt-3">
              <Table label="Orders held for DHL" head={["Order", "Piece", "Creator", "Buyer"]}>
                {HELD.map((row) => (
                  <tr key={row.id} className="border-t border-forest/10">
                    <td className={`${td} font-semibold`}>{row.id}</td>
                    <td className={td}>{row.piece}</td>
                    <td className={td}>{row.creator}</td>
                    <td className={td}>{row.buyer}</td>
                  </tr>
                ))}
                <tr className="border-t border-forest/10">
                  <td className={`${td} font-semibold`} colSpan={4}>
                    + {HELD_FOR_DHL - HELD.length} more
                  </td>
                </tr>
              </Table>
            </div>
          </section>
        )}
      </div>
      {pausing && <PauseCourier courier={courier} onClose={() => setPausing(false)} />}
    </OpsShell>
  );
}

function PauseCourier({ courier, onClose }: { courier: Courier; onClose: () => void }) {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const router = useRouter();
  const [mode, setMode] = useState<"hold" | "stop">("hold");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const bad = reason.trim().length < 8;
  const name = courier.name.split(" ")[0];
  const dhl = courier.id === "dhl";
  function pause() {
    setTried(true);
    if (bad) return;
    logistics.set((now) => ({ ...now, paused: { ...now.paused, [courier.id]: { mode: dhl ? mode : "hold", reason: reason.trim(), at: Date.now(), by: who.me } } }));
    logistics.log("Paused a courier", courier.name, `${dhl ? (mode === "hold" ? "Holding new international orders" : "International checkout off") : `New bookings to ${backupOf[courier.id]}`} · ${reason.trim()}`);
    opsFlash(dhl ? (mode === "hold" ? "DHL paused — new international orders are held" : "DHL paused — international checkout is off") : `${courier.name} paused — new bookings go to ${backupOf[courier.id]}`);
    router.push("/admin/logistics");
  }
  return (
    <Modal id="pause-title" title={`Pause new bookings with ${name}?`} onClose={onClose} wide>
      <p className="mt-1 text-forest/70">{dhl ? "DHL is the only courier on the UK, US and Canada routes — there's no backup." : `New bookings go to ${backupOf[courier.id]} while it's paused.`}</p>
      {dhl && (
        <div className="mt-4">
          <RadioCards
            name="pause-mode"
            value={mode}
            onChange={(key) => setMode(key as "hold" | "stop")}
            options={[
              { key: "hold", label: "Pause and hold new international orders", line: "Buyers can still order; pickups wait until DHL is back" },
              { key: "stop", label: "Pause and stop international checkout", line: "Buyers abroad see “back soon”" },
            ]}
          />
        </div>
      )}
      <dl className="mt-4 space-y-2">
        <Line label={`Parcels already with ${name}`} value={`${courier.parcelsWith ?? 0} · not affected`} />
        <Line label="Pickups booked for today" value={`${courier.pickupsToday ?? 0} · still collected`} />
      </dl>
      <Field label="Reason · goes in the log" className="mt-4">
        <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Billing dispute over November invoice" className={`${input} ${tried && bad ? "border-2 border-clay" : "border-forest/20"}`} />
      </Field>
      {tried && bad && <p className="mt-1 text-sm text-clay-deep">Say why in a few words — the team sees this in the log.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={pause} className={btn.danger}>
          Pause {name}
        </button>
        <button type="button" onClick={onClose} className={btn.ghost}>
          Go back
        </button>
      </div>
    </Modal>
  );
}

// Connection -------------------------------------------------------------------

const PREFIX: Record<string, string> = { dhl: "dhl_live_", gig: "gig_live_", sendbox: "sbx_live_", kwik: "kwk_live_" };
const PICKUPS = ["Lagos · Ikeja", "Lagos · Yaba", "Kano · Bompai", "Enugu · Ogui"];

export function ConnectionPage({ id }: { id: string }) {
  const { logistics, who, ready } = useReady();
  const router = useRouter();
  const courier = logistics.couriers.find((one) => one.id === id && one.status === "connected");
  const [key, setKey] = useState("");
  const [secret, setSecret] = useState("");
  const [env, setEnv] = useState("Live");
  const [pickup, setPickup] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [testing, setTesting] = useState(false);
  if (!ready) return <OpsShell>{null}</OpsShell>;
  if (!courier)
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <Missing what="connected courier" />
        </div>
      </OpsShell>
    );
  const prefix = PREFIX[courier.id];
  const place = pickup ?? courier.pickupAccount ?? PICKUPS[0];
  const keyBad = key.length > 0 && (!key.startsWith(prefix) || key.length < 20);
  const nothing = !key && place === (courier.pickupAccount ?? PICKUPS[0]);
  const secretBad = key.length > 0 && secret.length < 12;
  const error = env !== "Live" ? "Switch back to Live — test keys can't book real parcels." : nothing ? "Nothing has changed yet. Paste the new key, or pick a different pickup account." : keyBad ? `That doesn't look like a ${courier.name} live key. They start with ${prefix} and are at least 20 characters.` : secretBad ? "Paste the secret that came with the new key." : null;
  const short = courier.name.split(" ")[0];

  function save() {
    setTried(true);
    if (error) return;
    setTesting(true);
    window.setTimeout(() => {
      const tail = key ? key.slice(-4) : (courier!.keyTail ?? "");
      logistics.set((now) => ({ ...now, connections: { ...now.connections, [courier!.id]: { keyTail: tail, pickup: place, at: Date.now(), by: who.me } } }));
      logistics.log(key ? "Changed courier keys" : "Changed a courier pickup account", courier!.name, key ? `Test booking passed · key ending ${tail}` : `Pickup account now ${place}`);
      opsFlash(key ? `New ${short} keys tested and saved` : `${short} pickup account changed to ${place}`);
      router.push(`/admin/logistics/couriers/${courier!.id}`);
    }, 1500);
  }
  const locked = !who.lead;

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={[home, { label: "Couriers", href: "/admin/logistics" }, { label: courier.name, href: `/admin/logistics/couriers/${courier.id}` }]} title="Edit connection" line={`Connected since ${courier.since ?? "today"} · last key change ${courier.keyChanged ?? "today"}`}>
          <Link href={`/admin/logistics/couriers/${courier.id}`} className={btn.ghost}>
            Cancel
          </Link>
        </Head>
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="min-w-0 space-y-4">
            <Field label="Account number">
              <input value={courier.account ?? logistics.state.kwik?.account ?? ""} readOnly className={`${input} border-forest/20 font-mono`} />
            </Field>
            <Field label="API key">
              <input value={key} onChange={(event) => setKey(event.target.value.trim())} disabled={locked} placeholder={`${prefix}••••••••••••${courier.keyTail ?? ""}`} autoComplete="off" spellCheck={false} className={`${input} font-mono ${tried && (keyBad || nothing) ? "border-2 border-clay" : "border-forest/20"}`} />
            </Field>
            <Field label="API secret">
              <input type="password" value={secret} onChange={(event) => setSecret(event.target.value)} disabled={locked} placeholder="••••••••••••••••" autoComplete="new-password" className={`${input} font-mono ${tried && secretBad ? "border-2 border-clay" : "border-forest/20"}`} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Environment">
                <select value={env} onChange={(event) => setEnv(event.target.value)} disabled={locked} className={`${input} ${tried && env !== "Live" ? "border-2 border-clay" : "border-forest/20"}`}>
                  <option>Live</option>
                  <option>Test</option>
                </select>
              </Field>
              <Field label="Pickup account">
                <select value={place} onChange={(event) => setPickup(event.target.value)} disabled={locked} className={`${input} border-forest/20`}>
                  {PICKUPS.map((one) => (
                    <option key={one}>{one}</option>
                  ))}
                </select>
              </Field>
            </div>
            {tried && error && (
              <p role="alert" className="text-sm text-clay-deep">
                {error}
              </p>
            )}
          </div>
          <div className="space-y-3">
            <Callout>We&apos;ll make a test booking with the new keys first. The old keys keep working until the test passes, so nothing stops in between.</Callout>
            <Callout tone="green">Key changes need an ops lead and are logged.</Callout>
            {locked ? (
              <ReadOnly who="an ops lead" />
            ) : (
              <button type="button" onClick={save} disabled={testing} className={`${btn.clay} w-full py-3`}>
                {testing ? "Testing…" : "Test and save"}
              </button>
            )}
          </div>
        </div>
      </div>
    </OpsShell>
  );
}

// Routes -----------------------------------------------------------------------

export function RoutePage({ id }: { id: string }) {
  const { logistics, ready } = useReady();
  if (!ready) return <OpsShell>{null}</OpsShell>;
  const route = logistics.routes.find((one) => one.id === id);
  if (!route)
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <Missing what="route" />
        </div>
      </OpsShell>
    );
  return route.main ? <EditRoute route={route} /> : <NewCountry route={route} />;
}

function EditRoute({ route }: { route: Route }) {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const router = useRouter();
  const suggested = route.id === "ng-ca" && close(route) && !logistics.state.routes[route.id]?.from;
  const [main, setMain] = useState(route.main!);
  const [backup, setBackup] = useState(route.backup ?? (route.id === "ng-ca" ? "Sendbox International" : "None"));
  const [from, setFrom] = useState(String(suggested ? route.from + 1 : route.from));
  const [until, setUntil] = useState(suggested ? route.until + 1 : route.until);
  const [making, setMaking] = useState(route.makingTime);
  const [duty, setDuty] = useState(route.dutyPrepaid);
  const [tried, setTried] = useState(false);
  const start = Number(from);
  const fromBad = !/^\d+$/.test(from) || start < 1 || start > 30;
  const untilBad = !fromBad && until <= start;
  const same = main === backup;
  const error = fromBad ? "Days from should be a whole number between 1 and 30." : untilBad ? "The top of the range has to be later than the bottom." : same ? "The backup has to be a different courier." : null;
  const abroad = route.to !== "Nigeria" && route.to !== "Ghana";
  const nowShare = inside(route, route.from, route.until);
  const nextShare = fromBad || untilBad ? null : inside(route, start, until);
  const unchanged = start === route.from && until === route.until && main === route.main && backup === (route.backup ?? "None") && making === route.makingTime && duty === route.dutyPrepaid;

  function save() {
    setTried(true);
    if (error) return;
    logistics.set((now) => ({ ...now, routes: { ...now.routes, [route.id]: { ...now.routes[route.id], main, backup: backup === "None" ? null : backup, from: start, until, makingTime: making, dutyPrepaid: duty, at: Date.now(), by: who.me } } }));
    logistics.log("Changed a route", `Nigeria → ${route.to}`, `${route.from}–${route.until} → ${start}–${until} days · ${main}${backup !== "None" ? `, backup ${backup}` : ""}`);
    opsFlash(`Nigeria → ${route.to} saved`);
    router.push("/admin/logistics?tab=routes");
  }

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={[home, { label: "Routes", href: "/admin/logistics?tab=routes" }]} title={`Nigeria → ${route.to}`}>
          <Link href="/admin/logistics?tab=routes" className={btn.ghost}>
            Cancel
          </Link>
          {who.edit && (
            <button type="button" onClick={save} disabled={unchanged} className={btn.clay}>
              Save route
            </button>
          )}
        </Head>
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="min-w-0 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Main courier">
                <select value={main} onChange={(event) => setMain(event.target.value)} disabled={!who.edit} className={`${input} border-forest/20`}>
                  {COURIER_NAMES.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Backup">
                <select value={backup} onChange={(event) => setBackup(event.target.value)} disabled={!who.edit} className={`${input} ${tried && same ? "border-2 border-clay" : "border-forest/20"}`}>
                  <option>None</option>
                  {COURIER_NAMES.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Buyers see — from">
                <span className="relative block">
                  <input value={from} onChange={(event) => setFrom(event.target.value.replace(/[^\d]/g, "").slice(0, 2))} inputMode="numeric" disabled={!who.edit} className={`${input} pr-16 ${tried && fromBad ? "border-2 border-clay" : "border-forest/20"}`} />
                  <span className="pointer-events-none absolute right-4 top-[1.15rem] font-semibold text-forest/60">days</span>
                </span>
              </Field>
              <Field label="To">
                <select value={until} onChange={(event) => setUntil(Number(event.target.value))} disabled={!who.edit} className={`${input} ${tried && untilBad ? "border-2 border-clay" : "border-forest/20"}`}>
                  {Array.from({ length: 12 }, (_, index) => Math.max(2, fromBad ? route.from : start) + index).map((day) => (
                    <option key={day} value={day}>
                      {day} days
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {tried && error && (
              <p role="alert" className="text-sm text-clay-deep">
                {error}
              </p>
            )}
            <section className={`${opsCard} space-y-3 p-4`}>
              <Switch on={making} onChange={setMaking} disabled={!who.edit} label="Add the creator's making time on top" />
              <br />
              <Switch on={duty} onChange={setDuty} disabled={!who.edit || !abroad} label={abroad ? "Import duty prepaid at checkout" : "Import duty prepaid at checkout · not needed here"} />
            </section>
          </div>
          <div className="space-y-3">
            <Side title="If you save this">
              <p className="text-forest-deep">
                Buyers in {route.to} see &ldquo;arrives {fromBad ? "…" : start}–{until} days {making ? "after it's made" : "after ordering"}&rdquo; from now on. {route.placedSince ? `${route.placedSince} orders already placed keep their old dates.` : "Orders already placed keep their old dates."}
              </p>
            </Side>
            <Side title="Last 30 days">
              <dl className="space-y-2">
                <Line label={`Inside ${route.from}–${route.until} days`} value={nowShare === null ? "—" : `${nowShare}%`} flag={nowShare !== null && nowShare < 90} />
                {nextShare !== null && (start !== route.from || until !== route.until) && <Line label={`Inside ${start}–${until} days`} value={`${nextShare}%`} flag={nextShare < 90} />}
              </dl>
            </Side>
            {!who.edit && <ReadOnly />}
          </div>
        </div>
      </div>
    </OpsShell>
  );
}

function NewCountry({ route }: { route: Route }) {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const router = useRouter();
  const [rating, setRating] = useState(false);
  const checks = (route.checks ?? []).map((check) => (check.key === "currency" && route.id === "ireland" && logistics.state.euro ? { ...check, done: true, line: `₦${logistics.state.euro.rate.toLocaleString("en-NG")} per € · set by ${logistics.state.euro.by}` } : check));
  const ready = checks.every((check) => check.done);
  const blocker = checks.find((check) => !check.done);
  const currency = route.currency ?? "local";
  function open() {
    logistics.set((now) => ({ ...now, routes: { ...now.routes, [route.id]: { ...now.routes[route.id], on: true, main: "DHL Express", backup: null, at: Date.now(), by: who.me } } }));
    logistics.log("Opened a new country", `Nigeria → ${route.to}`, `DHL Express · ${route.from}–${route.until} days · duty prepaid`);
    opsFlash(`${route.to} is open — buyers there can order now`);
    router.push("/admin/logistics?tab=routes");
  }
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={[home, { label: "Routes", href: "/admin/logistics?tab=routes" }]} title={`Nigeria → ${route.to}`} line={`Not offered · ${route.tried} buyers have tried to order from ${route.to} this year`}>
          <Link href="/admin/logistics?tab=routes" className={btn.ghost}>
            Cancel
          </Link>
        </Head>
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <section className={`${opsCard} min-w-0 p-4`}>
            <h2 className={monoLabel}>Before it can go live</h2>
            <ul className="mt-3 space-y-2">
              {checks.map((check) => (
                <li key={check.key} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 ${check.done ? "bg-sage/50" : "bg-clay-wash/60"}`}>
                  <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${check.done ? "bg-forest-deep text-cream" : "bg-clay-soft text-cream"}`}>
                    {check.done ? "✓" : "!"}
                  </span>
                  <span>
                    <span className="block font-semibold text-forest-deep">
                      {check.label}
                      <span className="sr-only">{check.done ? " — done" : " — not done"}</span>
                    </span>
                    <span className="block text-sm text-forest/70">{check.line}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <div className="space-y-3">
            <Side title="When it goes live">
              <p className="text-forest-deep">Buyers in {route.to} can order from creators who ship abroad. Creators are told and can switch {route.to} off for their shop.</p>
            </Side>
            {who.edit ? (
              <>
                {!checks.find((check) => check.key === "currency")?.done && (
                  <button type="button" onClick={() => setRating(true)} className={`${btn.clay} w-full py-3`}>
                    Set the {currency} rate
                  </button>
                )}
                <button type="button" onClick={open} disabled={!ready} className={`${ready ? btn.clay : btn.ghost} w-full py-3`}>
                  Open {route.to}
                </button>
                {!ready && blocker && <p className="text-sm text-forest/70">Can&apos;t open yet: {blocker.label.toLowerCase()} — {blocker.line.charAt(0).toLowerCase() + blocker.line.slice(1)}.</p>}
              </>
            ) : (
              <ReadOnly />
            )}
          </div>
        </div>
      </div>
      {rating && <RateModal route={route} onClose={() => setRating(false)} />}
    </OpsShell>
  );
}

function RateModal({ route, onClose }: { route: Route; onClose: () => void }) {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const [rate, setRate] = useState("1,740");
  const [tried, setTried] = useState(false);
  const value = Number(rate.replace(/[^\d]/g, ""));
  const bad = !value || value < 500 || value > 5_000;
  const euro = route.currency === "euro";
  function save() {
    setTried(true);
    if (bad) return;
    if (euro) logistics.set((now) => ({ ...now, euro: { rate: value, at: Date.now(), by: who.me } }));
    logistics.log("Set an exchange rate", `Nigeria → ${route.to}`, `₦${value.toLocaleString("en-NG")} per ${euro ? "€" : route.currency}`, "money");
    opsToast(`${euro ? "Euro" : "Rate"} set at ₦${value.toLocaleString("en-NG")} — prices in ${route.to} show in ${route.currency}`);
    onClose();
  }
  return (
    <Modal id="rate-title" title={`Set the ${route.currency} rate`} onClose={onClose}>
      <p className="mt-1 text-forest/70">Buyers in {route.to} see prices in {route.currency}. FITS updates the rate each morning from this starting point.</p>
      <Field label={`Naira per ${euro ? "€1" : route.currency}`} className="mt-4">
        <input value={rate} onChange={(event) => setRate(event.target.value)} inputMode="numeric" className={`${input} ${tried && bad ? "border-2 border-clay" : "border-forest/20"}`} />
      </Field>
      {tried && bad && <p className="mt-1 text-sm text-clay-deep">That looks off — the euro has been between ₦1,500 and ₦2,000 this year.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={save} className={btn.clay}>
          Save rate
        </button>
        <button type="button" onClick={onClose} className={btn.ghost}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}

// Rates ------------------------------------------------------------------------

const PLURAL: Record<Size, string> = { envelope: "Envelopes", small: "Small boxes", large: "Large boxes" };

export function RatesEdit({ id }: { id: string }) {
  const { logistics, who, ready } = useReady();
  const router = useRouter();
  const [draft, setDraft] = useState<Partial<Record<Size, string>>>({});
  const [tried, setTried] = useState(false);
  if (!ready) return <OpsShell>{null}</OpsShell>;
  const table = logistics.rate(id);
  const naira$ = table.currency === "₦";
  const shown = (size: Size) => draft[size] ?? (naira$ ? table.rows[size].buyer.toLocaleString("en-NG") : table.rows[size].buyer.toFixed(2));
  const value = (size: Size) => Number(shown(size).replace(/[^\d.]/g, ""));
  const bad = SIZES.filter((size) => !value(size.key) || value(size.key) <= 0);
  const changed = SIZES.filter((size) => !bad.includes(size) && Math.abs(value(size.key) - table.rows[size.key].buyer) > 0.001);
  const total = SIZES.reduce((sum, size) => sum + table.rows[size.key].parcels, 0);
  const country = table.title.split(" → ")[1];
  const dest = table.label.split(" → ")[1];

  function save() {
    setTried(true);
    if (bad.length || !changed.length) return;
    const rows = Object.fromEntries(SIZES.map((size) => [size.key, value(size.key)])) as Record<Size, number>;
    logistics.set((now) => ({ ...now, rates: { ...now.rates, [table.id]: { rows, at: Date.now(), by: who.me } } }));
    logistics.log("Changed delivery prices", table.title, changed.map((size) => `${size.short} ${money(table.currency, table.rows[size.key].buyer)} → ${money(table.currency, value(size.key))}`).join(" · "), "money");
    opsFlash(`${dest} rates saved — new prices from the next order`);
    router.push(`/admin/logistics?tab=rates&route=${table.id}`);
  }

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={[home, { label: "Rates", href: `/admin/logistics?tab=rates&route=${table.id}` }]} title={table.title} line="Applies to orders placed after you save">
          <Link href={`/admin/logistics?tab=rates&route=${table.id}`} className={btn.ghost}>
            Cancel
          </Link>
        </Head>
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <Table label={`${table.title} prices`} head={["Parcel size", "Buyer pays", `FITS pays ${table.courier}`, "Difference"]}>
            {SIZES.map((size) => {
              const cost = inCurrency(table, table.rows[size.key].cost);
              const isBad = bad.includes(size);
              return (
                <tr key={size.key} className="border-t border-forest/10">
                  <td className={`${td} font-semibold`}>{size.label}</td>
                  <td className={td}>
                    <label className="sr-only" htmlFor={`rate-${size.key}`}>
                      Buyer pays · {size.short}
                    </label>
                    <span className="relative block w-36">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-semibold text-forest-deep">{table.currency}</span>
                      <input id={`rate-${size.key}`} value={shown(size.key).replace(/^[^\d]+/, "")} onChange={(event) => setDraft({ ...draft, [size.key]: event.target.value.replace(/[^\d.,]/g, "") })} inputMode="decimal" disabled={!who.edit} className={`w-full rounded-xl border bg-white py-2.5 pr-3 font-semibold text-forest-deep ${table.currency.length > 1 ? "pl-12" : "pl-7"} ${isBad || (tried && !changed.length) ? "border-2 border-clay" : changed.includes(size) ? "border-2 border-forest-deep" : "border-forest/20"}`} />
                    </span>
                  </td>
                  <td className={td}>{money(table.currency, cost)}</td>
                  <td className={`${td} font-semibold ${!isBad && value(size.key) - cost < 0 ? "text-clay-deep" : ""}`}>{isBad ? "—" : signed(table.currency, value(size.key) - cost)}</td>
                </tr>
              );
            })}
          </Table>
          <div className="space-y-3">
            {changed.map((size) => {
              const row = table.rows[size.key];
              const cost = inCurrency(table, row.cost);
              const was = row.buyer - cost;
              const now = value(size.key) - cost;
              return (
                <Side key={size.key} title={`${size.short} · ${money(table.currency, row.buyer).replace(".00", "")} → ${money(table.currency, value(size.key)).replace(".00", "")}`}>
                  <dl className="space-y-2">
                    <Line label="Was" value={`${signed(table.currency, was)} a parcel`} flag={was < 0} />
                    <Line label="Now" value={`${signed(table.currency, now)} a parcel`} flag={now < 0} />
                    <Line label="A month like November" value={signed(table.currency, (now - was) * row.parcels).replace(".00", "")} flag={now < was} />
                  </dl>
                </Side>
              );
            })}
            {changed.map((size) => (
              <Callout key={size.key}>
                {PLURAL[size.key]} are {Math.round((table.rows[size.key].parcels / total) * 100)}% of {dest === "UK" || dest === "US" ? dest : country} orders{Math.round((table.rows[size.key].parcels / total) * 100) <= 15 ? ", so few buyers will notice" : " — buyers will notice this one"}.
              </Callout>
            ))}
            {tried && bad.length > 0 && <p className="text-sm text-clay-deep">Every size needs a price above zero.</p>}
            {tried && !bad.length && !changed.length && <p className="text-sm text-clay-deep">Nothing has changed yet — type a new price first.</p>}
            {who.edit ? (
              <button type="button" onClick={save} className={`${btn.clay} w-full py-3`}>
                Save rates
              </button>
            ) : (
              <ReadOnly />
            )}
          </div>
        </div>
      </div>
    </OpsShell>
  );
}

const CHOICES = [
  { key: "pass", label: "Pass it on to buyers" },
  { key: "absorb-small", label: "Absorb it on envelopes and small boxes" },
  { key: "absorb-all", label: "Absorb all of it" },
] as const;

export function RateChangePage() {
  const { logistics, who, ready } = useReady();
  const router = useRouter();
  const [choice, setChoice] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  if (!ready) return <OpsShell>{null}</OpsShell>;
  const table = logistics.rate(RATE_CHANGE.routes);
  const change = rise(table);
  const decided = logistics.state.rateChange;
  const picked = choice ?? decided?.choice ?? null;
  const cost = (key: string) => change.rows.reduce((sum, row) => sum + (key === "absorb-all" || (key === "absorb-small" && row.size.key !== "large") ? row.extra : 0), 0);

  function apply() {
    setTried(true);
    if (!picked) return;
    logistics.set((now) => ({ ...now, rateChange: { choice: picked as "pass", at: Date.now(), by: who.me } }));
    logistics.log("Decided on a courier price rise", `DHL +${RATE_CHANGE.percent}% from ${RATE_CHANGE.from}`, CHOICES.find((one) => one.key === picked)!.label, "money");
    opsFlash(`Saved — DHL's new prices apply from ${RATE_CHANGE.from.replace(" 2027", "")}`);
    router.push("/admin/logistics?tab=rates");
  }

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <section className={`${opsCard} flex gap-4 border-clay/40 p-5`}>
          <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-wash font-display text-clay-deep">
            ₦
          </span>
          <div>
            <p className="text-sm text-forest/70">
              <Link href="/admin/logistics?tab=rates" className="hover:text-forest-deep hover:underline">
                Logistics / Rates
              </Link>{" "}
              /
            </p>
            <h1 className="font-display text-xl text-forest-deep">
              DHL is raising international prices by {RATE_CHANGE.percent}% from {RATE_CHANGE.from}
            </h1>
            <p className="text-forest/80">At this month&apos;s volume that&apos;s about {millions(change.monthly)} more a month on UK parcels. Buyer prices haven&apos;t changed.</p>
          </div>
        </section>
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <Table label="UK prices from 1 January" head={["Parcel size", "Buyer pays now", "FITS pays from 1 Jan", "If we pass it on", "If we absorb it"]}>
            {change.rows.map((row) => (
              <tr key={row.size.key} className="border-t border-forest/10">
                <td className={`${td} font-semibold`}>{row.size.short}</td>
                <td className={td}>{money("£", row.buyer)}</td>
                <td className={td}>{money("£", row.next)}</td>
                <td className={`${td} font-semibold`}>{money("£", row.pass)}</td>
                <td className={`${td} font-semibold ${row.absorb < 0 ? "text-clay-deep" : ""}`}>{signed("£", row.absorb)}</td>
              </tr>
            ))}
          </Table>
          <div className="space-y-3">
            <RadioCards name="rate-choice" value={picked} onChange={setChoice} options={CHOICES.map((one) => ({ key: one.key, label: one.label, line: one.key === "pass" ? "FITS pays nothing extra" : `About ${millions(cost(one.key))} a month to FITS` }))} />
            {tried && !picked && <p className="text-sm text-clay-deep">Pick one first.</p>}
            {decided && !choice && <p className="text-sm text-forest/70">Decided by {decided.by} at {clock(decided.at)}. You can change it until {RATE_CHANGE.from.replace(" 2027", "")}.</p>}
            {who.edit ? (
              <button type="button" onClick={apply} className={`${btn.clay} w-full py-3`}>
                Apply from {RATE_CHANGE.from.replace(" 2027", "")}
              </button>
            ) : (
              <ReadOnly />
            )}
          </div>
        </div>
      </div>
    </OpsShell>
  );
}

// Drop-off ---------------------------------------------------------------------

const STATES = ["Lagos", "Kano", "Enugu", "Kwara", "Niger", "Oyo", "Abuja FCT", "Rivers", "Kaduna"];
const DROP_COURIERS = ["GIG Logistics", "Sendbox", "DHL"];

export function DropOffPage() {
  const { logistics, who, ready } = useReady();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", state: "Niger", address: "", open: "Mon–Sat · 9am–6pm", phone: "" });
  const [couriers, setCouriers] = useState<string[]>(["GIG Logistics"]);
  const [tried, setTried] = useState(false);
  if (!ready) return <OpsShell>{null}</OpsShell>;
  const row = logistics.pickup.find((one) => one.state.toLowerCase().includes(form.state.toLowerCase()));
  const far = row?.far ? row : null;
  const errors = {
    name: form.name.trim().length < 3 ? "Give it a name creators will recognise." : null,
    address: form.address.trim().length < 6 ? "Add the street address." : null,
    phone: form.phone.replace(/\D/g, "").length < 10 ? "Add a phone number with at least 10 digits." : null,
    couriers: couriers.length ? null : "Pick at least one courier that collects from here.",
  };
  const bad = Object.values(errors).some(Boolean);
  const town = far?.state.split(",")[0];
  const effect = far ? `${far.far} creators in ${town} are now 2 km away instead of ${far.dropoff.match(/(\d+) km/)?.[1] ?? "40+"} km` : `Creators in ${form.state} get one more drop-off point`;
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value });

  function save() {
    setTried(true);
    if (bad) return;
    logistics.set((now) => ({ ...now, dropoffs: [...now.dropoffs, { ...form, name: form.name.trim(), couriers, at: Date.now(), by: who.me }] }));
    logistics.log("Added a drop-off point", form.name.trim(), `${form.address.trim()}, ${form.state} · ${couriers.join(", ")}`);
    opsFlash(`${form.name.trim()} saved — ${far ? `${far.far} creators are now 2 km away` : "creators nearby can use it now"}`);
    router.push("/admin/logistics?tab=pickup");
  }
  const box = (key: keyof typeof errors) => `${input} ${tried && errors[key] ? "border-2 border-clay" : "border-forest/20"}`;

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={[home, { label: "Pickup and drop-off", href: "/admin/logistics?tab=pickup" }]} title="New drop-off point">
          <Link href="/admin/logistics?tab=pickup" className={btn.ghost}>
            Cancel
          </Link>
          {who.edit && (
            <button type="button" onClick={save} className={btn.clay}>
              Save point
            </button>
          )}
        </Head>
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="min-w-0 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <input value={form.name} onChange={set("name")} disabled={!who.edit} placeholder="e.g. GIG Bida Agent · Ndayako" className={box("name")} />
                {tried && errors.name && <span className="mt-1 block text-sm text-clay-deep">{errors.name}</span>}
              </Field>
              <Field label="State">
                <select value={form.state} onChange={set("state")} disabled={!who.edit} className={`${input} border-forest/20`}>
                  {STATES.map((one) => (
                    <option key={one}>{one}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Address">
              <input value={form.address} onChange={set("address")} disabled={!who.edit} placeholder="e.g. 14 Ndayako Road, Bida" className={box("address")} />
              {tried && errors.address && <span className="mt-1 block text-sm text-clay-deep">{errors.address}</span>}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Open">
                <input value={form.open} onChange={set("open")} disabled={!who.edit} className={`${input} border-forest/20`} />
              </Field>
              <Field label="Phone">
                <input value={form.phone} onChange={set("phone")} disabled={!who.edit} inputMode="tel" placeholder="0806 000 2210" className={box("phone")} />
                {tried && errors.phone && <span className="mt-1 block text-sm text-clay-deep">{errors.phone}</span>}
              </Field>
            </div>
            <fieldset>
              <legend className={monoLabel}>Collected by</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {DROP_COURIERS.map((name) => {
                  const on = couriers.includes(name);
                  return (
                    <button key={name} type="button" aria-pressed={on} disabled={!who.edit} onClick={() => setCouriers(on ? couriers.filter((one) => one !== name) : [...couriers, name])} className={`rounded-full border px-4 py-2 font-semibold ${on ? "border-forest-deep bg-forest-deep text-cream" : "border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}>
                      {on && "✓ "}
                      {name}
                    </button>
                  );
                })}
              </div>
              {tried && errors.couriers && <p className="mt-1 text-sm text-clay-deep">{errors.couriers}</p>}
            </fieldset>
          </div>
          <div className="space-y-3">
            <section className={`${opsCard} p-4`}>
              <div aria-hidden className="relative h-40 overflow-hidden rounded-xl bg-[#E9DFD2]">
                <span className="absolute left-0 right-0 top-1/2 h-px bg-forest/10" />
                <span className="absolute bottom-0 left-1/3 top-0 w-px bg-forest/10" />
                <span className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-full rounded-full rounded-bl-none bg-clay" />
              </div>
              <p className="mt-3 text-sm text-forest-deep">{effect}.</p>
            </section>
            {!who.edit && <ReadOnly />}
          </div>
        </div>
      </div>
    </OpsShell>
  );
}

// Customs ----------------------------------------------------------------------

export function CustomsPage({ id }: { id: string }) {
  const { logistics, who, ready } = useReady();
  const router = useRouter();
  const item = CUSTOMS_CODES.find((one) => one.id === id)!;
  const current = logistics.state.customs[id]?.code ?? item.code;
  const [code, setCode] = useState<string | null>(null);
  if (!ready) return <OpsShell>{null}</OpsShell>;
  const typed = code ?? current;
  const shape = /^\d{4}\.\d{2}$/.test(typed);
  const known = shape ? HS[typed] : undefined;
  const before = HS[current];
  const wrong = item.wrongFor?.[typed];
  const changed = typed !== current;
  const back = "/admin/logistics?tab=customs";

  function save() {
    if (!known || !changed) return;
    logistics.set((now) => ({ ...now, customs: { ...now.customs, [id]: { code: typed, was: current, at: Date.now(), by: who.me } } }));
    logistics.log(wrong ? "Changed a customs code against the warning" : "Changed a customs code", item.label, `${current} → ${typed}${wrong ? ` (${typed} ${wrong})` : ""}`);
    opsFlash(`${item.label} now use ${typed}`);
    router.push(back);
  }
  function keep() {
    opsFlash(`Kept ${current} for ${item.label.toLowerCase()}`);
    router.push(back);
  }
  const rows = [
    { country: "United Kingdom", key: "uk" as const },
    { country: "United States", key: "us" as const },
    { country: "Canada", key: "ca" as const },
  ];

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={[home, { label: "Customs", href: back }]} title={item.label} line={`Used on every parcel in ${item.category}`}>
          <Link href={back} className={btn.ghost}>
            Cancel
          </Link>
        </Head>
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="min-w-0 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Customs code (HS)">
                <input value={typed} onChange={(event) => setCode(event.target.value.replace(/[^\d.]/g, "").slice(0, 7))} disabled={!who.edit} inputMode="decimal" className={`${input} ${changed && !known ? "border-2 border-clay" : changed ? "border-2 border-forest-deep" : "border-forest/20"}`} aria-describedby="code-help" />
              </Field>
              <div>
                <p className={monoLabel}>Description</p>
                <p className={`${input} border border-forest/20 ${known ? "" : "text-forest/50"}`}>{known ? known.description : shape ? "Not a code we have rates for" : "—"}</p>
              </div>
            </div>
            <p id="code-help" className={`text-sm ${changed && !known ? "text-clay-deep" : "text-forest/60"}`}>
              {!shape ? "Codes look like 6301.30 — four digits, a dot, two digits." : !known ? `We don't have duty rates for ${typed}. Check it on the tariff lookup first.` : "Duty is charged to the buyer at checkout using this code."}
            </p>
            <Table label="Duty before and after" head={["Country", "Duty before", "Duty after"]}>
              {rows.map((row) => {
                const after = known?.duty[row.key];
                return (
                  <tr key={row.key} className="border-t border-forest/10">
                    <td className={`${td} font-semibold`}>{row.country}</td>
                    <td className={td}>{before.duty[row.key]}%</td>
                    <td className={`${td} font-semibold ${after !== undefined && after > before.duty[row.key] ? "text-clay-deep" : ""}`}>{after === undefined ? "—" : `${after}%`}</td>
                  </tr>
                );
              })}
            </Table>
          </div>
          <div className="space-y-3">
            {wrong && (
              <Callout>
                <strong className="font-semibold text-clay-deep">
                  {typed} {wrong}.
                </strong>{" "}
                {item.maker ? `${item.maker}'s throws are ${item.material}` : `These are ${item.material}`} — {current} is probably right. A wrong code can get parcels held at customs.
              </Callout>
            )}
            {!who.edit ? (
              <ReadOnly />
            ) : wrong ? (
              <>
                <button type="button" onClick={keep} className={`${btn.dark} w-full py-3`}>
                  Keep {current}
                </button>
                <button type="button" onClick={save} className={`${btn.ghost} w-full py-3`}>
                  Save {typed} anyway
                </button>
              </>
            ) : (
              <button type="button" onClick={save} disabled={!known || !changed} className={`${btn.clay} w-full py-3`}>
                {changed ? `Save ${typed}` : "Save code"}
              </button>
            )}
          </div>
        </div>
      </div>
    </OpsShell>
  );
}

// Failed booking ---------------------------------------------------------------

export function FixPage({ id }: { id: string }) {
  const { logistics, who, ready } = useReady();
  const router = useRouter();
  const order = FAILED.find((one) => one.id === id)!;
  const [address, setAddress] = useState(order.address ? { ...order.address, line2: order.address.line2 } : null);
  const [day, setDay] = useState<string | null>(null);
  const [weight, setWeight] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!ready) return <OpsShell>{null}</OpsShell>;
  const done = logistics.state.failed[id];
  const buyerFirst = order.buyer.split(" ")[0];
  const back = "/admin/logistics?tab=failed";
  const trail = [home, { label: "Failed bookings", href: back }, { label: id }];
  const line = `${order.creator} → ${order.buyer} · ${order.courier} rejected it at ${order.at}`;

  if (done)
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <Head trail={trail} title="Booked" line={line} />
          <section className={`${opsCard} mt-4 p-6`}>
            <p className="text-forest-deep">
              ✓ {done.note} by {done.by} at {clock(done.at)}. The waybill went to {order.creator}.
            </p>
            <Link href={back} className={`${btn.ghost} mt-4`}>
              Back to failed bookings
            </Link>
          </section>
        </div>
      </OpsShell>
    );

  const limit = 45;
  const errors =
    order.fix === "address" && address
      ? [address.line1.length > limit && `Address line 1 is ${address.line1.length} characters — ${order.courier} takes ${limit}. Move the street to line 2.`, address.line2.length > limit && `Address line 2 is ${address.line2.length} characters — ${order.courier} takes ${limit}.`, !address.line1.trim() && "Address line 1 can't be empty.", !/^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i.test(address.postcode.trim()) && "That isn't a UK postcode."].filter(Boolean)
      : order.fix === "pickup-day"
        ? [!day && "Pick how it gets to GIG."]
        : order.fix === "weight"
          ? [(!Number(weight) || Number(weight) <= 0) && "Enter the weight in kg — more than 0.", Number(weight) > 30 && "Over 30 kg needs a freight booking — check with the creator."].filter(Boolean)
          : [];

  function rebook() {
    setTried(true);
    if (errors.filter(Boolean).length) return;
    setBusy(true);
    const note = order.fix === "address" ? `Address shortened for ${order.courier}` : order.fix === "pickup-day" ? (day === "monday" ? "Pickup moved to Monday" : "Creator dropping off at GIG Aba") : order.fix === "weight" ? `Weight set to ${weight} kg` : `Rebooked with ${order.courier}`;
    window.setTimeout(() => {
      logistics.set((now) => ({ ...now, failed: { ...now.failed, [id]: { how: "fixed", note, at: Date.now(), by: who.me } } }));
      logistics.log("Fixed a failed booking", id, `${note} · booked with ${order.courier}`, "order");
      opsFlash(`${id} rebooked with ${order.courier} — waybill sent to ${order.creator}`);
      router.push(back);
    }, 900);
  }
  const shown = tried ? errors.filter(Boolean) : order.fix === "address" ? errors.filter((error) => typeof error === "string" && error.startsWith("Address line 1 is")) : [];

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={trail} title="Fix and rebook" line={line}>
          <Link href={back} className={btn.ghost}>
            Cancel
          </Link>
        </Head>
        <div className="mt-4">
          <Callout>
            <strong className="font-semibold text-clay-deep">{order.courier} said:</strong> {order.said ?? "nothing — it didn't answer within 30 seconds. Nothing needs changing; book it again."}
          </Callout>
        </div>
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="min-w-0 space-y-4">
            {order.fix === "address" && address && (
              <>
                <Field label={`Address line 1 · ${address.line1.length} of ${limit}`}>
                  <input value={address.line1} onChange={(event) => setAddress({ ...address, line1: event.target.value })} disabled={!who.edit} className={`${input} ${address.line1.length > limit ? "border-2 border-clay" : "border-forest/20"}`} />
                </Field>
                <Field label="Address line 2">
                  <input value={address.line2} onChange={(event) => setAddress({ ...address, line2: event.target.value })} disabled={!who.edit} className={`${input} ${address.line2.length > limit ? "border-2 border-clay" : "border-forest/20"}`} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Postcode">
                    <input value={address.postcode} onChange={(event) => setAddress({ ...address, postcode: event.target.value.toUpperCase() })} disabled={!who.edit} className={`${input} border-forest/20`} />
                  </Field>
                  <Field label="Weight">
                    <input value={`${address.weight} kg`} readOnly className={`${input} border-forest/20`} />
                  </Field>
                </div>
              </>
            )}
            {order.fix === "pickup-day" && (
              <RadioCards
                name="pickup-day"
                value={day}
                onChange={setDay}
                options={[
                  { key: "monday", label: "Book GIG pickup for Monday 14 Dec", line: `${buyerFirst}'s delivery date moves by a day; ${buyerFirst} is told` },
                  { key: "dropoff", label: `Ask ${order.creator} to drop off at GIG Aba`, line: "Faulks Road · open Sunday 12–5pm · no change for the buyer" },
                ]}
              />
            )}
            {order.fix === "weight" && (
              <Field label="Weight">
                <span className="relative block max-w-xs">
                  <input value={weight} onChange={(event) => setWeight(event.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" disabled={!who.edit} placeholder="0.4" className={`${input} pr-12 ${tried && errors.length ? "border-2 border-clay" : "border-forest/20"}`} />
                  <span className="pointer-events-none absolute right-4 top-[1.15rem] font-semibold text-forest/60">kg</span>
                </span>
              </Field>
            )}
            {order.fix === "retry" && <p className="text-forest-deep">The parcel details are fine. Booking again usually works once DHL is answering — it is now.</p>}
            {shown.map((error) => (
              <p key={String(error)} role="alert" className="text-sm text-clay-deep">
                {error}
              </p>
            ))}
          </div>
          <div className="space-y-3">
            {order.fix === "address" && order.address && (
              <Side title="Was">
                <p className="font-mono text-sm text-clay-deep">{order.address.line1}</p>
              </Side>
            )}
            {order.fix === "address" && (
              <Callout tone="green">
                Only the courier&apos;s copy changes — {buyerFirst}&apos;s saved address stays as {buyerFirst} wrote it.
              </Callout>
            )}
            {order.fix === "weight" && <Callout tone="green">{order.creator} is reminded to weigh parcels before booking. The size is picked from the weight.</Callout>}
            {who.edit ? (
              <button type="button" onClick={rebook} disabled={busy} className={`${btn.clay} w-full py-3`}>
                {busy ? "Booking…" : `Rebook with ${order.courier}`}
              </button>
            ) : (
              <ReadOnly />
            )}
          </div>
        </div>
      </div>
    </OpsShell>
  );
}

// Returns ----------------------------------------------------------------------

export function ReturnsEditPage() {
  const { logistics, who, ready } = useReady();
  const router = useRouter();
  const [payers, setPayers] = useState<Record<string, string> | null>(null);
  const [on, setOn] = useState<boolean | null>(null);
  const [limit, setLimit] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  if (!ready) return <OpsShell>{null}</OpsShell>;
  const saved = logistics.returns;
  const now = { payers: payers ?? saved.payers, on: on ?? saved.on, limit: limit ?? saved.limit.toLocaleString("en-NG") };
  const value = Number(now.limit.replace(/[^\d]/g, ""));
  const bad = now.on && (!value || value < 1_000 || value > 100_000);
  const more = Math.round(((value - saved.limit) / 5_000) * 9);
  const back = "/admin/logistics?tab=returns";

  function save() {
    setTried(true);
    if (bad) return;
    logistics.set((state) => ({ ...state, returns: { payers: now.payers, on: now.on, limit: now.on ? value : saved.limit, at: Date.now(), by: who.me } }));
    const changes = RETURN_RULES.filter((rule) => now.payers[rule.key] !== saved.payers[rule.key]).map((rule) => `${rule.reason}: ${now.payers[rule.key]}`);
    if (now.on && value !== saved.limit) changes.push(`Refund without a return under ${naira(value)}`);
    if (now.on !== saved.on) changes.push(now.on ? "Refund without a return on" : "Refund without a return off");
    logistics.log("Changed return rules", "Return rules", changes.join(" · ") || "Saved with no changes", "money");
    opsFlash("Return rules saved — they apply to returns opened from now");
    router.push(back);
  }

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={[home, { label: "Returns", href: back }]} title="Return rules" line="Applies to returns opened after you save">
          <Link href={back} className={btn.ghost}>
            Cancel
          </Link>
        </Head>
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <Table label="Who pays postage back" head={["Reason", "Who pays postage back"]}>
            {RETURN_RULES.map((rule) => (
              <tr key={rule.key} className="border-t border-forest/10">
                <td className={`${td} font-semibold`}>{rule.reason}</td>
                <td className={td}>
                  <select aria-label={`Who pays · ${rule.reason}`} value={now.payers[rule.key]} onChange={(event) => setPayers({ ...now.payers, [rule.key]: event.target.value })} disabled={!who.edit} className="w-full min-w-[14rem] rounded-xl border border-forest/20 bg-white px-3 py-2.5 text-forest-deep">
                    {RETURN_PAYERS.map((payer) => (
                      <option key={payer}>{payer}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </Table>
          <div className="space-y-3">
            <section className={`${opsCard} p-4`}>
              <Switch on={now.on} onChange={setOn} disabled={!who.edit} label={<span className="font-semibold">Refund without a return under</span>} />
              <Field label="Limit" className="mt-3">
                <span className="relative block">
                  <span className="pointer-events-none absolute left-4 top-[1.15rem] font-semibold text-forest-deep">₦</span>
                  <input value={now.limit} onChange={(event) => setLimit(event.target.value.replace(/[^\d,]/g, ""))} disabled={!who.edit || !now.on} inputMode="numeric" className={`${input} pl-8 ${tried && bad ? "border-2 border-clay" : "border-forest/20"}`} />
                </span>
              </Field>
              <p className={`mt-2 text-sm ${tried && bad ? "text-clay-deep" : "text-forest/70"}`}>
                {tried && bad
                  ? "Pick a limit between ₦1,000 and ₦100,000."
                  : !now.on
                    ? "Every return is posted back to the creator."
                    : value === saved.limit || !value
                      ? `Now ${naira(saved.limit)}. Sending it back would cost more than the piece.`
                      : `Was ${naira(REFUND_UNDER === saved.limit ? REFUND_UNDER : saved.limit)}. About ${Math.abs(more)} ${more >= 0 ? "more" : "fewer"} returns a month would be refunded without posting back.`}
              </p>
            </section>
            {who.edit ? (
              <button type="button" onClick={save} className={`${btn.clay} w-full py-3`}>
                Save rules
              </button>
            ) : (
              <ReadOnly />
            )}
          </div>
        </div>
      </div>
    </OpsShell>
  );
}

export const KWIK_ROUTES = [
  { key: "lagos", name: "Lagos → Lagos · same day", now: "GIG · Sendbox", available: true },
  { key: "ogun", name: "Lagos → Ogun", now: "GIG · Sendbox", available: true },
  { key: "nigeria", name: "Lagos → rest of Nigeria", now: "GIG · Sendbox", available: true },
  { key: "abroad", name: "Nigeria → abroad", now: "DHL", available: false },
];
