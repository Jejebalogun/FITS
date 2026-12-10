"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { Switch } from "@/components/orders/ui";
import { naira } from "@/components/studio/orders/useStudioOrders";
import { useInbox } from "@/components/studio/messages/useInbox";
import { flash } from "@/components/studio/StudioShell";
import { btn, Card, field, label, Note, SettingsFrame, Title, useGate } from "@/components/studio/settings/parts";
import type { Holiday } from "@/components/studio/useStudio";
import { productsFor } from "@/data/studio-products";
import { DAY } from "@/data/studio-settings";

const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const fromIso = (value: string) => new Date(`${value}T12:00`);
const nice = (value: string) => fromIso(value).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
const dayMonth = (value: string) => fromIso(value).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const addDays = (value: string, days: number) => iso(new Date(fromIso(value).getTime() + days * DAY));
const todayIso = () => iso(new Date());

function Month({ year, month, from, until, onPick }: { year: number; month: number; from?: string; until?: string; onPick: (value: string) => void }) {
  const first = new Date(year, month, 1, 12);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const today = todayIso();
  return (
    <div className="min-w-0">
      <p className="text-center font-semibold text-forest-deep">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p>
      <div className="mt-2 grid grid-cols-7 text-center font-mono text-[10px] font-bold text-forest/45" aria-hidden>
        {["M", "T", "W", "T", "F", "S", "S"].map((letter, index) => (
          <span key={index}>{letter}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-y-1 text-center">
        {Array.from({ length: lead }, (_, index) => (
          <span key={`lead-${index}`} />
        ))}
        {Array.from({ length: days }, (_, index) => {
          const value = iso(new Date(year, month, index + 1, 12));
          const past = value < today;
          const edge = value === from || value === until;
          const inside = from && until && value > from && value < until;
          return (
            <button
              key={value}
              type="button"
              disabled={past}
              aria-pressed={edge}
              aria-label={nice(value)}
              onClick={() => onPick(value)}
              className={`mx-auto flex h-9 w-full items-center justify-center text-sm disabled:text-forest/25 ${
                edge ? "rounded-full bg-forest-deep font-semibold text-cream" : inside ? "bg-sage text-forest-deep" : "rounded-full text-forest-deep hover:bg-forest/[0.06]"
              }`}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** /studio/settings/holiday */
export function HolidayPage() {
  const data = useGate();
  const params = useSearchParams();
  if (!data.ready) return <SettingsFrame section="holiday">{null}</SettingsFrame>;
  const { holiday } = data;
  const today = todayIso();
  if (holiday && !params.get("edit")) {
    if (today >= holiday.from && today < holiday.until) return <HolidayOn data={data} holiday={holiday} />;
    if (today < holiday.from) return <HolidayScheduled data={data} holiday={holiday} />;
  }
  return <HolidayForm data={data} />;
}

type Data = ReturnType<typeof useGate>;

function HolidayForm({ data }: { data: Data }) {
  const router = useRouter();
  const start = data.holiday;
  const now = new Date();
  const [from, setFrom] = useState<string | undefined>(start?.from ?? addDays(todayIso(), 2));
  const [until, setUntil] = useState<string | undefined>(start?.until ?? addDays(todayIso(), 9));
  const [picking, setPicking] = useState<"from" | "until">("from");
  const [preorder, setPreorder] = useState(data.preorder);
  const [pausePayouts, setPausePayouts] = useState(start?.pausePayouts ?? false);
  const [autoReply, setAutoReply] = useState(start?.autoReply ?? true);
  const [message, setMessage] = useState(start?.message ?? "");
  const [step, setStep] = useState<"dates" | "orders">("dates");
  const [plan, setPlan] = useState<NonNullable<Holiday["plan"]>>(start?.plan ?? "finish");
  const making = data.orders.filter((order) => order.now === "making");
  const ok = Boolean(from && until && until > from);

  function pick(value: string) {
    if (picking === "from" || !from || value <= from) {
      setFrom(value);
      setUntil(undefined);
      setPicking("until");
    } else {
      setUntil(value);
      setPicking("from");
    }
  }

  function save(now: boolean) {
    if (!from || !until) return;
    const begins = now ? todayIso() : from;
    data.setHoliday({ from: begins, until, message: message.trim(), pausePayouts, autoReply, plan: making.length ? plan : undefined });
    data.setPreorder(preorder);
    if (now) {
      data.setStage("paused");
      flash(`Holiday mode is on — back on ${dayMonth(until)}`);
    } else flash(`Holiday mode scheduled for ${fromIso(begins).getDate()}–${dayMonth(until)}`);
    router.push("/studio/settings/holiday");
  }

  if (step === "orders" && from && until)
    return (
      <SettingsFrame section="holiday">
        <Title title="Holiday mode" line={`${dayMonth(from)} – ${dayMonth(until)} · orders open again on ${nice(until)}`} />
        <div className="max-w-3xl">
          <Note tone="red">
            <strong className="font-semibold text-clay-deep">
              {making.length} accepted {making.length === 1 ? "order is" : "orders are"} still being made.
            </strong>{" "}
            Holiday mode stops new orders — it doesn&rsquo;t pause ones you&rsquo;ve already accepted.
          </Note>
          <ul className="mt-3 grid gap-2">
            {making.map((order) => (
              <li key={order.id}>
                <Card className="flex items-center gap-4 !py-3">
                  <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-sand">
                    <Image src={order.pieces[0].image} alt="" fill sizes="48px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-forest-deep">
                      {order.pieces[0].name} · {order.id}
                    </span>
                    <span className="block text-sm text-forest/60">
                      {order.buyer.name} · {order.buyer.city} · ready by {order.dueShort}
                    </span>
                  </span>
                  <Link href={`/studio/orders/${order.id}`} className="text-sm font-semibold text-forest-deep hover:text-clay">
                    Open order
                  </Link>
                </Card>
              </li>
            ))}
          </ul>
          <div role="radiogroup" aria-label="What happens to these orders" className="mt-4 grid gap-2">
            {(
              [
                ["finish", "Finish before I go", `Mark ${making.length === 1 ? "it" : "them"} ready by ${nice(addDays(from, -1))} — we'll remind you the day before`],
                ["ask", `Ask ${making.length === 1 ? making[0].buyer.first : "each buyer"} for a new date`, `Proposes ${nice(addDays(until, 2))} — ${making.length === 1 ? making[0].buyer.first : "they"} can wait or cancel for free`],
                ["after", `Start holiday mode after ${making.length === 1 ? "it's" : "they're"} shipped`, "Holiday mode starts the day the last one is handed to the courier"],
              ] as const
            ).map(([id, title, sub]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={plan === id}
                onClick={() => setPlan(id)}
                className={`flex items-center gap-4 rounded-2xl border-2 bg-white px-5 py-3 text-left ${plan === id ? "border-clay" : "border-forest/10 hover:border-forest/30"}`}
              >
                <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${plan === id ? "border-clay" : "border-forest/30"}`}>
                  {plan === id && <span className="h-2.5 w-2.5 rounded-full bg-clay" />}
                </span>
                <span>
                  <span className="block font-semibold text-forest-deep">{title}</span>
                  <span className="block text-sm text-forest/60">{sub}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => save(false)} className={btn.primary}>
              Schedule holiday mode
            </button>
            <button type="button" onClick={() => setStep("dates")} className={btn.ghost}>
              Change dates
            </button>
          </div>
        </div>
      </SettingsFrame>
    );

  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return (
    <SettingsFrame section="holiday">
      <Title title="Holiday mode" line={'Going away, or too busy for new orders? Your shop stays up, pieces show "Back on" a date, and nobody can order until then.'} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_16rem]">
        <div className="min-w-0">
          <Card>
            <div className="grid grid-cols-2 gap-3">
              {(["from", "until"] as const).map((which) => (
                <button
                  key={which}
                  type="button"
                  aria-pressed={picking === which}
                  onClick={() => setPicking(which)}
                  className={`rounded-xl border-2 px-4 py-2.5 text-left text-sm text-forest-deep ${picking === which ? "border-forest-deep" : "border-forest/10"}`}
                >
                  {which === "from" ? "Starts" : "Back on"} · {which === "from" ? (from ? nice(from) : "pick a day") : until ? nice(until) : "pick a day"}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <Month year={now.getFullYear()} month={now.getMonth()} from={from} until={until} onPick={pick} />
              <Month year={next.getFullYear()} month={next.getMonth()} from={from} until={until} onPick={pick} />
            </div>
          </Card>
          <label htmlFor="holiday-line" className={`${label} mt-5 block`}>
            A line for buyers — optional
          </label>
          <input
            id="holiday-line"
            value={message}
            maxLength={140}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={until ? `At a wedding — orders open again on the ${fromIso(until).getDate()}th!` : "Where you are, and when you're back"}
            className={`${field} mt-2`}
          />
        </div>
        <aside className="grid content-start gap-3">
          {(
            [
              ["Let buyers pre-order", "They pay now; your 48 hours start the day you're back", preorder, setPreorder],
              ["Pause payouts while I'm away", pausePayouts ? "On — payouts wait until you're back" : "Off — payouts keep arriving as normal", pausePayouts, setPausePayouts],
              ["Auto-reply to new messages", "Tells buyers when you're back", autoReply, setAutoReply],
            ] as const
          ).map(([title, sub, on, set]) => (
            <Card key={title} className="flex items-start gap-3 !p-4">
              <Switch hideLabel label={title} checked={on} onChange={set} />
              <span>
                <span className="block text-sm font-semibold text-forest-deep">{title}</span>
                <span className="block text-xs text-forest/60">{sub}</span>
              </span>
            </Card>
          ))}
          <button type="button" disabled={!ok} onClick={() => (making.length ? setStep("orders") : save(false))} className={btn.primary}>
            Schedule holiday mode
          </button>
          <button type="button" disabled={!until || until <= todayIso()} onClick={() => save(true)} className={btn.ghost}>
            Start it now instead
          </button>
          {data.holiday && (
            <Link href="/studio/settings/holiday" className="text-center text-sm font-semibold text-forest/70 hover:text-forest-deep">
              Cancel
            </Link>
          )}
        </aside>
      </div>
    </SettingsFrame>
  );
}

function HolidayScheduled({ data, holiday }: { data: Data; holiday: Holiday }) {
  const router = useRouter();
  const togo = Math.max(1, Math.round((fromIso(holiday.from).getTime() - fromIso(todayIso()).getTime()) / DAY));
  const piece = productsFor(data.user?.email ?? "").find((item) => item.status === "live");
  const making = data.orders.filter((order) => order.now === "making");
  const planLine =
    making.length && holiday.plan
      ? holiday.plan === "finish"
        ? ` ${making.length === 1 ? `${making[0].buyer.first}'s ${making[0].pieces[0].name.split(",")[0].toLowerCase()} is` : `${making.length} orders are`} due ${nice(addDays(holiday.from, -1))} — before you go.`
        : holiday.plan === "ask"
          ? ` ${making.length === 1 ? making[0].buyer.first : "Buyers"} will be asked for a new date.`
          : " Starts once your open orders are shipped."
      : "";
  return (
    <SettingsFrame section="holiday">
      <Title title="Holiday mode" line="Scheduled — nothing changes for buyers until it starts." />
      <div className="max-w-4xl">
        <Card className="flex flex-wrap items-center gap-5">
          <span className="rounded-xl bg-sand/70 px-5 py-3 text-center">
            <span className="block font-display text-3xl text-forest-deep">{togo}</span>
            <span className="block text-xs text-forest/60">{togo === 1 ? "day" : "days"} to go</span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold text-forest-deep">
              {nice(holiday.from)} → back {nice(holiday.until)}
            </p>
            <p className="text-sm text-forest/70">
              Pre-orders {data.preorder ? "on" : "off"} · auto-reply {holiday.autoReply === false ? "off" : "on"} · payouts {holiday.pausePayouts ? "paused" : "as normal"}.{planLine}
            </p>
          </div>
        </Card>
        <Card className="mt-3">
          <p className={label}>Buyers will see</p>
          <div className="mt-2 flex items-center gap-4">
            <span className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-sand">
              <Image src={piece?.photos[0] ?? "/studio/beads.jpg"} alt="" fill sizes="64px" className="object-cover" />
            </span>
            <span>
              <span className="block font-semibold text-forest-deep">
                {piece?.name ?? "Coral and brass collar"}
                {piece ? ` · ${naira(piece.price)}` : ""}
              </span>
              <span className="mt-1 inline-block rounded-full bg-clay-wash px-3 py-1 text-xs font-semibold text-clay-deep">
                Back on {dayMonth(holiday.until)}
                {data.preorder ? " · pre-order now" : ""}
              </span>
              {holiday.message && <span className="mt-1 block text-sm text-forest/70">&ldquo;{holiday.message}&rdquo;</span>}
            </span>
          </div>
        </Card>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/studio/settings/holiday?edit=1" className={btn.ghost}>
            Change dates
          </Link>
          <button
            type="button"
            onClick={() => {
              data.setHoliday(undefined);
              flash("Holiday mode cancelled");
              router.refresh();
            }}
            className={btn.ghost}
          >
            Cancel holiday mode
          </button>
        </div>
      </div>
    </SettingsFrame>
  );
}

function HolidayOn({ data, holiday }: { data: Data; holiday: Holiday }) {
  const router = useRouter();
  const { threads } = useInbox();
  const preorders = data.orders.filter((order) => order.tab === "accept");
  const paid = data.orders.filter((order) => order.now === "delivered" || order.now === "paid").slice(0, 1);
  const replied = threads.filter((thread) => thread.unreadCount > 0 || thread.needsReply).length;
  const auto = `Thanks for your message! I'm away until ${nice(holiday.until)} and will reply then.`;
  return (
    <SettingsFrame section="holiday">
      <Title title="Holiday mode" line={`On since ${nice(holiday.from)} · back on ${nice(holiday.until)}`} />
      <div className="max-w-4xl">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            ["Pre-orders", String(data.preorder ? preorders.length : 0), data.preorder ? `start on ${dayMonth(holiday.until)}` : "pre-orders are off"],
            ["Messages", String(holiday.autoReply === false ? 0 : replied), holiday.autoReply === false ? "auto-reply is off" : "auto-replied"],
            ["Paid out", naira(holiday.pausePayouts ? 0 : paid.reduce((sum, order) => sum + order.toYou, 0)), holiday.pausePayouts ? "paused until you're back" : "while away"],
          ].map(([name, value, sub]) => (
            <Card key={name} className="!p-4">
              <p className={label}>{name}</p>
              <p className="mt-1 font-display text-3xl text-forest-deep">{value}</p>
              <p className="text-xs text-forest/60">{sub}</p>
            </Card>
          ))}
        </div>
        {holiday.autoReply !== false && <Note className="mt-3">Your auto-reply: &ldquo;{auto}&rdquo;</Note>}
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              data.setHoliday(undefined);
              data.setStage("open");
              flash("Holiday mode ended — your shop is open");
              router.push("/studio/settings/holiday/back");
            }}
            className={btn.dark}
          >
            End holiday mode now
          </button>
          <Link href="/studio/settings/holiday?edit=1" className={btn.ghost}>
            Extend to a later date
          </Link>
          <Link href="/studio/messages/away" className={btn.ghost}>
            Edit auto-reply
          </Link>
        </div>
      </div>
    </SettingsFrame>
  );
}

/** /studio/settings/holiday/back */
export function HolidayBackPage() {
  const data = useGate();
  const waiting = data.orders.filter((order) => order.tab === "accept");
  const first = (data.name || "").split(" ")[0];
  return (
    <SettingsFrame section="holiday">
      <Title title={`Welcome back${first ? `, ${first}` : ""}`} line={waiting.length ? "Holiday mode has ended. Your shop is open and the pre-orders below need you within 48 hours." : "Holiday mode has ended. Your shop is open and buyers can order again."} />
      {data.ready && (
        <div className="max-w-4xl">
          <ul className="grid gap-3">
            {waiting.map((order) => (
              <li key={order.id}>
                <Card className="flex flex-wrap items-center gap-4 !py-3">
                  <span className="relative block h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-sand">
                    <Image src={order.pieces[0].image} alt="" fill sizes="56px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay">Pre-order · 48 hours from today</span>
                    <span className="block font-semibold text-forest-deep">{order.pieces.map((piece) => piece.name).join(" + ")}</span>
                    <span className="block text-sm text-forest/60">
                      {order.buyer.name} · {order.buyer.city}
                    </span>
                  </span>
                  <span className="font-display text-xl text-forest-deep">{naira(order.toYou)}</span>
                  <Link href={`/studio/orders/${order.id}`} className={`${btn.primary} !px-4 !py-2 text-sm`}>
                    Review and accept
                  </Link>
                </Card>
              </li>
            ))}
          </ul>
          <Note tone="green" className="mt-3">
            Making times are counted from when you accept, so a busy first week is normal. You can ask any buyer for a later date.
          </Note>
          {!waiting.length && (
            <Link href="/studio/dashboard" className={`${btn.dark} mt-4`}>
              Go to dashboard
            </Link>
          )}
        </div>
      )}
    </SettingsFrame>
  );
}
