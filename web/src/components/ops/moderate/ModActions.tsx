"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import OpsShell, { opsFlash } from "@/components/ops/OpsShell";
import { useOps } from "@/components/ops/useOps";
import { ItemHeader } from "@/components/ops/moderate/ModItemPage";
import { useModerate } from "@/components/ops/moderate/useModerate";
import { Avatar, Badge, btn, Callout, Happens, monoLabel, naira, opsCard, PickCards, RadioCards } from "@/components/ops/ui";
import { ACCRA_ORDERS, creatorFor, findItem, LEAD_CASE, RECORDS, REMOVE_OPTIONS, SEND_BACK_POST, SEND_BACK_PRODUCT, sendBackNote, type ModItem } from "@/data/moderation";

const SHORT: Record<string, string> = { price: "price", making: "making time", cover: "photos", description: "description", category: "category", contact: "contact details", caption: "caption", tagged: "tagged pieces", consent: "consent", private: "private details" };
const and = (list: string[]) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`);
const time = (at: number) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function Locked({ item }: { item: ModItem }) {
  return (
    <section className={`${opsCard} p-6`}>
      <p className="font-semibold text-forest-deep">This has already been decided.</p>
      <Link href={`/admin/moderation/${item.id}`} className="mt-3 inline-block font-semibold text-clay hover:text-clay-deep">
        Back to the item
      </Link>
    </section>
  );
}

/** /admin/moderation/[id]/send-back */
export function SendBackPage({ id }: { id: string }) {
  const item = findItem(id)!;
  const router = useRouter();
  const ops = useOps();
  const mod = useModerate();
  const creator = creatorFor(item.creator);
  const options = item.kind === "product" || item.kind === "change" ? SEND_BACK_PRODUCT : SEND_BACK_POST;
  const [picked, setPicked] = useState<string[]>(item.sendBack ?? []);
  const [note, setNote] = useState(item.sendNote ?? sendBackNote(item, item.sendBack ?? []));
  const [edited, setEdited] = useState(false);
  const [error, setError] = useState(false);
  const decided = mod.decided(item.id);

  function toggle(key: string) {
    const next = picked.includes(key) ? picked.filter((value) => value !== key) : [...picked, key];
    setPicked(next);
    setError(false);
    if (!edited) setNote(sendBackNote(item, next));
  }

  function send() {
    if (!picked.length || !note.trim()) return setError(true);
    mod.decide(item.id, { kind: "sentback", at: Date.now(), by: ops.account?.email ?? "", reasons: picked, note: note.trim() });
    opsFlash(`Sent back to ${creator.shop} — ${and(picked.map((key) => SHORT[key]))}`);
    const next = mod.next(item.id);
    router.push(next ? `/admin/moderation/${next.id}` : "/admin/moderation");
  }

  const stays = item.kind === "change" ? "The live version stays on sale, unchanged" : item.kind === "product" ? "The piece stays a draft, nothing goes live" : "The post stays hidden from the feed";
  return (
    <OpsShell>
      <ItemHeader item={item} />
      <div className="mx-auto mt-6 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22.5rem]">
        {decided ? (
          <Locked item={item} />
        ) : (
          <form
            id="send-back"
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
          >
            <h2 className="font-display text-2xl text-forest-deep">What should {creator.shop} fix?</h2>
            <p className="mt-1 text-forest/70">{creator.first} gets a notification that opens the piece at the field that needs fixing. Fixed pieces go to the front of the queue.</p>
            <fieldset className="mt-4">
              <legend className="sr-only">What to fix</legend>
              <PickCards options={options} picked={picked} onToggle={toggle} />
            </fieldset>
            <label className="mt-5 block">
              <span className={monoLabel}>Note to the creator · you can edit it</span>
              <textarea
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  setEdited(true);
                  setError(false);
                }}
                rows={4}
                className="mt-2 w-full rounded-xl border-2 border-forest/15 bg-white px-4 py-3 text-forest-deep outline-none focus:border-forest-deep"
              />
            </label>
            {error && (
              <p role="alert" className="mt-2 text-sm text-clay-deep">
                {picked.length ? "Write a note before sending." : `Tick what ${creator.first} needs to fix.`}
              </p>
            )}
          </form>
        )}
        <aside className="space-y-4">
          <Happens items={[stays, picked.includes("contact") ? "Counts as a contact-details reminder · 1 of 3" : `Doesn't count against ${creator.first}'s record`, `${creator.first}'s fix comes back to the top of the queue`]} />
          <button type="submit" form="send-back" disabled={Boolean(decided)} className={`${btn.clay} w-full py-3`}>
            Send back
          </button>
          <button type="button" onClick={() => router.push(`/admin/moderation/${item.id}`)} className={`${btn.ghost} w-full py-3`}>
            Cancel
          </button>
        </aside>
      </div>
    </OpsShell>
  );
}

