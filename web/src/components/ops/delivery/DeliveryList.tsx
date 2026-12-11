"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import OpsShell, { opsToast } from "@/components/ops/OpsShell";
import { useMe } from "@/components/ops/disputes/DisputeCase";
import { useDelivery } from "@/components/ops/delivery/useDelivery";
import { AllClear, Badge, btn, Callout, FilterTabs, Kbd, monoLabel, opsCard, SkeletonRows, useKeys, useLoading } from "@/components/ops/ui";
import { KIND_LABEL, ON_TIME_30, OUTAGE, promisedLabel, RESOLVED_SEED, type DeliveryFilter, type DeliveryOrder } from "@/data/delivery";

const FILTERS: DeliveryFilter[] = ["late", "risk", "courier", "customs", "resolved"];
const COURIERS = ["all", "DHL", "GIG", "Kwik"] as const;
const ROUTES = [
  { id: "all", label: "All routes" },
  { id: "domestic", label: "Within Nigeria" },
  { id: "abroad", label: "Lagos → abroad" },
  { id: "uk", label: "Lagos → UK" },
] as const;

export function KindBadge({ order, label }: { order: DeliveryOrder; label?: string }) {
  return <Badge tone="clay">{label ?? KIND_LABEL[order.kind]}</Badge>;
}

