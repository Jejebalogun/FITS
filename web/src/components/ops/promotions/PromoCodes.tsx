"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import OpsShell, { opsFlash, opsToast } from "@/components/ops/OpsShell";
import { downloadCsv } from "@/components/ops/promotions/PromoPages";
import { promoStore, usePromoMe, usePromos } from "@/components/ops/promotions/usePromos";
import { Badge, btn, Callout, monoLabel, naira, opsCard } from "@/components/ops/ui";
import { ABUSE, addDays, dayMonth, isoDay, today, type PromoCode } from "@/data/promotions";

const codeHref = (code: string) => `/admin/promotions/codes/${code.toLowerCase()}`;

function CodeBadge({ code }: { code: PromoCode }) {
  return code.status === "active" ? <Badge>Active</Badge> : code.status === "limit" ? <Badge tone="clay">Limit hit</Badge> : <Badge tone="plain">Off</Badge>;
}

const usedText = (code: PromoCode, hours?: string) => `${code.used.toLocaleString("en-NG")}${code.limit ? ` of ${code.limit.toLocaleString("en-NG")}` : " · no limit"}${hours ? ` · ${hours}` : ""}`;
const givesText = (code: PromoCode) => `${code.gives}${code.until ? ` · until ${dayMonth(code.until)}` : " · no end date"}`;

/** A batch of one-use codes is kept as its prefix plus the codes. */
type Batch = PromoCode & { codes?: string[] };

