"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import OpsShell, { opsToast } from "@/components/ops/OpsShell";
import { useDelivery } from "@/components/ops/delivery/useDelivery";
import { gigState, useLogistics, useLogisticsMe } from "@/components/ops/logistics/useLogistics";
import { Field, input, Line, Logo, Modal, Side, Table, td, Tile, tint } from "@/components/ops/logistics/parts";
import { btn, Callout, monoLabel, naira, opsCard, Switch, useLoading } from "@/components/ops/ui";
import {
  BACKUP_RULE,
  BOOKED_TODAY,
  CUSTOMS_CODES,
  CUSTOMS_COUNTRIES,
  FAR_KM,
  GIG_OUTAGE,
  LAST_FAILURE,
  inCurrency,
  millions,
  money,
  rise,
  RATE_CHANGE,
  RATES,
  RETURN_RULES,
  RETURNS_NOVEMBER,
  signed,
  SIZES,
  SUMMARY,
  WEEK_FAILED,
  type Courier,
  type Route,
} from "@/data/logistics";
import { OUTAGE } from "@/data/delivery";

const TABS = [
  { id: "couriers", label: "Couriers" },
  { id: "routes", label: "Routes and times" },
  { id: "rates", label: "Rates" },
  { id: "pickup", label: "Pickup and drop-off" },
  { id: "customs", label: "Customs" },
  { id: "failed", label: "Failed bookings" },
  { id: "returns", label: "Returns" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** The GIG outage started this long ago, as the delivery queue tells it. */
export const OUTAGE_AGO = 20 * 3_600_000;
export const HELD_FOR_DHL = 23;

export function clock(at: number) {
  return new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
export function when(at: number) {
  const day = new Date(at).toDateString() === new Date().toDateString() ? "" : new Date(at).toDateString() === new Date(Date.now() - 86_400_000).toDateString() ? "yesterday " : `${new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} `;
  return `${day}${clock(at)}`;
}

export default function LogisticsHome() {
  const params = useSearchParams();
  const tab: Tab = TABS.find((one) => one.id === params.get("tab"))?.id ?? "couriers";
  const loading = useLoading(params.get("demo"));
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const delivery = useDelivery();
  const ready = logistics.ready && who.ready && delivery.ready && !loading;

  const paused = Object.keys(logistics.state.paused).filter((id) => logistics.state.paused[id as Courier["id"]]);
  const live = logistics.couriers.filter((courier) => courier.status === "connected").length - paused.length;
  const line = !ready
    ? "Loading…"
    : tab === "couriers" && paused.length
      ? `${live} couriers live · ${paused.length} paused`
      : tab === "failed"
        ? logistics.failing.length
          ? `${logistics.couriers.length} couriers · ${SUMMARY.inTransit.toLocaleString("en-NG")} parcels in transit · ${logistics.failing.length} failed today`
          : `${logistics.couriers.length} couriers · ${SUMMARY.inTransit.toLocaleString("en-NG")} parcels in transit · every booking through today`
        : `${logistics.couriers.length} couriers · ${SUMMARY.inTransit.toLocaleString("en-NG")} parcels in transit · ${SUMMARY.firstTime}% booked first time`;

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        {ready && tab === "couriers" && <OutageBanner />}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">Logistics</h1>
            <p className="text-forest/70" aria-live="polite">
              {line}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/logistics/invoices" className={btn.ghost}>
              Courier invoices
            </Link>
            {who.lead && (
              <Link href="/admin/logistics/couriers/new" className={btn.clay}>
                + Add a courier
              </Link>
            )}
          </div>
        </div>

        <nav aria-label="Logistics sections" className="mt-5 overflow-x-auto border-b border-forest/15">
          <ul className="flex min-w-max gap-6">
            {TABS.map((one, index) => (
              <li key={one.id}>
                <Link
                  href={index === 0 ? "/admin/logistics" : `/admin/logistics?tab=${one.id}`}
                  replace
                  aria-current={tab === one.id ? "page" : undefined}
                  className={`-mb-px block border-b-2 pb-2.5 font-semibold ${tab === one.id ? "border-clay text-forest-deep" : "border-transparent text-forest/60 hover:text-forest-deep"}`}
                >
                  {one.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-4">
          {!ready ? (
            <Skeleton tab={tab} />
          ) : tab === "couriers" ? (
            <Couriers />
          ) : tab === "routes" ? (
            <Routes />
          ) : tab === "rates" ? (
            <Rates picked={params.get("route")} />
          ) : tab === "pickup" ? (
            <Pickup />
          ) : tab === "customs" ? (
            <Customs />
          ) : tab === "failed" ? (
            <Failed />
          ) : (
            <Returns />
          )}
        </div>
      </div>
    </OpsShell>
  );
}

function Skeleton({ tab }: { tab: Tab }) {
  if (tab === "couriers")
    return (
      <div className="grid gap-3 md:grid-cols-2" aria-hidden>
        {[0, 1, 2, 3].map((card) => (
          <div key={card} className={`${opsCard} p-4`}>
            <div className="flex items-center gap-3">
              <span className="h-11 w-11 animate-pulse rounded-xl bg-sand" />
              <span className="h-3 w-48 animate-pulse rounded-full bg-sand" />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[0, 1, 2].map((tile) => (
                <span key={tile} className="h-12 animate-pulse rounded-lg bg-sand" />
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  return (
    <div className={`${opsCard} space-y-3 p-4`} aria-hidden>
      {[0, 1, 2, 3, 4].map((row) => (
        <span key={row} className="block h-9 animate-pulse rounded-lg bg-sand" />
      ))}
    </div>
  );
}

// Couriers ---------------------------------------------------------------------

function OutageBanner() {
  const logistics = useLogistics();
  const delivery = useDelivery();
  const who = useLogisticsMe();
  const gig = gigState(logistics.state, Boolean(delivery.outage));
  if (gig !== "down") return null;
  const since = Date.now() - OUTAGE_AGO;
  const told = logistics.state.creatorsTold;
  function move() {
    delivery.setOutage({ choice: "switch", at: Date.now(), by: who.me });
    logistics.log("Moved waiting pickups to Sendbox", "GIG Logistics · Lagos outage", `${GIG_OUTAGE.waiting} pickups rebooked with Sendbox`, "order");
    opsToast(`${GIG_OUTAGE.waiting} pickups moved to Sendbox — new waybills sent to creators`);
  }
  function tell() {
    logistics.set((now) => ({ ...now, creatorsTold: { at: Date.now(), by: who.me } }));
    logistics.log("Told creators about a courier outage", "GIG Logistics · Lagos outage", `${GIG_OUTAGE.creators} creators told; due dates paused`, "order");
    opsToast(`${GIG_OUTAGE.creators} creators told — their due dates are paused`);
  }
  return (
    <section className={`${opsCard} mb-6 flex gap-4 border-clay/40 p-5`} aria-labelledby="outage-title">
      <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-wash font-display text-clay-deep">
        !
      </span>
      <div className="min-w-0">
        <h2 id="outage-title" className="font-display text-lg text-forest-deep">
          GIG Logistics isn&apos;t answering in Lagos — down since {when(since)}
        </h2>
        <p className="text-forest/80">
          Since then, {GIG_OUTAGE.bookingsSwitched} new bookings went to Sendbox instead. {GIG_OUTAGE.waiting} parcels already booked with GIG are waiting for pickup in Lagos.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {who.edit && (
            <>
              <button type="button" onClick={move} className={btn.clay}>
                Move the {GIG_OUTAGE.waiting} waiting pickups to Sendbox
              </button>
              <button type="button" onClick={tell} disabled={Boolean(told)} className={btn.ghost}>
                {told ? `✓ ${GIG_OUTAGE.creators} creators told` : "Tell affected creators"}
              </button>
            </>
          )}
          <Link href={`/admin/delivery/outages/${OUTAGE.slug}`} className={btn.ghost}>
            See the GIG outage
          </Link>
        </div>
      </div>
    </section>
  );
}

export function courierStatus(courier: Courier, logistics: ReturnType<typeof useLogistics>, handled: boolean) {
  const pause = logistics.state.paused[courier.id];
  const gig = gigState(logistics.state, handled);
  if (pause) return { text: "Paused", flag: true, line: `Paused by ${pause.by} · since ${clock(pause.at)} · ${pause.reason.length > 28 ? `${pause.reason.slice(0, 26)}…` : pause.reason}` };
  if (courier.status === "not-live") return { text: "Not live yet", flag: false, muted: true, line: courier.line };
  if (courier.id === "gig" && gig !== "back") return { text: `Not answering · since ${clock(Date.now() - OUTAGE_AGO)}`, flag: true, line: courier.line };
  if (courier.id === "sendbox" && gig !== "back") return { text: "Connected · 610ms", flag: false, line: "Taking GIG's bookings", share: `${courier.share}% → ${GIG_OUTAGE.sendboxShare}%` };
  return { text: `Connected · ${courier.ping}ms`, flag: false, line: courier.line };
}

function Couriers() {
  const logistics = useLogistics();
  const delivery = useDelivery();
  const who = useLogisticsMe();
  const dhl = logistics.state.paused.dhl;
  const others = (["gig", "sendbox", "kwik"] as const).filter((id) => logistics.state.paused[id]);
  function resume(id: Courier["id"], name: string) {
    const was = logistics.state.paused[id];
    logistics.set((now) => ({ ...now, paused: { ...now.paused, [id]: undefined } }));
    logistics.log("Resumed a courier", name, id === "dhl" && was?.mode === "hold" ? `${HELD_FOR_DHL} held orders booked` : "Taking new bookings again");
    opsToast(id === "dhl" && was?.mode === "hold" ? `DHL resumed — ${HELD_FOR_DHL} held orders are being booked now` : `${name} is taking new bookings again`);
  }
  return (
    <>
      <div className="grid gap-3 md:grid-cols-2">
        {logistics.couriers.map((courier) => {
          const status = courierStatus(courier, logistics, Boolean(delivery.outage));
          return (
            <Link key={courier.id} href={`/admin/logistics/couriers/${courier.id}`} className={`${opsCard} block p-4 hover:border-forest/30 ${status.flag ? "border-clay/50" : ""} ${status.muted ? "bg-white/60" : ""}`}>
              <div className="flex flex-wrap items-start gap-3">
                <Logo courier={courier} />
                <div className="min-w-0 flex-1">
                  <h2 className={`font-display text-lg ${status.muted ? "text-forest/60" : "text-forest-deep"}`}>{courier.name}</h2>
                  <p className={`text-sm ${status.muted ? "text-forest/50" : "text-forest/70"}`}>{status.line}</p>
                </div>
                <p className={`flex items-center gap-1.5 text-sm ${status.flag ? "text-clay-deep" : status.muted ? "text-forest/50" : "text-forest-deep"}`}>
                  <span aria-hidden className={`h-2 w-2 rounded-full ${status.flag ? "bg-clay" : status.muted ? "bg-forest/30" : "bg-forest-deep"}`} />
                  {status.text}
                </p>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <Tile label="Share of parcels" value={status.share ?? (courier.share === undefined ? "—" : courier.share === 0 ? "New" : `${courier.share}%`)} muted={status.muted} />
                <Tile label="On time · 30d" value={courier.onTime ? `${courier.onTime}%` : "—"} muted={status.muted} />
                <Tile label="Avg cost" value={courier.avgCost ? naira(courier.avgCost) : courier.id === "kwik" ? naira(2_400) : "—"} muted={status.muted} />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-4 space-y-3">
        {dhl ? (
          <>
            <Callout>
              {dhl.mode === "hold" ? (
                <>
                  <strong className="font-semibold text-clay-deep">{HELD_FOR_DHL} international orders are waiting for DHL.</strong> They&apos;ll be booked the moment it&apos;s resumed. Buyers see their usual dates for now.
                </>
              ) : (
                <>
                  <strong className="font-semibold text-clay-deep">International checkout is off while DHL is paused.</strong> Buyers in the UK, US and Canada see &ldquo;back soon&rdquo;.
                </>
              )}
            </Callout>
            <div className="flex flex-wrap gap-2">
              {who.edit && (
                <button type="button" onClick={() => resume("dhl", "DHL Express")} className={btn.dark}>
                  Resume DHL
                </button>
              )}
              {dhl.mode === "hold" && (
                <Link href="/admin/logistics/couriers/dhl#held" className={btn.ghost}>
                  See the {HELD_FOR_DHL} orders
                </Link>
              )}
            </div>
          </>
        ) : null}
        {others.map((id) => {
          const courier = logistics.couriers.find((one) => one.id === id)!;
          return (
            <div key={id} className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <Callout>
                  <strong className="font-semibold text-clay-deep">{courier.name} is paused.</strong> {id === "sendbox" ? "New Sendbox bookings go to GIG Logistics." : id === "kwik" ? "Same-day bookings go to GIG Logistics." : "New GIG bookings go to Sendbox."}
                </Callout>
              </div>
              {who.edit && (
                <button type="button" onClick={() => resume(id, courier.name)} className={btn.dark}>
                  Resume {courier.short === "SEN" ? "Sendbox" : courier.short === "KWK" ? "Kwik" : courier.short}
                </button>
              )}
            </div>
          );
        })}
        {!dhl && !others.length && <Callout tone="green">{BACKUP_RULE}</Callout>}
      </div>
    </>
  );
}

// Routes -----------------------------------------------------------------------

const days = (route: Route) => `${route.from}–${route.until} days`;
export const close = (route: Route) => route.actual !== null && route.actual > route.until - 1.2;

function Routes() {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const router = useRouter();
  const [stopping, setStopping] = useState<Route | null>(null);
  const live = logistics.routes.filter((route) => route.on || logistics.state.routes[route.id]?.on === false);
  const offered = logistics.routes.filter((route) => !route.on && logistics.state.routes[route.id]?.on !== false && !route.main);
  const saved = Object.entries(logistics.state.routes)
    .filter(([, change]) => change.from !== undefined)
    .sort((a, b) => b[1].at - a[1].at)[0];
  const savedRoute = saved && logistics.routes.find((route) => route.id === saved[0]);
  const canada = logistics.routes.find((route) => route.id === "ng-ca")!;

  function turnOn(route: Route) {
    logistics.set((now) => ({ ...now, routes: { ...now.routes, [route.id]: { ...now.routes[route.id], on: true, at: Date.now(), by: who.me } } }));
    logistics.log("Turned a route back on", `Nigeria → ${route.to}`, "Buyers there can order again");
    opsToast(`Nigeria → ${route.to} is on again`);
  }

  return (
    <>
      <Table label="Routes and delivery times" head={["From → to", "Main courier", "Backup", "Buyers see", "Actual · 30d", "On"]}>
        {live.map((route) => {
          const isNew = saved?.[0] === route.id;
          const off = !route.on;
          return (
            <tr key={route.id} className={`border-t border-forest/10 ${isNew ? "bg-sage/40" : ""}`}>
              <td className={td}>
                <Link href={`/admin/logistics/routes/${route.id}`} className="font-semibold hover:underline">
                  Nigeria → {route.to}
                </Link>
              </td>
              <td className={td}>
                {route.main}
                {logistics.state.paused.dhl && route.main === "DHL Express" && <span className="text-clay-deep"> · paused</span>}
              </td>
              <td className={td}>{route.backup ?? "—"}</td>
              <td className={`${td} ${off ? "text-clay-deep" : "font-semibold"}`}>{off ? "off" : `${days(route)}${isNew ? " · new" : ""}`}</td>
              <td className={`${td} ${close(route) ? "text-clay-deep" : ""}`}>{route.actual === null ? "—" : `${route.actual} days${route.id === "ng-ng" ? " avg" : ""}`}</td>
              <td className={td}>
                <Switch on={route.on} name={`Nigeria → ${route.to} on`} disabled={!who.edit} onChange={(on) => (on ? turnOn(route) : setStopping(route))} />
              </td>
            </tr>
          );
        })}
        {offered.map((route) => (
          <tr key={route.id} className="border-t border-forest/10 text-forest/50">
            <td className={td}>
              <Link href={`/admin/logistics/routes/${route.id}`} className="font-semibold hover:text-forest-deep hover:underline">
                Nigeria → {route.to}
              </Link>
            </td>
            <td className={td}>—</td>
            <td className={td}>—</td>
            <td className={td}>not offered</td>
            <td className={td}>—</td>
            <td className={td}>
              <Switch on={false} name={`Open Nigeria → ${route.to}`} disabled={!who.edit} onChange={() => router.push(`/admin/logistics/routes/${route.id}`)} />
            </td>
          </tr>
        ))}
      </Table>
      <div className="mt-4 space-y-3">
        {savedRoute && (
          <Callout tone="green">
            {savedRoute.to} now shows {days(savedRoute)} for orders placed from {clock(saved[1].at)} today. {savedRoute.placedSince ?? 0} earlier orders keep their dates.
          </Callout>
        )}
        {close(canada) && !logistics.state.routes["ng-ca"]?.from && (
          <Callout>
            <strong className="font-semibold text-clay-deep">
              Canada is averaging {canada.actual} days against a promise of {canada.from}–{canada.until}.
            </strong>{" "}
            Still inside, but close to the edge — worth showing {canada.from + 1}–{canada.until + 1}.{" "}
            {who.edit && (
              <Link href="/admin/logistics/routes/ng-ca" className="font-semibold text-forest-deep underline underline-offset-2">
                Change Canada&apos;s times
              </Link>
            )}
          </Callout>
        )}
        {live
          .filter((route) => !route.on)
          .map((route) => (
            <Callout key={route.id}>
              <strong className="font-semibold text-clay-deep">Nigeria → {route.to} is off.</strong> Buyers there see &ldquo;not delivering here right now&rdquo;. Orders already placed still ship.
            </Callout>
          ))}
      </div>
      {stopping && <StopRoute route={stopping} onClose={() => setStopping(null)} />}
    </>
  );
}

function StopRoute({ route, onClose }: { route: Route; onClose: () => void }) {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const bad = reason.trim().length < 8;
  function stop() {
    setTried(true);
    if (bad) return;
    logistics.set((now) => ({ ...now, routes: { ...now.routes, [route.id]: { ...now.routes[route.id], on: false, at: Date.now(), by: who.me } } }));
    logistics.log("Turned a route off", `Nigeria → ${route.to}`, reason.trim());
    opsToast(`Nigeria → ${route.to} is off — buyers there can't order for now`);
    onClose();
  }
  return (
    <Modal id="stop-title" title={`Stop delivering to ${route.to}?`} onClose={onClose}>
      <p className="mt-1 text-forest/70">Buyers there see &ldquo;not delivering here right now&rdquo; at checkout. Orders already placed still ship with {route.main}.</p>
      <Field label="Reason · goes in the log" className="mt-4">
        <input value={reason} onChange={(event) => setReason(event.target.value)} className={`${input} ${tried && bad ? "border-2 border-clay" : "border-forest/20"}`} placeholder="e.g. Courier strike at the border" />
      </Field>
      {tried && bad && <p className="mt-1 text-sm text-clay-deep">Say why in a few words — the team sees this in the log.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={stop} className={btn.danger}>
          Turn it off
        </button>
        <button type="button" onClick={onClose} className={btn.ghost}>
          Keep it on
        </button>
      </div>
    </Modal>
  );
}

// Rates ------------------------------------------------------------------------

const PLURAL = { envelope: "Envelopes", small: "Small boxes", large: "Large boxes" };
const rateChoice = { pass: "DHL's increase is passed on to buyers", "absorb-small": "FITS absorbs DHL's increase on envelopes and small boxes; large boxes go up", "absorb-all": "FITS absorbs all of DHL's increase" };

function Rates({ picked }: { picked: string | null }) {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const table = logistics.rate(RATES.some((one) => one.id === picked) ? picked! : "ng-uk");
  const country = table.title.split(" → ")[1].replace("United Kingdom", "the UK").replace("United States", "the US");
  const losing = SIZES.filter((size) => table.rows[size.key].buyer < inCurrency(table, table.rows[size.key].cost));
  const change = logistics.state.rateChange;
  const short = table.label.split(" → ")[1];
  return (
    <>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Route">
        {RATES.map((one) => (
          <Link
            key={one.id}
            role="tab"
            aria-selected={one.id === table.id}
            href={`/admin/logistics?tab=rates&route=${one.id}`}
            replace
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${one.id === table.id ? "bg-forest-deep text-cream" : "border border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
          >
            {one.label}
          </Link>
        ))}
      </div>
      <div className="mt-4">
        <Table label={`${table.title} rates`} head={["Parcel size", "Buyer pays", `FITS pays ${table.courier}`, "Difference", "Parcels · 30d"]}>
          {SIZES.map((size) => {
            const row = table.rows[size.key];
            const cost = inCurrency(table, row.cost);
            const diff = row.buyer - cost;
            return (
              <tr key={size.key} className="border-t border-forest/10">
                <td className={`${td} font-semibold`}>{size.label}</td>
                <td className={td}>{money(table.currency, row.buyer)}</td>
                <td className={td}>{table.currency === "₦" ? naira(row.cost) : `${naira(row.cost)} · ${money(table.currency, cost)}`}</td>
                <td className={`${td} font-semibold ${diff < 0 ? "text-clay-deep" : ""}`}>{signed(table.currency, diff)}</td>
                <td className={td}>{row.parcels}</td>
              </tr>
            );
          })}
        </Table>
      </div>
      <div className="mt-4 space-y-3">
        {losing.length ? (
          <Callout>
            FITS aims to roughly break even on delivery. {losing.map((size, index) => (index ? PLURAL[size.key].toLowerCase() : PLURAL[size.key])).join(" and ")} to {country} lose{" "}
            {losing.map((size) => money(table.currency, inCurrency(table, table.rows[size.key].cost) - table.rows[size.key].buyer)).join(" and ")} each{table.id === "ng-uk" ? " since DHL's October increase" : ""}.
          </Callout>
        ) : (
          <Callout tone="green">FITS aims to roughly break even on delivery. Every size to {country} covers what {table.courier} charges.</Callout>
        )}
        {table.courier === "DHL" &&
          (change ? (
            <Callout tone="green">
              From {RATE_CHANGE.from}: {rateChoice[change.choice]}. Decided by {change.by}.
            </Callout>
          ) : (
            <Callout>
              <strong className="font-semibold text-clay-deep">
                DHL is raising international prices by {RATE_CHANGE.percent}% from {RATE_CHANGE.from}.
              </strong>{" "}
              About {millions(rise(logistics.rate("ng-uk")).monthly)} more a month on UK parcels at this volume.{" "}
              <Link href={`/admin/logistics/rate-change/${RATE_CHANGE.id}`} className="font-semibold text-forest-deep underline underline-offset-2">
                Decide what buyers pay
              </Link>
            </Callout>
          ))}
      </div>
      {who.edit && (
        <Link href={`/admin/logistics/rates/${table.id}`} className={`${btn.ghost} mt-4`}>
          Edit {short} rates
        </Link>
      )}
    </>
  );
}

// Pickup -----------------------------------------------------------------------

function Pickup() {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const far = logistics.pickup.reduce((sum, row) => sum + (row.far ?? 0), 0);
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0">
        <Table label="Pickup and drop-off by state" head={["State", "Pickup at the door", "Nearest drop-off", "Creators"]}>
          {logistics.pickup.map((row) => (
            <tr key={row.state} className="border-t border-forest/10">
              <td className={`${td} font-semibold`}>{row.state}</td>
              <td className={`${td} ${row.pickup.length ? "" : "text-clay-deep"}`}>{row.pickup.length ? row.pickup.join(" · ") : "Drop-off only"}</td>
              <td className={td}>{row.dropoff}</td>
              <td className={td}>{row.creators}</td>
            </tr>
          ))}
        </Table>
        {logistics.state.dropoffs.length > 0 && (
          <p className="mt-3 text-sm text-forest/70">
            Added: {logistics.state.dropoffs.map((point) => `${point.name} (${point.state}) by ${point.by}`).join(" · ")}
          </p>
        )}
      </div>
      <div className="space-y-3">
        <Side title="No pickup · drop-off far away">
          {far ? (
            <>
              <p className="font-display text-3xl text-clay-deep">{far} creators</p>
              <p className="mt-1 text-sm text-forest/75">More than {FAR_KM} km from a drop-off point. Their making times include an extra 2 days for the trip.</p>
            </>
          ) : (
            <>
              <p className="font-display text-3xl text-forest-deep">None</p>
              <p className="mt-1 text-sm text-forest/75">Every creator is within {FAR_KM} km of a drop-off point.</p>
            </>
          )}
        </Side>
        {who.edit && (
          <Link href="/admin/logistics/drop-off/new" className={`${btn.ghost} w-full py-3`}>
            Add a drop-off point
          </Link>
        )}
      </div>
    </div>
  );
}

// Customs ----------------------------------------------------------------------

function Customs() {
  const logistics = useLogistics();
  return (
    <>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Table label="Import duty by country" head={["Country", "Duty", "Prepaid at checkout", "Notes"]}>
          {CUSTOMS_COUNTRIES.map((row) => (
            <tr key={row.country} className="border-t border-forest/10">
              <td className={`${td} font-semibold`}>{row.country}</td>
              <td className={td}>{row.duty}</td>
              <td className={td}>{row.prepaid}</td>
              <td className={td}>{row.note}</td>
            </tr>
          ))}
        </Table>
        <Side title="Customs codes by category">
          <ul className="space-y-2">
            {CUSTOMS_CODES.map((item) => (
              <li key={item.id}>
                <Link href={`/admin/logistics/customs/${item.id}`} className={`${tint} flex items-center justify-between gap-3 px-3 py-2.5 text-forest/80 hover:bg-sand`}>
                  {item.label}
                  <span className="font-semibold text-forest-deep">{logistics.state.customs[item.id]?.code ?? item.code}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Side>
      </div>
      <div className="mt-4">
        <Callout tone="green">Prepaying duty means buyers abroad are never asked to pay at their door — the most common reason parcels used to come back.</Callout>
      </div>
    </>
  );
}

// Failed bookings --------------------------------------------------------------

function Failed() {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const [busy, setBusy] = useState<string | null>(null);
  const [week, setWeek] = useState(false);
  const fixed = Object.entries(logistics.state.failed);

  function retry(id: string) {
    const order = logistics.failing.find((one) => one.id === id)!;
    setBusy(id);
    window.setTimeout(() => {
      setBusy(null);
      if (order.fix === "retry") {
        logistics.set((now) => ({ ...now, failed: { ...now.failed, [id]: { how: "retried", note: `Booked with ${order.courier} on retry`, at: Date.now(), by: who.me } } }));
        logistics.log("Retried a failed booking", id, `Booked with ${order.courier}`, "order");
        opsToast(`${id} booked with ${order.courier} — waybill sent to ${order.creator}`);
      } else {
        logistics.set((now) => ({ ...now, retriesFailed: { ...now.retriesFailed, [id]: (now.retriesFailed[id] ?? 0) + 1 } }));
        opsToast(`${id} failed again — it needs fixing first`);
      }
    }, 1200);
  }

  if (!logistics.failing.length)
    return (
      <>
        <section className={`${opsCard} flex flex-col gap-6 p-8 sm:flex-row sm:items-center`}>
          <span aria-hidden className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sage text-5xl text-forest-deep">
            ✓
          </span>
          <div>
            <h2 className="font-display text-2xl text-forest-deep">Every booking went through today</h2>
            <p className="mt-1 text-forest/70">
              {BOOKED_TODAY + fixed.length} parcels booked since midnight. {fixed.length ? `${fixed.length} needed a second go and are booked now.` : `The last failure was ${LAST_FAILURE}.`}
            </p>
            <button type="button" onClick={() => setWeek(!week)} aria-expanded={week} className={`${btn.ghost} mt-4`}>
              {week ? "Hide this week's failures" : "See this week's failures"}
            </button>
          </div>
        </section>
        {week && <WeekList />}
      </>
    );

  return (
    <>
      <Table label="Bookings the courier refused" head={["Order", "Creator", "Courier", "Why it failed", <span key="a" className="sr-only">Actions</span>]}>
        {logistics.failing.map((order) => {
          const again = logistics.state.retriesFailed[order.id];
          return (
            <tr key={order.id} className="border-t border-forest/10">
              <td className={`${td} font-semibold`}>{order.id}</td>
              <td className={td}>
                {order.creator} · {order.city}
              </td>
              <td className={td}>{order.courier}</td>
              <td className={td}>
                {order.why}
                {again ? <span className="block text-sm text-clay-deep">Failed again on retry — fix it first</span> : null}
              </td>
              <td className={`${td} text-right`}>
                {who.edit && (
                  <span className="inline-flex gap-2">
                    <button type="button" onClick={() => retry(order.id)} disabled={busy === order.id} className={`${btn.clay} px-3 py-1.5 text-sm`} aria-label={`Retry ${order.id}`}>
                      {busy === order.id ? "Retrying…" : "Retry"}
                    </button>
                    <Link href={`/admin/logistics/failed/${order.id}`} className={`${btn.ghost} px-3 py-1.5 text-sm ${again ? "border-clay" : ""}`} aria-label={`Fix ${order.id}`}>
                      Fix
                    </Link>
                  </span>
                )}
              </td>
            </tr>
          );
        })}
      </Table>
      <div className="mt-4">
        <Callout>Creators see &ldquo;booking your courier&rdquo; while these wait. After 2 hours unresolved, the creator is told and can drop off instead.</Callout>
      </div>
      {fixed.length > 0 && (
        <p className="mt-3 text-sm text-forest/70">
          Booked since: {fixed.map(([id, item]) => `${id} (${item.how} by ${item.by})`).join(" · ")}
        </p>
      )}
    </>
  );
}

function WeekList() {
  const logistics = useLogistics();
  const today = Object.entries(logistics.state.failed).map(([id, item]) => ({ id, creator: logistics.failing.find((one) => one.id === id)?.creator ?? "", why: item.note, fixed: `Today · ${item.how} by ${item.by}` }));
  return (
    <div className="mt-4">
      <Table label="This week's failed bookings" head={["Order", "Creator", "What happened", "Fixed"]}>
        {[...today, ...WEEK_FAILED].map((row) => (
          <tr key={row.id} className="border-t border-forest/10">
            <td className={`${td} font-semibold`}>{row.id}</td>
            <td className={td}>{row.creator || "—"}</td>
            <td className={td}>{row.why}</td>
            <td className={td}>{row.fixed}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}

// Returns ----------------------------------------------------------------------

function Returns() {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const rules = logistics.returns;
  function toggle(on: boolean) {
    logistics.set((now) => ({ ...now, returns: { ...rules, on, at: Date.now(), by: who.me } }));
    logistics.log(on ? "Turned on refunds without a return" : "Turned off refunds without a return", "Return rules", `Under ${naira(rules.limit)}`, "money");
    opsToast(on ? `Pieces under ${naira(rules.limit)} are refunded without posting back` : "Every return is posted back now");
  }
  return (
    <>
      <section className={`${opsCard} flex flex-col gap-6 p-8 sm:flex-row sm:items-center`}>
        <span aria-hidden className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sage text-5xl text-forest-deep">
          ✓
        </span>
        <div>
          <h2 className="font-display text-2xl text-forest-deep">No returns so far in December</h2>
          <p className="mt-1 text-forest/70">
            November had {RETURNS_NOVEMBER.count} returns ({RETURNS_NOVEMBER.share} of orders). The rules below still apply when one comes in.
          </p>
          <p className="mt-4 flex flex-wrap gap-2">
            <a href="#november" className={btn.ghost}>
              See November
            </a>
            {who.edit && (
              <Link href="/admin/logistics/returns/edit" className={btn.ghost}>
                Edit return rules
              </Link>
            )}
          </p>
        </div>
      </section>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Table label="Who pays to send a return back" head={["Reason", "Who pays postage back", "Return courier"]}>
          {RETURN_RULES.map((rule) => (
            <tr key={rule.key} className="border-t border-forest/10">
              <td className={`${td} font-semibold`}>{rule.reason}</td>
              <td className={td}>{rules.payers[rule.key] ?? rule.payer}</td>
              <td className={td}>{(rules.payers[rule.key] ?? rule.payer) === "Not returnable" ? "—" : rule.courier}</td>
            </tr>
          ))}
        </Table>
        <div className="space-y-3">
          <section id="november" className={`${opsCard} scroll-mt-24 p-4`}>
            <h2 className={monoLabel}>November</h2>
            <dl className="mt-3 space-y-2">
              <Line label="Returns" value={`${RETURNS_NOVEMBER.count} · ${RETURNS_NOVEMBER.share} of orders`} />
              <Line label="Return postage paid by FITS" value={naira(RETURNS_NOVEMBER.postage)} />
              <Line label="Recovered from couriers" value={naira(RETURNS_NOVEMBER.recovered)} />
            </dl>
            <p className="mt-2 text-sm text-forest/65">None so far in December.</p>
          </section>
          <section className={`${opsCard} p-4`}>
            <Switch on={rules.on} onChange={toggle} disabled={!who.edit} label={<span className="font-semibold">Refund without a return under {naira(rules.limit)}</span>} />
            <p className="mt-2 text-sm text-forest/70">Sending it back would cost more than the piece.</p>
          </section>
        </div>
      </div>
    </>
  );
}