/** /admin/delivery — `?show=`, `?courier=`, `?route=`, `?demo=loading|empty`. */
export default function DeliveryList() {
  const router = useRouter();
  const params = useSearchParams();
  const demo = params.get("demo");
  const loading = useLoading(demo);
  const delivery = useDelivery();
  const me = useMe();
  const show = params.get("show") as DeliveryFilter | null;
  const filter: DeliveryFilter | "all" = show && FILTERS.includes(show) ? show : "all";
  const courier = (params.get("courier") ?? (filter === "courier" ? "DHL" : "all")) as (typeof COURIERS)[number];
  const route = (params.get("route") ?? (filter === "courier" ? "abroad" : "all")) as (typeof ROUTES)[number]["id"];
  const empty = demo === "empty";
  const counts = empty ? { open: 0, late: 0, risk: 0, courier: 0, customs: 0, resolved: 0 } : delivery.counts;
  const rows = empty
    ? []
    : delivery.sorted.filter((order) => delivery.matches(order, filter) && (courier === "all" || order.courier === courier) && (route === "all" || order.route === route || (route === "abroad" && order.route !== "domestic")));

  useKeys((key) => {
    if (key === "n") openNext();
  });

  function openNext() {
    const next = empty ? undefined : delivery.nextLate();
    if (next) router.push(`/admin/delivery/${next.slug}`);
    else opsToast("No late orders right now");
  }

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value === "all") next.delete(key);
    else next.set(key, value);
    router.replace(`/admin/delivery${next.toString() ? `?${next}` : ""}`);
  }

  const stuck = rows.filter((order) => order.kind === "courier");
  function tellAll() {
    stuck.forEach((order) => delivery.change(order.id, (now) => ({ ...now, told: Date.now() })));
    opsToast(`Told all ${stuck.length} buyers about the delay — nothing for them to do`);
  }
  function traceAll() {
    stuck.forEach((order) => delivery.change(order.id, (now) => (now.trace ? now : { ...now, trace: { at: Date.now(), by: me } })));
    opsToast(`One DHL trace opened for all ${stuck.length} parcels — reply due in 2 days`);
  }
  const allTold = stuck.length > 0 && stuck.every((order) => delivery.of(order).told);
  const allTraced = stuck.length > 0 && stuck.every((order) => delivery.of(order).trace);

  const line = loading
    ? "Loading orders…"
    : !counts.open
      ? "Nothing needs attention"
      : filter === "courier"
        ? `${counts.courier} stuck · all with DHL · all last scanned at Lagos hub`
        : filter === "resolved"
          ? `${counts.resolved} resolved this week`
          : filter === "all"
            ? `${counts.open} need attention · ${counts.late} late · ${counts.risk} at risk`
            : `${counts[filter]} ${filter === "late" ? "late" : filter === "risk" ? "at risk" : "held at customs"}`;
  const overTwo = delivery.open.filter((order) => order.lateDays > 2).length;

  return (
    <OpsShell delivery={empty ? 0 : undefined}>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">Delivery windows</h1>
            <p className="mt-1 text-forest/70" role="status">
              {line}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/admin/delivery/rules" className={btn.ghost}>
              Rules and thresholds
            </Link>
            <button type="button" onClick={openNext} className={btn.clay}>
              Open the next late order <Kbd light>N</Kbd>
            </button>
          </div>
        </div>

        {filter === "all" && !empty && counts.open > 0 && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="On time · last 30 days" value={`${ON_TIME_30}%`} line="target 95%" clay />
            <Stat label="Late now" value={String(counts.late)} line={`${overTwo} over 2 days`} clay />
            <Stat label="At risk · next 24h" value={String(counts.risk)} line="not marked ready" />
            <Stat label="Courier stuck" value={String(counts.courier)} line="all DHL Lagos" />
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <FilterTabs
            base="/admin/delivery"
            active={filter}
            firstIsAll={false}
            tabs={[
              { id: "late", label: "Late", count: counts.late },
              { id: "risk", label: "At risk", count: counts.risk },
              { id: "courier", label: "Courier stuck", count: counts.courier },
              { id: "customs", label: "Customs", count: counts.customs },
              { id: "resolved", label: "Resolved this week", count: counts.resolved },
            ]}
          />
          <div className="flex flex-wrap items-center gap-3">
            {filter !== "all" && (
              <Link href="/admin/delivery" replace className="text-sm font-semibold text-forest-deep underline decoration-forest/30 underline-offset-2">
                Show all
              </Link>
            )}
            <Select label="Courier" value={courier} onChange={(value) => setParam("courier", value)} options={COURIERS.map((id) => ({ id, label: id === "all" ? "All couriers" : id }))} />
            <Select label="Route" value={route} onChange={(value) => setParam("route", value)} options={ROUTES.map((entry) => ({ id: entry.id, label: entry.label }))} />
          </div>
        </div>

        {filter === "all" && !empty && !loading && !delivery.outage && (
          <div className="mt-4">
            <Callout>
              <strong className="font-semibold text-clay-deep">GIG&apos;s booking system is down in Lagos.</strong> {OUTAGE.affected} parcels affected; creators&apos; due dates are paused.{" "}
              <Link href={`/admin/delivery/outages/${OUTAGE.slug}`} className="font-semibold text-forest-deep underline underline-offset-2">
                Handle the outage
              </Link>
            </Callout>
          </div>
        )}
        {filter === "courier" && !empty && stuck.length > 0 && (
          <div className="mt-4">
            <Callout>
              <strong className="font-semibold text-clay-deep">All {stuck.length} have sat at DHL Lagos hub since {stuck[0].last.replace("DHL · Lagos hub since ", "")}.</strong> DHL&apos;s status page reports a sorting delay at Lagos. This is a courier issue — no creator is at fault.
            </Callout>
          </div>
        )}

        {empty || (!loading && !counts.open && filter !== "resolved") ? (
          <AllClear
            title="Every order is on time"
            line="96.1% on time in the last 30 days — above the 95% target. 24 late orders were sorted this week, 19 without the buyer having to ask."
            actions={[{ label: "See resolved this week", href: "/admin/delivery?show=resolved" }]}
          />
        ) : filter === "resolved" ? (
          <Resolved />
        ) : (
          <div className={`${opsCard} relative mt-4 overflow-x-auto`}>
            <table className="w-full min-w-[62rem] text-left text-[15px]">
              <thead className="bg-sand/50">
                <tr>
                  <th scope="col" className={`${monoLabel} w-28 py-3 pl-4`}>
                    Order
                  </th>
                  <th className="w-16">
                    <span className="sr-only">Photo</span>
                  </th>
                  {["Piece and buyer", "Creator", "Promised", "Status", "Last thing that happened"].map((head) => (
                    <th key={head} scope="col" className={`${monoLabel} py-3 pr-4`}>
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? <SkeletonRows columns={7} rows={5} /> : rows.map((order) => <OrderRow key={order.id} order={order} />)}
                {!loading && !rows.length && (
                  <tr className="border-t border-forest/10">
                    <td colSpan={7} className="px-4 py-10 text-center text-forest/70">
                      Nothing matches.{" "}
                      <Link href="/admin/delivery" className="font-semibold text-forest-deep underline">
                        Show all
                      </Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {filter === "courier" && !empty && !loading && stuck.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" disabled={allTold} onClick={tellAll} className={btn.clay}>
              {allTold ? `All ${stuck.length} buyers told` : `Tell all ${stuck.length} buyers about the delay`}
            </button>
            <button type="button" disabled={allTraced} onClick={traceAll} className={btn.dark}>
              {allTraced ? "DHL trace open for all" : `Open one trace with DHL for all ${stuck.length}`}
            </button>
          </div>
        )}
        {filter === "all" && !empty && !loading && counts.open > 0 && (
          <p className="mt-4 text-sm text-forest/65">
            <Link href="/admin/delivery/creators" className="font-semibold text-forest-deep underline decoration-forest/30 underline-offset-2">
              On-time by creator
            </Link>{" "}
            — who&apos;s often late, and who has been warned.
          </p>
        )}
      </div>
    </OpsShell>
  );
}

function Stat({ label, value, line, clay = false }: { label: string; value: string; line: string; clay?: boolean }) {
  return (
    <section className={`${opsCard} p-4`}>
      <h2 className={`${monoLabel} !text-[10px]`}>{label}</h2>
      <p className={`mt-1 font-display text-3xl ${clay ? "text-clay-deep" : "text-forest-deep"}`}>{value}</p>
      <p className="text-sm text-forest/70">{line}</p>
    </section>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: { id: string; label: string }[] }) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="appearance-none rounded-xl border border-forest/15 bg-white py-2 pl-3 pr-9 text-sm font-semibold text-forest-deep">
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-forest/60">
        ▾
      </span>
    </label>
  );
}

function OrderRow({ order }: { order: DeliveryOrder }) {
  const router = useRouter();
  const delivery = useDelivery();
  const state = delivery.of(order);
  const last = state.trace ? `DHL trace open · reply due ${new Date(state.trace.at + 2 * 86_400_000).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "")}` : state.invoiceSent ? "Invoice sent to DHL customs" : state.nudges?.length ? "Nudged just now" : order.last;
  return (
    <tr onClick={() => router.push(`/admin/delivery/${order.slug}`)} className="cursor-pointer border-t border-forest/10 text-forest-deep hover:bg-forest/[0.02]">
      <td className="py-3 pl-4 font-mono text-sm font-bold">{order.id}</td>
      <td className="py-3">
        <span className="relative block h-[3.25rem] w-11 overflow-hidden rounded-lg bg-sand">
          <Image src={order.image} alt="" fill sizes="44px" className="object-cover" />
        </span>
      </td>
      <td className="py-3 pr-4">
        <Link href={`/admin/delivery/${order.slug}`} onClick={(event) => event.stopPropagation()} className="block font-semibold hover:underline">
          {order.piece}
        </Link>
        <span className="block text-sm text-forest/65">
          {order.buyer.short} · {order.buyer.city}
        </span>
      </td>
      <td className="py-3 pr-4">{order.creator}</td>
      <td className="py-3 pr-4">
        <span className="block">{promisedLabel(order)}</span>
        <span className="block text-sm text-clay-deep">{order.lateLine}</span>
      </td>
      <td className="py-3 pr-4">
        <KindBadge order={order} label={state.trace ? "Trace open" : undefined} />
      </td>
      <td className="py-3 pr-4 text-sm text-forest/75">{last}</td>
    </tr>
  );
}

function Resolved() {
  const delivery = useDelivery();
  const here = delivery.resolvedHere.map((order) => {
    const state = delivery.of(order);
    return { id: order.id, slug: order.slug, piece: order.piece, creator: order.creator, buyer: `${order.buyer.short} · ${order.buyer.city}`, outcome: state.lost ? "Sent to disputes as lost in transit" : `Cancelled and refunded by ${state.cancelled?.by}` };
  });
  const rows = [...here, ...RESOLVED_SEED.map((row) => ({ ...row, slug: undefined as string | undefined }))];
  return (
    <>
      <div className={`${opsCard} relative mt-4 overflow-x-auto`}>
        <table className="w-full min-w-[48rem] text-left text-[15px]">
          <thead className="bg-sand/50">
            <tr>
              {["Order", "Piece and buyer", "Creator", "How it ended"].map((head, index) => (
                <th key={head} scope="col" className={`${monoLabel} py-3 pr-4 ${index === 0 ? "pl-4" : ""}`}>
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-forest/10 text-forest-deep">
                <td className="py-3 pl-4 font-mono text-sm font-bold">
                  {row.slug ? (
                    <Link href={`/admin/delivery/${row.slug}`} className="hover:underline">
                      {row.id}
                    </Link>
                  ) : (
                    row.id
                  )}
                </td>
                <td className="py-3 pr-4">
                  <span className="block font-semibold">{row.piece}</span>
                  <span className="block text-sm text-forest/65">{row.buyer}</span>
                </td>
                <td className="py-3 pr-4">{row.creator}</td>
                <td className="py-3 pr-4 text-sm text-forest/75">{row.outcome}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-forest/60">
        Showing the latest {rows.length} of {delivery.counts.resolved}.
      </p>
    </>
  );
}
