"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useState } from "react";

import { Switch, Toast } from "@/components/orders/ui";
import { flash } from "@/components/studio/StudioShell";
import { btn, Card, label, Note, SettingsFrame, Skeleton, Title, useGate } from "@/components/studio/settings/parts";
import { maskPhone } from "@/data/studio";
import { ALERTS, WEEKDAYS, type AlertChannels, type Quiet } from "@/data/studio-settings";

const CHANNELS = ["sms", "push", "email"] as const;
type ChannelId = (typeof CHANNELS)[number];
const hour = (value: number) => (value === 0 ? "12 am" : value === 12 ? "12 pm" : value > 12 ? `${value - 12} pm` : `${value} am`);
export const quietLine = (quiet: Quiet) =>
  quiet.on ? `${hour(quiet.from)} to ${hour(quiet.until)}${quiet.days.length === 7 ? ", every day" : `, ${quiet.days.map((day) => WEEKDAYS[day]).join(" ")}`}` : "Off";

/** /studio/settings/notifications */
export function AlertsPage() {
  const data = useGate();
  const params = useSearchParams();
  const [asking, setAsking] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const { alerts, quiet, user, phone } = data;

  if (!data.ready || params.get("demo") === "loading")
    return (
      <SettingsFrame section="notifications">
        <Skeleton rows={9} />
      </SettingsFrame>
    );

  function set(id: string, channel: ChannelId, on: boolean) {
    // Turning off the texts that stop missed orders asks first.
    if (!on && channel === "sms" && (id === "new-order" || id === "accept-left") && asking !== id) {
      setAsking(id);
      return;
    }
    data.setAlert(id, { ...alerts[id], [channel]: on } as AlertChannels);
    setAsking(null);
  }
  const asked = ALERTS.find((row) => row.id === asking);

  return (
    <SettingsFrame section="notifications">
      <Title title="Notifications" line="SMS reaches you even without data. Problems reported by a buyer always notify you, because the 48-hour reply clock affects your payout." />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_16rem]">
        <div className="min-w-0 overflow-hidden rounded-2xl border border-forest/10 bg-white">
          <table className="w-full text-left">
            <caption className="sr-only">Where each alert reaches you</caption>
            <thead className="bg-sand/60">
              <tr className={label}>
                <th scope="col" className="px-4 py-3 font-bold sm:px-5">
                  Alert
                </th>
                {CHANNELS.map((channel) => (
                  <th key={channel} scope="col" className="w-14 px-1 py-3 text-center font-bold sm:w-20">
                    {channel === "sms" ? "SMS" : channel === "push" ? "Push" : "Email"}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(["Orders", "Money", "Shop"] as const).map((group) => (
                <Fragment key={group}>
                  <tr>
                    <th colSpan={4} scope="colgroup" className="px-4 pb-1 pt-4 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay sm:px-5">
                      {group}
                    </th>
                  </tr>
                  {ALERTS.filter((row) => row.group === group).map((row) => (
                    <tr key={row.id} className={`border-t border-forest/10 ${asking === row.id ? "bg-clay-wash/50" : ""}`}>
                      <th scope="row" className="px-4 py-3 text-left font-normal sm:px-5">
                        <span className="block font-medium text-forest-deep">
                          {row.title}
                          {row.locked && <span className="ml-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-forest/50">Always on</span>}
                        </span>
                        {row.sub && <span className="block text-xs text-forest/60">{row.sub}</span>}
                      </th>
                      {CHANNELS.map((channel) => {
                        const value = alerts[row.id][channel];
                        return (
                          <td key={channel} className="px-1 py-3 text-center">
                            {value === null ? (
                              <span className="text-forest/40" aria-label="Not offered">
                                —
                              </span>
                            ) : (
                              <Switch
                                hideLabel
                                label={`${row.title} by ${channel === "sms" ? "SMS" : channel}`}
                                checked={asking === row.id && channel === "sms" ? false : value}
                                disabled={row.locked}
                                onChange={(on) => set(row.id, channel, on)}
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <aside className="grid content-start gap-4">
          {asked && (
            <section role="alertdialog" aria-label={`Turn off SMS for ${asked.title.toLowerCase()}?`} className="rounded-2xl border border-clay/50 bg-white p-5">
              <h2 className="font-semibold text-clay-deep">Turn off SMS for {asked.id === "new-order" ? "new orders" : "the 12-hour reminder"}?</h2>
              <p className="mt-1 text-sm text-forest/75">
                Most missed orders happen when a creator has no data. If the 48 hours run out, the order is cancelled and your response rate drops.
              </p>
              <button type="button" onClick={() => setAsking(null)} className={`${btn.dark} mt-3 w-full !py-2.5 text-sm`}>
                Keep SMS on
              </button>
              <button
                type="button"
                onClick={() => {
                  data.setAlert(asked.id, { ...alerts[asked.id], sms: false });
                  setAsking(null);
                  setToast(`SMS off for ${asked.title.toLowerCase()} — push and email still on`);
                }}
                className={`${btn.ghost} mt-2 w-full !py-2.5 text-sm`}
              >
                Turn it off anyway
              </button>
            </section>
          )}
          <Card>
            <p className={label}>Sent to</p>
            <p className="mt-2 text-sm text-forest-deep">SMS · {phone ? maskPhone(phone) : "no phone yet"}</p>
            <p className="truncate text-sm text-forest-deep" title={user?.email}>
              Email · {user?.email}
            </p>
            <Link href="/studio/settings/security" className="mt-2 inline-block text-sm font-semibold text-forest-deep hover:text-clay">
              Change
            </Link>
          </Card>
          <Card>
            <p className={label}>Quiet hours</p>
            <p className="mt-2 font-semibold text-forest-deep">{quietLine(quiet)}</p>
            <p className="text-sm text-forest/65">Hold push and SMS overnight.</p>
            <Link href="/studio/settings/notifications/quiet" className={`${btn.ghost} mt-3 w-full !py-2.5 text-sm`}>
              {quiet.on ? "Change quiet hours" : "Set quiet hours"}
            </Link>
          </Card>
        </aside>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </SettingsFrame>
  );
}

function Pills<T extends number>({ name, options, value, onChange, text }: { name: string; options: T[]; value: T; onChange: (value: T) => void; text: (value: T) => string }) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={value === option}
          onClick={() => onChange(option)}
          className={`rounded-xl px-4 py-2.5 font-semibold ${value === option ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest-deep hover:border-forest/50"}`}
        >
          {text(option)}
        </button>
      ))}
    </div>
  );
}

/** /studio/settings/notifications/quiet */
export function QuietPage() {
  const data = useGate();
  if (!data.ready) return <SettingsFrame section="notifications">{null}</SettingsFrame>;
  return <QuietForm data={data} />;
}

function QuietForm({ data }: { data: ReturnType<typeof useGate> }) {
  const router = useRouter();
  const [value, setValue] = useState<Quiet>({ ...data.quiet, on: true });
  const patch = (change: Partial<Quiet>) => setValue((current) => ({ ...current, ...change }));
  return (
    <SettingsFrame section="notifications">
      <Title title="Quiet hours" line="We'll hold push and SMS alerts while you sleep and send them together when quiet hours end. Email isn't affected." />
      <div className="max-w-3xl">
        <Card>
          <Switch label="Quiet hours on" checked={value.on} onChange={(on) => patch({ on })} />
          <div className={`mt-4 grid gap-5 ${value.on ? "" : "pointer-events-none opacity-45"}`} aria-disabled={!value.on}>
            <div className="flex flex-wrap gap-x-10 gap-y-4">
              <div>
                <p className={label}>From</p>
                <div className="mt-2">
                  <Pills name="From" options={[21, 22, 23]} value={value.from} onChange={(from) => patch({ from })} text={hour} />
                </div>
              </div>
              <div>
                <p className={label}>Until</p>
                <div className="mt-2">
                  <Pills name="Until" options={[6, 7, 8]} value={value.until} onChange={(until) => patch({ until })} text={hour} />
                </div>
              </div>
            </div>
            <div>
              <p className={label}>Days</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {WEEKDAYS.map((day, index) => {
                  const on = value.days.includes(index);
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={on}
                      onClick={() => patch({ days: on ? value.days.filter((item) => item !== index) : [...value.days, index].sort() })}
                      className={`min-w-[3.5rem] rounded-xl px-3 py-2.5 font-semibold ${on ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest-deep"}`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
        <Card className="mt-3 !py-4">
          <Switch label={'Still send "12 hours left to accept"'} checked={value.keepAccept} onChange={(keepAccept) => patch({ keepAccept })} />
          <p className="ml-[3.75rem] text-sm text-forest/60">So an order doesn&rsquo;t run out of time while you sleep</p>
        </Card>
        <Note className="mt-3">Times are Nigeria time (WAT). Buyers abroad can still order overnight — the 48-hour clock doesn&rsquo;t stop.</Note>
        {value.on && value.days.length === 0 && <p className="mt-3 text-sm text-clay-deep">Pick at least one day, or turn quiet hours off.</p>}
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            disabled={value.on && value.days.length === 0}
            onClick={() => {
              data.setQuiet(value);
              flash(value.on ? `Quiet hours saved — ${hour(value.from)} to ${hour(value.until)}` : "Quiet hours off — alerts come straight away");
              router.push("/studio/settings/notifications");
            }}
            className={btn.primary}
          >
            Save quiet hours
          </button>
          <Link href="/studio/settings/notifications" className={btn.ghost}>
            Cancel
          </Link>
        </div>
      </div>
    </SettingsFrame>
  );
}