/** /admin/moderation/[id]/remove */
export function RemovePage({ id }: { id: string }) {
  const item = findItem(id)!;
  const router = useRouter();
  const ops = useOps();
  const mod = useModerate();
  const creator = creatorFor(item.creator);
  const [option, setOption] = useState<string>(item.kind === "report" ? "pause" : "warn");
  const decided = mod.decided(item.id);
  const orders = item.kind === "report" ? ACCRA_ORDERS : [];
  const reason = item.kind === "report" ? { title: "Not handmade", line: "Listed as hand-woven kente; photos match a factory supplier." } : { title: "Doesn't meet the standards", line: `“${item.name}” breaks the listing rules.` };
  const label = option === "warn" ? "Remove and warn" : option === "pause" ? "Remove, pause and escalate" : "Remove and ask a lead to suspend";

  function remove() {
    mod.decide(item.id, { kind: "removed", at: Date.now(), by: ops.account?.email ?? "", option });
    if (option === "warn") {
      opsFlash(`Removed “${item.name}” — ${creator.first} has been warned`);
      const next = mod.next(item.id);
      router.push(next ? `/admin/moderation/${next.id}` : "/admin/moderation");
    } else {
      opsFlash(`Removed and escalated — ${creator.shop} paused`);
      router.push(`/admin/moderation/${item.id}/escalated`);
    }
  }

  return (
    <OpsShell>
      <ItemHeader item={item} />
      <div className="mx-auto mt-6 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22.5rem]">
        {decided ? (
          <Locked item={item} />
        ) : (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-2xl text-forest-deep">
                Remove &ldquo;{item.name}&rdquo; and flag {creator.shop}?
              </h2>
              <p className="mt-1 text-forest/70">The piece comes down now. Choose what happens to the shop while a lead looks at it.</p>
            </div>
            <RadioCards name="shop" options={REMOVE_OPTIONS} value={option} onChange={setOption} />
            {orders.length > 0 && (
              <section className={`${opsCard} p-4`}>
                <h3 className={monoLabel}>Open orders · {orders.length}</h3>
                <dl className="mt-2 space-y-2">
                  {orders.map((order) => (
                    <div key={order.id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-sage/40 px-3.5 py-2.5">
                      <dt className="text-forest-deep">
                        {order.id} · {order.who}
                      </dt>
                      <dd className="font-semibold text-forest-deep">{order.action}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        )}
        <aside className="space-y-4">
          <section className={`${opsCard} p-5`}>
            <h2 className={monoLabel}>Reason · {creator.first} sees this</h2>
            <p className="mt-2 font-semibold text-clay-deep">{reason.title}</p>
            <p className="mt-1 text-forest/80">{reason.line}</p>
          </section>
          <Happens title="Also" items={[option === "warn" ? "Payouts carry on as normal" : "Payouts held until the lead decides", ...(item.kind === "report" ? ["Ama is told and refunded"] : []), option === "warn" ? "The warning stays on the shop's record" : "Linked accounts checked"]} />
          <button type="button" onClick={remove} disabled={Boolean(decided)} className={`${btn.danger} w-full py-3`}>
            {label}
          </button>
          <button type="button" onClick={() => router.push(`/admin/moderation/${item.id}`)} className={`${btn.ghost} w-full py-3`}>
            Cancel
          </button>
        </aside>
      </div>
    </OpsShell>
  );
}

/** /admin/moderation/[id]/escalated */
export function EscalatedPage({ id }: { id: string }) {
  const item = findItem(id)!;
  const router = useRouter();
  const mod = useModerate();
  const creator = creatorFor(item.creator);
  const decision = mod.decided(item.id);
  if (!mod.ready) return <OpsShell>{null}</OpsShell>;
  if (!decision || decision.kind !== "removed" || decision.option === "warn")
    return (
      <OpsShell>
        <ItemHeader item={item} />
        <div className="mx-auto mt-6 max-w-[73rem]">
          <Callout>Nothing has been escalated for this item.</Callout>
        </div>
      </OpsShell>
    );
  const at = decision.at;
  const due = new Date(at + 24 * 3_600_000);
  const refunded = ACCRA_ORDERS.reduce((sum, order) => sum + order.amount, 0);
  const steps = [
    { text: `“${item.name}” removed`, when: time(at), done: true },
    { text: `Selling paused · ${LEAD_CASE.pieces - 1} other pieces hidden`, when: time(at), done: true },
    { text: `${ACCRA_ORDERS.length} orders refunded · ${naira(refunded)} back to buyers`, when: time(at + 60_000), done: true },
    { text: "Payouts held · ₦31,200 pending", when: time(at + 60_000), done: true },
    { text: "Lead reviews the whole shop", when: `by tomorrow ${time(due.getTime())}`, now: true },
    { text: decision.option === "suspend" ? "Suspend and block NIN, or reinstate" : "Reinstate, or suspend and block NIN" },
  ];
  return (
    <OpsShell>
      <ItemHeader item={item} badge={<Badge tone="clay">Escalated</Badge>} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22.5rem]">
        <section className={`${opsCard} p-6`}>
          <div className="flex items-start gap-4">
            <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-clay-wash text-lg font-bold text-clay-deep">
              !
            </span>
            <div>
              <h2 className="font-display text-xl text-forest-deep">Escalated to Tunde Bakare, ops lead</h2>
              <p className="text-sm text-forest/65">
                Decision due by {due.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "")}, {time(due.getTime())} · case T-0418
              </p>
            </div>
          </div>
          <ol className="mt-5 space-y-3.5">
            {steps.map((step) => (
              <li key={step.text} className="flex items-center gap-3">
                <span aria-hidden className={`h-3 w-3 shrink-0 rounded-full ${step.done ? "bg-forest-deep" : step.now ? "bg-clay-soft" : "border border-forest/30"}`} />
                <span className={`flex-1 ${step.done || step.now ? "text-forest-deep" : "text-forest/60"}`}>{step.text}</span>
                {step.when && <span className="text-sm text-forest/55">{step.when}</span>}
              </li>
            ))}
          </ol>
        </section>
        <aside className="space-y-4">
          <Callout tone="green">You&rsquo;re done with this one. You&rsquo;ll see Tunde&rsquo;s decision in your notifications.</Callout>
          <button
            type="button"
            onClick={() => {
              const next = mod.next(item.id);
              router.push(next ? `/admin/moderation/${next.id}` : "/admin/moderation");
            }}
            className={`${btn.clay} w-full py-3`}
          >
            Next item
          </button>
          <Link href={`/admin/moderation/lead/${creator.id}`} className={`${btn.ghost} w-full py-3`}>
            Open the lead review
          </Link>
        </aside>
      </div>
    </OpsShell>
  );
}

/** /admin/moderation/lead/[creator] — the ops lead decides what happens to the shop. */
export function LeadPage({ creatorId }: { creatorId: string }) {
  const ops = useOps();
  const mod = useModerate();
  const creator = creatorFor(creatorId);
  const lead = ops.account?.roles.some((role) => role === "Ops lead" || role === "Admin");
  const removal = mod.decided("kente-scarf");
  const escalated = removal?.kind === "removed" && removal.option !== "warn";
  const decision = mod.lead;
  const words = { reinstate: "Reinstated with a warning", "keep-own": `Kept ${creator.first}'s own ${LEAD_CASE.own} pieces, removed the rest`, suspend: "Suspended, NIN blocked" } as const;

  function decide(kind: "reinstate" | "keep-own" | "suspend") {
    mod.decideLead({ kind, at: Date.now(), by: ops.account?.email ?? "" });
  }

  return (
    <OpsShell>
      <div className="-mx-5 -mt-7 flex flex-wrap items-center gap-3 border-b border-forest/10 bg-white px-5 py-4 sm:-mx-7 sm:px-7">
        <Link href="/admin/moderation" className="text-forest/70 hover:text-forest-deep">
          Moderation /
        </Link>
        <Badge tone="clay">Report</Badge>
        <h1 className="font-display text-2xl text-forest-deep">{creator.shop} — escalated</h1>
        <Badge tone="clay">Lead review</Badge>
      </div>
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22.5rem]">
        <div className="space-y-4">
          {decision && <Callout tone="green">{`${words[decision.kind]} at ${time(decision.at)}.`}</Callout>}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Pieces", LEAD_CASE.pieces, false],
              ["Match suppliers", LEAD_CASE.matches, true],
              ["Orders ever", LEAD_CASE.orders, false],
              ["Reports", LEAD_CASE.reports, true],
            ].map(([name, value, hot]) => (
              <div key={String(name)} className="rounded-2xl bg-[#F6EFE5] p-4">
                <p className={monoLabel}>{name}</p>
                <p className={`mt-1 font-display text-2xl ${hot ? "text-clay" : "text-forest-deep"}`}>{value}</p>
              </div>
            ))}
          </div>
          <section className={`${opsCard} p-4`}>
            <h2 className={monoLabel}>All {LEAD_CASE.pieces} pieces</h2>
            <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {LEAD_CASE.photos.map((photo, index) => (
                <div key={index} className="relative aspect-[3/2] overflow-hidden rounded-lg bg-sand">
                  <Image src={photo} alt={`Piece ${index + 1}${LEAD_CASE.matched.includes(index) ? " — matches a supplier photo" : ""}`} fill sizes="147px" className="object-cover" />
                  {LEAD_CASE.matched.includes(index) && <span className="absolute left-1.5 top-1.5 rounded bg-clay px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-cream">Match</span>}
                </div>
              ))}
            </div>
          </section>
          <section className={`${opsCard} p-4`}>
            <h2 className="font-semibold text-forest-deep">{creator.first}&rsquo;s reply · within the 24 hours</h2>
            <p className="mt-1 text-forest/80">{LEAD_CASE.reply}</p>
          </section>
        </div>
        <aside className="space-y-4">
          <section className={`${opsCard} space-y-2.5 p-5`}>
            <h2 className={monoLabel}>Decide · ops lead only</h2>
            <button type="button" disabled={!lead || Boolean(decision)} onClick={() => decide("reinstate")} className={`${btn.ghost} w-full py-3`}>
              Reinstate with a warning
            </button>
            <button type="button" disabled={!lead || Boolean(decision)} onClick={() => decide("keep-own")} className={`${btn.dark} w-full py-3`}>
              Keep {creator.first}&rsquo;s own {LEAD_CASE.own} pieces, remove the rest
            </button>
            <button type="button" disabled={!lead || Boolean(decision)} onClick={() => decide("suspend")} className={`${btn.danger} w-full py-3`}>
              Suspend and block this NIN
            </button>
          </section>
          <Callout>
            {lead
              ? `Signed in as ${ops.account?.name} · ${ops.account?.roles[0].toLowerCase()}. Suspension is only reversible by appeal.`
              : "Only an ops lead can decide this. Tunde Bakare has it — you'll see the decision in your notifications."}
          </Callout>
          {!escalated && !decision && <Callout tone="green">Demo: this review opens once “Kente scarf” is removed with the shop paused.</Callout>}
        </aside>
      </div>
    </OpsShell>
  );
}

/** /admin/moderation/record/[creator] */
export function RecordPage({ creatorId }: { creatorId: string }) {
  const mod = useModerate();
  const creator = creatorFor(creatorId);
  const record = RECORDS[creatorId];
  const today = mod.decided("new-colours");
  const contact = today?.kind === "sentback" && today.reasons?.includes("contact") ? 1 : 0;
  const sentBack = record.stats.sentBack - 1 + (today?.kind === "sentback" ? 1 : 0);
  const rows = [
    ...(today?.kind === "sentback" ? [{ when: `Today ${time(today.at)}`, decision: "Sent back", text: `“New colours this week” · ${today.reasons?.map((key) => SHORT[key]).join(", ")} · you` }] : []),
    ...record.rows.map((row) => {
      const date = new Date(Date.now() - row.daysAgo * 86_400_000);
      return { when: date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", ""), decision: row.decision, text: `“${row.item}”${row.reason ? ` · ${row.reason}` : ""} · ${row.by}` };
    }),
  ];
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar src={creator.avatar} size={48} />
            <div>
              <h1 className="font-display text-3xl text-forest-deep">{creator.shop} · moderation record</h1>
              <p className="text-forest/70">
                {record.stats.published} published · {sentBack} sent back · {record.stats.removed} removed · {contact} contact-details {contact === 1 ? "reminder" : "reminders"}
              </p>
            </div>
          </div>
          <Link href="/admin/moderation/new-colours" className={btn.ghost}>
            Back to the item
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Published", String(record.stats.published), "text-forest-deep"],
            ["Sent back", String(sentBack), "text-clay-soft"],
            ["Removed", String(record.stats.removed), "text-forest-deep"],
            ["Contact details", `${contact} of 3`, "text-clay"],
          ].map(([name, value, tone]) => (
            <div key={name} className="rounded-2xl bg-[#F6EFE5] p-4">
              <p className={monoLabel}>{name}</p>
              <p className={`mt-1 font-display text-2xl ${tone}`}>{value}</p>
            </div>
          ))}
        </div>
        <div className={`${opsCard} relative mt-4 overflow-x-auto`}>
          <table className="w-full min-w-[40rem] text-left text-[15px]">
            <thead className="bg-sand/50">
              <tr>
                {["When", "Decision", "Item and reason"].map((head) => (
                  <th key={head} className={`${monoLabel} px-4 py-3`}>
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.when + row.text} className="border-t border-forest/10 text-forest-deep">
                  <td className="px-4 py-3 font-mono text-sm text-forest/65">{row.when}</td>
                  <td className="px-4 py-3 font-semibold">{row.decision}</td>
                  <td className="px-4 py-3">{row.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4">
          <Callout>{record.note}</Callout>
        </div>
      </div>
    </OpsShell>
  );
}
