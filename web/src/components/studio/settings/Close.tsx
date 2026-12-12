"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { copyText, Switch, Toast } from "@/components/orders/ui";
import { naira } from "@/components/studio/orders/useStudioOrders";
import { useReviews } from "@/components/studio/reviews/useReviews";
import { flash } from "@/components/studio/StudioShell";
import { btn, Card, field, label, Note, Rows, SettingsFrame, Title, useGate } from "@/components/studio/settings/parts";
import { CLOSE_REASONS, DAY, REOPEN_DAYS } from "@/data/studio-settings";

const dayMonth = (at: number) => new Date(at).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
const longDay = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function Tick() {
  return (
    <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-full bg-sage text-2xl text-forest-deep">
      ✓
    </span>
  );
}

/** /studio/settings/close */
export function ClosePage() {
  const data = useGate();
  const params = useSearchParams();
  if (!data.ready) return <SettingsFrame section="close">{null}</SettingsFrame>;
  if (data.closed) return <ClosedPage data={data} />;
  const clear = params.get("demo") === "clear" || (data.openOrders.length === 0 && data.heldTotal === 0);
  return clear ? <ConfirmClose data={data} /> : <CantClose data={data} />;
}

type Data = ReturnType<typeof useGate>;

function CantClose({ data }: { data: Data }) {
  const open = data.openOrders;
  const last = open[open.length - 1];
  return (
    <SettingsFrame section="close">
      <Title title="You can't close your shop yet" line="A few things need to finish first, so nobody is left waiting and your money reaches you." />
      <div className="max-w-3xl">
        <Card className="!py-1">
          <Rows
            rows={[
              {
                name: "Open orders",
                value: open.length ? `${open.length}${last ? ` — the last is due ${last.dueShort}` : ""}` : "None",
                tone: open.length ? "clay" : undefined,
                action: open.length ? (
                  <Link href="/studio/orders" className="text-forest-deep hover:text-clay">
                    See them
                  </Link>
                ) : undefined,
              },
              { name: "Money held", value: data.heldTotal ? `${naira(data.heldTotal)} — released as buyers confirm` : "None", tone: data.heldTotal ? "clay" : undefined },
              { name: "Open problem cases", value: "None" },
            ]}
          />
        </Card>
        <Note className="mt-4">
          Need a break rather than to leave? <strong className="font-semibold text-forest-deep">Holiday mode</strong> stops new orders straight away and keeps your shop, reviews and followers.
        </Note>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/studio/settings/holiday" className={btn.dark}>
            Turn on holiday mode
          </Link>
          <Link href="/studio/settings" className={btn.ghost}>
            Go back
          </Link>
        </div>
      </div>
    </SettingsFrame>
  );
}

function ConfirmClose({ data }: { data: Data }) {
  const router = useRouter();
  const [reason, setReason] = useState<string | undefined>();
  const [typed, setTyped] = useState("");
  const name = data.shop?.name ?? "";
  const matches = typed.trim().toLowerCase() === name.toLowerCase();
  return (
    <SettingsFrame section="close">
      <Title title={`Close ${name}?`} line="No open orders and no money held — you're free to close." />
      <div className="max-w-3xl">
        <Card>
          <ul className="space-y-1.5 text-forest-deep">
            <li>· Your shop and all {data.seed.pieces} pieces leave FITS straight away</li>
            <li>· Your {data.seed.followers.toLocaleString("en-NG")} followers aren&rsquo;t told; your posts are hidden</li>
            <li>· Reviews are kept, so you get them back if you reopen</li>
            <li>· Your payout history and statements stay available to download</li>
            <li>
              · You can reopen within <strong className="font-semibold">{REOPEN_DAYS} days</strong> with everything as it was
            </li>
            <li>· Your FITS buyer account is not affected</li>
          </ul>
        </Card>
        <p className={`${label} mt-5`}>Why are you leaving? Optional</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {CLOSE_REASONS.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={reason === item}
              onClick={() => setReason(reason === item ? undefined : item)}
              className={`rounded-full px-4 py-2 text-sm ${reason === item ? "bg-forest-deep font-semibold text-cream" : "border border-forest/20 bg-white text-forest-deep hover:border-forest/50"}`}
            >
              {item}
            </button>
          ))}
        </div>
        <label htmlFor="close-name" className={`${label} mt-5 block`}>
          Type your shop name to confirm
        </label>
        <input id="close-name" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={name} autoComplete="off" className={`${field} mt-2`} />
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!matches}
            onClick={() => {
              data.setClosed({ at: Date.now(), reason });
              router.push("/studio/settings/close");
            }}
            className={btn.danger}
          >
            Close my shop
          </button>
          <Link href="/studio/settings" className={btn.ghost}>
            Cancel
          </Link>
        </div>
      </div>
    </SettingsFrame>
  );
}