export function CodesPage() {
  const promos = usePromos();
  const { ready, lead } = usePromoMe();
  const [making, setMaking] = useState<"one" | "batch" | null>(null);
  const codes = promos.codes as Batch[];
  const active = codes.filter((code) => code.status === "active").length;
  const limited = codes.filter((code) => code.status === "limit").length;
  const uses = codes.reduce((sum, code) => sum + code.used, 0);
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
              <Link href="/admin/promotions" className="hover:text-forest-deep hover:underline">
                Promotions
              </Link>{" "}
              /
            </nav>
            <h1 className="font-display text-3xl text-forest-deep">Promo codes</h1>
            <p className="text-forest/70">{promos.ready ? [`${active} active`, limited ? `${limited} hit ${limited === 1 ? "its" : "their"} limit` : null, `${uses.toLocaleString("en-NG")} uses so far`].filter(Boolean).join(" · ") : "Loading…"}</p>
          </div>
          {ready && lead && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setMaking("one")} className={btn.ghost}>
                Make one code
              </button>
              <button type="button" onClick={() => setMaking("batch")} className={btn.clay}>
                Make 50 one-use codes
              </button>
            </div>
          )}
        </div>
        <section className={`${opsCard} mt-4 overflow-hidden`}>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[54rem] text-left text-[15px]">
              <thead className="bg-sand/50">
                <tr>
                  {["Code", "For", "Used", "Gives", ""].map((head, index) => (
                    <th key={head || "status"} scope="col" className={`${monoLabel} py-3 ${index ? "pr-4" : "pl-4 pr-4"}`}>
                      {head || <span className="sr-only">Status</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {promos.ready &&
                  codes.map((code) => (
                    <tr key={code.code} className="border-t border-forest/10 text-forest-deep hover:bg-forest/[0.02]">
                      <td className="py-3 pl-4 pr-4">
                        <Link href={codeHref(code.code)} className="font-mono font-bold hover:underline">
                          {code.oneUse ? `${code.code}-····` : code.code}
                        </Link>
                      </td>
                      <td className="py-3 pr-4">{code.for}</td>
                      <td className="py-3 pr-4 font-semibold">{code.oneUse ? `${code.used} of ${code.limit} codes used` : usedText(code, code.code === ABUSE.code ? "6 hours" : undefined)}</td>
                      <td className="py-3 pr-4 text-forest/75">{givesText(code)}</td>
                      <td className="py-3 pr-4">
                        <CodeBadge code={code} />
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
        {!lead && ready && <p className="mt-3 text-sm text-forest/65">Only ops leads can make or turn off codes.</p>}
      </div>
      {making && <MakeCodes batch={making === "batch"} onClose={() => setMaking(null)} existing={codes.map((code) => code.code)} />}
    </OpsShell>
  );
}

function MakeCodes({ batch, onClose, existing }: { batch: boolean; onClose: () => void; existing: string[] }) {
  const promos = usePromos();
  const { me } = usePromoMe();
  const box = useRef<HTMLDivElement>(null);
  const [code, setCode] = useState("");
  const [forWho, setForWho] = useState("");
  const [gives, setGives] = useState<"percent" | "amount" | "delivery">("percent");
  const [value, setValue] = useState(10);
  const [limit, setLimit] = useState(batch ? 1 : 200);
  const [until, setUntil] = useState(isoDay(addDays(today(), 30)));
  const [tried, setTried] = useState(false);
  const [made, setMade] = useState<string[] | null>(null);
  useEffect(() => {
    box.current?.querySelector<HTMLInputElement>("input")?.focus();
    const key = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  const pattern = batch ? /^[A-Z]{3,8}$/ : /^[A-Z0-9]{4,15}$/;
  const problem = !pattern.test(code)
    ? batch
      ? "The start of each code: 3–8 capital letters, like GIFT."
      : "4–15 capital letters or numbers, like ADIRE10."
    : existing.includes(code)
      ? `${code} is already used.`
      : forWho.trim().length < 3
        ? "Say who it's for, so the team knows where uses come from."
        : gives !== "delivery" && (value < 1 || (gives === "percent" && value > 70))
          ? gives === "percent"
            ? "Between 1% and 70%."
            : "Take at least ₦1 off."
          : until < isoDay(today())
            ? "The end date is in the past."
            : null;
  const givesLabel = gives === "percent" ? `${value}% off` : gives === "amount" ? `${naira(value)} off` : "Free delivery";
  function make() {
    setTried(true);
    if (problem) return;
    const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const list: string[] = [];
    let seed = Date.now() % 2_147_483_647;
    while (batch && list.length < 50) {
      let tail = "";
      for (let at = 0; at < 4; at += 1) {
        seed = (seed * 48_271) % 2_147_483_647;
        tail += letters[seed % letters.length];
      }
      if (!list.includes(`${code}-${tail}`)) list.push(`${code}-${tail}`);
    }
    const entry: Batch = { code, for: forWho.trim(), used: 0, limit: batch ? 50 : limit || null, gives: givesLabel, until, status: "active", createdBy: me, oneUse: batch, codes: batch ? list : undefined };
    promoStore.update((now) => ({ ...now, codes: [...now.codes, entry] }));
    promos.log(batch ? "Made 50 one-use codes" : "Made a promo code", batch ? `${code}-····` : code, `${givesLabel} · for ${forWho.trim()}${until ? ` · until ${dayMonth(until)}` : ""}`);
    if (batch) setMade(list);
    else {
      opsToast(`${code} is live — ${givesLabel}`);
      onClose();
    }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F2EDE7]/80 px-4" role="dialog" aria-modal="true" aria-labelledby="make-title">
      <div ref={box} className={`${opsCard} max-h-[calc(100vh-2rem)] w-full max-w-[34rem] overflow-y-auto p-6 shadow-xl`}>
        <h2 id="make-title" className="font-display text-2xl text-forest-deep">
          {made ? "50 codes made" : batch ? "Make 50 one-use codes" : "Make a promo code"}
        </h2>
        {made ? (
          <>
            <p className="mt-1 text-forest/70">Each works once. Send them one per person — they can&apos;t be shared.</p>
            <ul className="mt-3 grid grid-cols-2 gap-1.5 font-mono text-sm text-forest-deep">
              {made.slice(0, 6).map((one) => (
                <li key={one} className="rounded-lg bg-[#F6EFE5] px-3 py-1.5">
                  {one}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-forest/60">and 44 more</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  downloadCsv(`${code.toLowerCase()}-codes.csv`, [["Code", "Gives", "Until"], ...made.map((one) => [one, givesLabel, until])]);
                  opsToast("Downloaded 50 codes");
                }}
                className={btn.clay}
              >
                Download all 50 (CSV)
              </button>
              <button type="button" onClick={onClose} className={btn.ghost}>
                Done
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className={monoLabel}>{batch ? "Each code starts with" : "Code"}</span>
                <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase().replace(batch ? /[^A-Z]/g : /[^A-Z0-9]/g, ""))} maxLength={batch ? 8 : 15} placeholder={batch ? "GIFT" : "ADIRE10"} className="mt-1.5 w-full rounded-xl border border-forest/20 px-4 py-3 font-mono font-bold uppercase text-forest-deep" />
              </label>
              <label className="block">
                <span className={monoLabel}>For</span>
                <input value={forWho} onChange={(event) => setForWho(event.target.value)} placeholder={batch ? "e.g. Press gifting, January" : "e.g. @lagosstyleblog · Instagram"} className="mt-1.5 w-full rounded-xl border border-forest/20 px-4 py-3 text-forest-deep" />
              </label>
              <fieldset>
                <legend className={monoLabel}>Gives</legend>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {(
                    [
                      ["percent", "% off"],
                      ["amount", "₦ off"],
                      ["delivery", "Free delivery"],
                    ] as const
                  ).map(([key, label]) => (
                    <button key={key} type="button" aria-pressed={gives === key} onClick={() => (setGives(key), setValue(key === "percent" ? 10 : key === "amount" ? 3000 : 0))} className={`rounded-full border px-4 py-2 text-sm font-semibold ${gives === key ? "border-forest-deep bg-forest-deep text-cream" : "border-forest/15 bg-white text-forest-deep"}`}>
                      {label}
                    </button>
                  ))}
                  {gives !== "delivery" && <input aria-label={gives === "percent" ? "Percent off" : "Naira off"} inputMode="numeric" value={value || ""} onChange={(event) => setValue(Number(event.target.value.replace(/[^0-9]/g, "").slice(0, 7)) || 0)} className="w-28 rounded-xl border border-forest/20 px-3 py-2 font-semibold text-forest-deep" />}
                </div>
              </fieldset>
              <div className="grid gap-3 sm:grid-cols-2">
                {!batch && (
                  <label className="block">
                    <span className={monoLabel}>Uses, at most</span>
                    <input inputMode="numeric" value={limit || ""} placeholder="No limit" onChange={(event) => setLimit(Number(event.target.value.replace(/[^0-9]/g, "").slice(0, 6)) || 0)} className="mt-1.5 w-full rounded-xl border border-forest/20 px-4 py-3 text-forest-deep" />
                  </label>
                )}
                <label className="block">
                  <span className={monoLabel}>Ends</span>
                  <input type="date" value={until} min={isoDay(today())} onChange={(event) => setUntil(event.target.value)} className="mt-1.5 w-full rounded-xl border border-forest/20 px-4 py-3 text-forest-deep" />
                </label>
              </div>
            </div>
            {tried && problem && (
              <p role="alert" className="mt-3 text-sm font-semibold text-clay-deep">
                {problem}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={make} className={btn.clay}>
                {batch ? "Make 50 codes" : "Make the code"}
              </button>
              <button type="button" onClick={onClose} className={btn.ghost}>
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function CodePage({ slug }: { slug: string }) {
  const router = useRouter();
  const promos = usePromos();
  const { ready, me, lead } = usePromoMe();
  const [cancelling, setCancelling] = useState(false);
  const code = (promos.codes as Batch[]).find((one) => one.code.toLowerCase() === slug);
  if (!promos.ready || !ready) return <OpsShell>{null}</OpsShell>;
  if (!code) {
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <section className={`${opsCard} p-8`}>
            <h1 className="font-display text-2xl text-forest-deep">No such code</h1>
            <p className="mt-1 text-forest/70">It may have been typed wrong.</p>
            <Link href="/admin/promotions/codes" className={`${btn.dark} mt-4`}>
              All codes
            </Link>
          </section>
        </div>
      </OpsShell>
    );
  }
  const abused = code.code === ABUSE.code;
  const abuse = promos.abuse;
  const showAbuse = abused && !abuse.left && !(abuse.off && abuse.cancelled);
  const max = Math.max(...ABUSE.hours);
  function turn(off: boolean) {
    promoStore.update((now) => ({ ...now, codeChanges: { ...now.codeChanges, [code!.code]: { ...now.codeChanges[code!.code], status: off ? "off" : code!.limit && code!.used >= code!.limit ? "limit" : "active" } }, abuse: abused && off ? { ...now.abuse, off: { at: Date.now(), by: me } } : now.abuse }));
    promos.log(off ? "Turned a promo code off" : "Turned a promo code back on", code!.code, off ? (abused ? `Posted on ${ABUSE.site}` : "No more uses") : "Buyers can use it again");
    opsToast(off ? `${code!.code} is off — it won't work at checkout` : `${code!.code} is on again`);
  }
  function cancelOrders() {
    promoStore.update((now) => ({ ...now, abuse: { ...now.abuse, cancelled: { at: Date.now(), by: me } } }));
    promos.log("Cancelled same-device orders", code!.code, `${ABUSE.sameDevice} orders from ${ABUSE.devices} devices · buyers refunded`, "order");
    setCancelling(false);
    opsToast(`${ABUSE.sameDevice} orders cancelled and refunded — creators told not to post them`);
  }
  function leave() {
    promoStore.update((now) => ({ ...now, abuse: { ...now.abuse, left: { at: Date.now(), by: me } } }));
    promos.log("Left a promo code running", code!.code, "Reviewed the unusual uses");
    opsFlash(`${code!.code} left as it is`);
    router.push("/admin/promotions/codes");
  }
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        {showAbuse && lead && (
          <section className="mb-5 rounded-2xl border border-clay/40 bg-white p-4 sm:p-5" aria-labelledby="abuse-title">
            <div className="flex gap-4">
              <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-wash font-bold text-clay-deep">
                !
              </span>
              <div className="min-w-0">
                <h2 id="abuse-title" className="font-display text-lg text-forest-deep">
                  {code.code} used {code.used} times in 6 hours — it was for {ABUSE.meantFor} people
                </h2>
                <p className="text-forest/75">
                  It&apos;s been posted on {ABUSE.site}. {ABUSE.newAccounts} uses came from new accounts with no other orders, and {ABUSE.sameDevice} from just {ABUSE.devices} devices.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {code.status !== "off" && (
                    <button type="button" onClick={() => turn(true)} className={btn.danger}>
                      Turn the code off
                    </button>
                  )}
                  {!abuse.cancelled && (
                    <button type="button" onClick={() => setCancelling(true)} className={btn.ghost}>
                      Cancel the {ABUSE.sameDevice} same-device orders
                    </button>
                  )}
                  <button type="button" onClick={leave} className={btn.ghost}>
                    Leave it
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
              <Link href="/admin/promotions" className="hover:text-forest-deep hover:underline">
                Promotions
              </Link>{" "}
              /{" "}
              <Link href="/admin/promotions/codes" className="hover:text-forest-deep hover:underline">
                Promo codes
              </Link>
            </nav>
            <h1 className="flex flex-wrap items-center gap-3 font-mono text-3xl font-bold text-forest-deep">
              {code.oneUse ? `${code.code}-····` : code.code}{" "}
              <span className="font-sans text-base leading-5">
                <CodeBadge code={code} />
              </span>
            </h1>
            <p className="text-forest/70">
              {code.for} · {givesText(code)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!code.oneUse && (
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(code.code).catch(() => undefined);
                  opsToast(`${code.code} copied`);
                }}
                className={btn.ghost}
              >
                Copy code
              </button>
            )}
            {lead && (!showAbuse || code.status === "off") && (
              <button type="button" onClick={() => turn(code.status !== "off")} className={code.status === "off" ? btn.dark : btn.danger}>
                {code.status === "off" ? "Turn it back on" : "Turn it off"}
              </button>
            )}
          </div>
        </div>

        {abuse.cancelled && abused && (
          <div className="mt-4">
            <Callout tone="green">
              {ABUSE.sameDevice} same-device orders cancelled by {abuse.cancelled.by} and refunded. The {ABUSE.meantFor} giveaway winners&apos; orders weren&apos;t touched.
            </Callout>
          </div>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <section className={`${opsCard} p-4`}>
            <h2 className={monoLabel}>Used</h2>
            <p className="mt-1 font-display text-3xl text-forest-deep">{code.used.toLocaleString("en-NG")}</p>
            <p className="text-sm text-forest/65">{code.limit ? `of ${code.limit.toLocaleString("en-NG")}${code.oneUse ? " codes" : ""}` : "no limit"}</p>
          </section>
          <section className={`${opsCard} p-4`}>
            <h2 className={monoLabel}>Gives</h2>
            <p className="mt-1 font-display text-3xl text-forest-deep">{code.gives}</p>
            <p className="text-sm text-forest/65">{code.until ? `until ${dayMonth(code.until)}` : "no end date"}</p>
          </section>
          <section className={`${opsCard} p-4`}>
            <h2 className={monoLabel}>For</h2>
            <p className="mt-1 font-display text-xl text-forest-deep">{code.for}</p>
            {code.createdBy && <p className="text-sm text-forest/65">Made by {code.createdBy}</p>}
          </section>
        </div>

        {abused && (
          <section className={`${opsCard} mt-4 p-4 sm:p-5`}>
            <h2 className={monoLabel}>Uses by hour · yesterday</h2>
            <div className="mt-4 flex h-40 items-end gap-1.5 sm:gap-2" role="img" aria-label={`Uses by hour yesterday: ${ABUSE.hours.map((count, index) => `${ABUSE.from + index}:00 ${count}`).join(", ")}`}>
              {ABUSE.hours.map((count, index) => (
                <span key={index} className={`flex-1 rounded-t ${count >= 20 ? "bg-clay-deep" : "bg-forest-deep"}`} style={{ height: `${Math.max(2, (count / max) * 100)}%` }} />
              ))}
            </div>
            <div className="mt-2 flex gap-1.5 text-center text-xs text-forest/55 sm:gap-2" aria-hidden>
              {ABUSE.hours.map((_, index) => (
                <span key={index} className="flex-1">
                  {ABUSE.from + index}:00
                </span>
              ))}
            </div>
          </section>
        )}

        {code.oneUse && code.codes && (
          <section className={`${opsCard} mt-4 p-4 sm:p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className={monoLabel}>The 50 codes</h2>
              <button type="button" onClick={() => downloadCsv(`${code.code.toLowerCase()}-codes.csv`, [["Code", "Gives", "Until"], ...code.codes!.map((one) => [one, code.gives, code.until ?? ""])])} className={btn.ghost}>
                Download (CSV)
              </button>
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-1.5 font-mono text-sm text-forest-deep sm:grid-cols-4 lg:grid-cols-5">
              {code.codes.map((one) => (
                <li key={one} className="rounded-lg bg-[#F6EFE5] px-3 py-1.5">
                  {one}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      {cancelling && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F2EDE7]/80 px-4" role="dialog" aria-modal="true" aria-labelledby="cancel-title">
          <div className={`${opsCard} w-full max-w-[34rem] p-6 shadow-xl`}>
            <h2 id="cancel-title" className="font-display text-2xl text-forest-deep">
              Cancel {ABUSE.sameDevice} orders?
            </h2>
            <ul className="mt-3 space-y-1.5 text-forest-deep">
              <li>· The buyers are refunded in full and told the code was misused</li>
              <li>· Creators are told not to post them; anything already handed to a courier is recalled</li>
              <li>· The {ABUSE.meantFor} giveaway winners&apos; orders aren&apos;t touched</li>
            </ul>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" autoFocus onClick={cancelOrders} className={btn.danger}>
                Cancel {ABUSE.sameDevice} orders
              </button>
              <button type="button" onClick={() => setCancelling(false)} className={btn.ghost}>
                Keep them
              </button>
            </div>
          </div>
        </div>
      )}
    </OpsShell>
  );
}