function ClosedPage({ data }: { data: Data }) {
  const first = (data.name || "").split(" ")[0];
  const until = (data.closed?.at ?? Date.now()) + REOPEN_DAYS * DAY;
  return (
    <SettingsFrame>
      <div className="max-w-3xl pt-6">
        <Tick />
        <h1 className="mt-5 font-display text-3xl text-forest-deep sm:text-4xl">Your shop is closed</h1>
        <p className="mt-2 text-lg text-forest/70">
          Thank you for selling on FITS{first ? `, ${first}` : ""}. Everything is kept until <strong className="font-semibold text-forest-deep">{dayMonth(until)}</strong> — reopen before then and it all
          comes back exactly as it was.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/studio/settings/close/reopen" className={btn.primary}>
            Reopen my shop
          </Link>
          <Link href="/studio/earnings" className={btn.ghost}>
            Download my statements
          </Link>
          <Link href="/" className={btn.ghost}>
            Go to FITS as a buyer
          </Link>
        </div>
      </div>
    </SettingsFrame>
  );
}

/** /studio/settings/close/reopen */
export function ReopenPage() {
  const data = useGate();
  const router = useRouter();
  const { summary } = useReviews();
  const [pieces, setPieces] = useState(true);
  const [tell, setTell] = useState(true);
  if (data.ready && !data.closed)
    return (
      <SettingsFrame section="close">
        <Title title="Your shop is open" line="There's nothing to reopen." />
        <Link href="/studio/dashboard" className={btn.dark}>
          Go to dashboard
        </Link>
      </SettingsFrame>
    );
  if (!data.closed) return <SettingsFrame section="close">{null}</SettingsFrame>;
  const until = data.closed.at + REOPEN_DAYS * DAY;
  const followers = data.seed.followers.toLocaleString("en-NG");
  return (
    <SettingsFrame section="close">
      <Title title="Reopen your shop" line={`You closed it on ${longDay(data.closed.at)}. Shops can be reopened with everything intact for ${REOPEN_DAYS} days — until ${longDay(until)}.`} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_16rem]">
        <div className="min-w-0">
          <Card>
            <p className={label}>What comes back</p>
            <ul className="mt-2 space-y-1.5 text-forest-deep">
              <li>
                ✓ <strong className="font-semibold">{data.seed.pieces} pieces</strong> go live again, or choose which
              </li>
              {summary && summary.count > 0 && (
                <li>
                  ✓ <strong className="font-semibold">{summary.count} reviews and your {summary.average.toFixed(1)} ★</strong>
                </li>
              )}
              <li>
                ✓ <strong className="font-semibold">{followers} followers</strong> told you&rsquo;re back, if you like
              </li>
              <li>
                ✓ <strong className="font-semibold">Your shop link</strong> {data.shortLink}
              </li>
            </ul>
          </Card>
          <Card className="mt-3 !py-3">
            <Switch label={`Put all ${data.seed.pieces} pieces back on sale`} checked={pieces} onChange={setPieces} />
          </Card>
          <Card className="mt-3 !py-3">
            <Switch label={`Tell my ${followers} followers I'm back`} checked={tell} onChange={setTell} />
          </Card>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                data.setClosed(undefined);
                flash("Your shop is open again");
                router.push(`/studio/settings/close/back?pieces=${pieces ? 1 : 0}&told=${tell ? 1 : 0}`);
              }}
              className={btn.primary}
            >
              Reopen my shop
            </button>
            <Link href="/studio/settings/close" className={btn.ghost}>
              Not yet
            </Link>
          </div>
        </div>
        <aside className="grid content-start gap-3">
          {data.verified && <Note tone="green">Your ID was checked when you joined and is still valid, so there&rsquo;s nothing to redo.</Note>}
          <Card>
            <p className={label}>Before you reopen</p>
            <p className="mt-2 text-sm text-forest-deep">Check your making times — buyers will see the dates straight away.</p>
          </Card>
        </aside>
      </div>
    </SettingsFrame>
  );
}

/** /studio/settings/close/back */
export function BackOpenPage() {
  const data = useGate();
  const params = useSearchParams();
  const [toast, setToast] = useState<string | null>(null);
  const first = (data.name || "").split(" ")[0];
  const pieces = params.get("pieces") !== "0";
  const told = params.get("told") !== "0";
  const link = data.shortLink ?? "";
  return (
    <SettingsFrame section="close">
      <div className="max-w-3xl">
        <Tick />
        <h1 className="mt-5 font-display text-3xl text-forest-deep sm:text-4xl">Welcome back{first ? `, ${first}` : ""}</h1>
        <p className="mt-2 text-forest/70">
          Your shop is open{pieces ? ` and all ${data.seed.pieces} pieces are on sale` : " — your pieces are paused until you put them back"}.
          {told ? ` We've told your ${data.seed.followers.toLocaleString("en-NG")} followers you're back.` : ""}
        </p>
        <Card className="mt-5 flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-forest/60">Your shop link</p>
            <p className="font-mono font-bold text-forest-deep">{link}</p>
          </div>
          <button type="button" onClick={async () => setToast((await copyText(`https://${link}`)) ? "Link copied" : "Couldn't copy the link")} className={`${btn.ghost} !px-4 !py-2 text-sm`}>
            Copy
          </button>
          <a href={`https://wa.me/?text=${encodeURIComponent(`My shop is open again on FITS: https://${link}`)}`} target="_blank" rel="noreferrer" className={`${btn.dark} !px-4 !py-2 text-sm`}>
            Share to WhatsApp
          </a>
        </Card>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/studio/dashboard" className={btn.primary}>
            Go to dashboard
          </Link>
          <Link href="/studio/products" className={btn.ghost}>
            Check my pieces
          </Link>
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </SettingsFrame>
  );
}
