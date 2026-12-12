"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import OpsShell, { opsToast } from "@/components/ops/OpsShell";
import { clock } from "@/components/ops/logistics/LogisticsHome";
import { useLogistics, useLogisticsMe } from "@/components/ops/logistics/useLogistics";
import { Field, Head, Line, Missing, ReadOnly, Side, Table, td } from "@/components/ops/logistics/parts";
import { Badge, btn, Callout, monoLabel, naira, opsCard } from "@/components/ops/ui";
import { AUTO_APPROVE, DHL_REPLY_DAYS, short, type Invoice, type InvoiceLine } from "@/data/logistics";

type Live = ReturnType<typeof useLogistics>["invoices"][number];
const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const list = { label: "Courier invoices", href: "/admin/logistics/invoices" };
const home = { label: "Logistics", href: "/admin/logistics" };
const brand = (invoice: Invoice) => invoice.courier.replace(" Express", "").replace(" Logistics", "");
const thousands = (amount: number) => `₦${(amount / 1000).toFixed(1).replace(/\.0$/, "")}k`;
const day = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function sums(invoice: Invoice) {
  const off = invoice.lines.filter((line) => line.diff > 0);
  const total = off.reduce((sum, line) => sum + line.diff, 0);
  const heavier = off.filter((line) => line.issue === "reweighed").length;
  const twice = off.filter((line) => line.issue === "twice").length;
  const credited = off.filter((line) => line.result !== "refused").reduce((sum, line) => sum + line.diff, 0);
  return { off, total, heavier, twice, credited, refused: total - credited };
}

function status(invoice: Live): { text: string; tone: "green" | "clay" } {
  const { off, credited } = sums(invoice);
  if (invoice.status === "resolved") return { text: `Paid · ${thousands(credited)} credited`, tone: "green" };
  if (invoice.status === "disputed") return { text: `${off.length} lines disputed`, tone: "clay" };
  if (invoice.status === "check") return { text: invoice.approved ? `Rest paid · ${off.length} lines open` : "To check", tone: "clay" };
  if (invoice.credited) return { text: `Paid · ${thousands(invoice.credited)} credited`, tone: "green" };
  return { text: invoice.billed === invoice.expected ? "Matches · paid" : "Paid", tone: "green" };
}

export function InvoicesList() {
  const logistics = useLogistics();
  if (!logistics.ready) return <OpsShell>{null}</OpsShell>;
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={[home, list]} title="Courier invoices" line="Checked automatically against every booking">
          <Link href="/admin/logistics" className={btn.ghost}>
            Back to logistics
          </Link>
        </Head>
        <div className="mt-4">
          <Table label="Courier invoices" head={["Invoice", "Parcels", "Billed", "Expected", "Status"]}>
            {logistics.invoices.map((invoice) => {
              const tag = status(invoice);
              return (
                <tr key={invoice.id} className="border-t border-forest/10">
                  <td className={td}>
                    <Link href={`/admin/logistics/invoices/${invoice.id}`} className="font-semibold hover:underline">
                      {invoice.courier} · {invoice.month}
                    </Link>
                  </td>
                  <td className={td}>{invoice.parcels.toLocaleString("en-NG")}</td>
                  <td className={td}>{short(invoice.billed)}</td>
                  <td className={td}>{short(invoice.expected)}</td>
                  <td className={td}>
                    <Badge tone={tag.tone}>{tag.text}</Badge>
                  </td>
                </tr>
              );
            })}
          </Table>
        </div>
        <div className="mt-4">
          <Callout tone="green">{AUTO_APPROVE}</Callout>
        </div>
      </div>
    </OpsShell>
  );
}

function issueText(line: InvoiceLine) {
  return line.issue === "twice" ? "Billed twice" : line.issue === "matches" ? "Matches" : "Re-weighed";
}

export function InvoicePage({ id }: { id: string }) {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  if (!logistics.ready || !who.ready) return <OpsShell>{null}</OpsShell>;
  const invoice = logistics.invoices.find((one) => one.id === id);
  if (!invoice)
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <Missing what="invoice" back={list.href} backLabel="Back to invoices" />
        </div>
      </OpsShell>
    );
  const { off, total, heavier, twice } = sums(invoice);
  const open = invoice.status === "check";

  function approve() {
    const rest = invoice!.parcels - off.length;
    logistics.set((now) => ({ ...now, invoices: { ...now.invoices, [invoice!.id]: { ...now.invoices[invoice!.id], approved: { at: Date.now(), by: who.me } } } }));
    logistics.log("Approved a courier invoice", `${invoice!.courier} · ${invoice!.month}`, `${rest} lines approved · ${short(invoice!.billed - total)} paid · ${off.length} lines held back`, "money");
    opsToast(`${rest} lines approved — ${short(invoice!.billed - total)} paid`);
  }

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={[home, list]} title={`${brand(invoice)} · ${invoice.month} invoice`} line={`${invoice.parcels.toLocaleString("en-NG")} parcels · billed ${short(invoice.billed)} · FITS expected ${short(invoice.expected)}`}>
          {who.edit && open && off.length > 0 && (
            <Link href={`/admin/logistics/invoices/${invoice.id}/dispute`} className={btn.danger}>
              Dispute {off.length} lines
            </Link>
          )}
          {who.edit && open && !invoice.approved && (
            <button type="button" onClick={approve} className={btn.dark}>
              Approve the rest
            </button>
          )}
          {!(who.edit && open) && (
            <Link href={list.href} className={btn.ghost}>
              Back to invoices
            </Link>
          )}
        </Head>

        {off.length > 0 ? (
          <>
            <div className="mt-4 space-y-3">
              {invoice.status === "resolved" ? (
                <Callout tone="green">
                  Dispute resolved — {brand(invoice)} replied {invoice.resolved ? `at ${clock(invoice.resolved)}` : ""}.{" "}
                  <Link href={`/admin/logistics/invoices/${invoice.id}/dispute`} className="font-semibold text-forest-deep underline underline-offset-2">
                    See the outcome
                  </Link>
                </Callout>
              ) : invoice.status === "disputed" ? (
                <Callout>
                  <strong className="font-semibold text-clay-deep">Disputed at {clock(invoice.disputed!.at)}.</strong> {brand(invoice)} replies within {DHL_REPLY_DAYS} working days; {naira(total)} is held back until then.{" "}
                  <Link href={`/admin/logistics/invoices/${invoice.id}/dispute`} className="font-semibold text-forest-deep underline underline-offset-2">
                    See the dispute
                  </Link>
                </Callout>
              ) : (
                <Callout>
                  <strong className="font-semibold text-clay-deep">{naira(total)} more than expected.</strong> {heavier ? `${heavier} parcel${heavier > 1 ? "s were" : " was"} billed at a heavier weight than booked` : ""}
                  {heavier && twice ? ", and " : ""}
                  {twice ? `${twice} was billed twice` : ""}.
                </Callout>
              )}
              {invoice.approved && (
                <Callout tone="green">
                  The other {invoice.parcels - off.length} lines were approved by {invoice.approved.by} at {clock(invoice.approved.at)} — {short(invoice.billed - total)} paid.
                </Callout>
              )}
            </div>
            <div className="mt-4">
              <Table label="Invoice lines that need a look" head={["Waybill", "Booked", "Billed", "Difference", <span key="s" className="sr-only">Check</span>]}>
                {invoice.lines.map((line) => (
                  <tr key={line.waybill} className="border-t border-forest/10">
                    <td className={`${td} font-semibold`}>{line.waybill}</td>
                    <td className={td}>{line.booked}</td>
                    <td className={td}>{line.billed}</td>
                    <td className={`${td} ${line.diff ? "font-semibold text-clay-deep" : ""}`}>{line.diff ? `+${naira(line.diff)}` : "—"}</td>
                    <td className={td}>
                      <Badge tone={line.issue === "matches" ? "green" : "clay"}>{issueText(line)}</Badge>
                    </td>
                  </tr>
                ))}
              </Table>
              <p className="mt-2 text-sm text-forest/65">
                Showing the {off.length} lines that don&apos;t match and a sample of the {invoice.parcels - off.length} that do.
              </p>
            </div>
          </>
        ) : (
          <section className={`${opsCard} mt-4 p-6`}>
            <h2 className={monoLabel}>Checked</h2>
            <p className="mt-2 text-forest-deep">
              {invoice.credited ? `${invoice.parcels.toLocaleString("en-NG")} lines checked. ${naira(invoice.credited)} was credited for 2 parcels billed twice; the rest matched what was booked.` : `All ${invoice.parcels.toLocaleString("en-NG")} lines matched what was booked.`} Paid automatically.
            </p>
          </section>
        )}
      </div>
    </OpsShell>
  );
}

export function DisputePage({ id }: { id: string }) {
  const logistics = useLogistics();
  const who = useLogisticsMe();
  const [note, setNote] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const invoice = logistics.invoices.find((one) => one.id === id);
  const seen = useRef<number | undefined>(undefined);
  const resolved = invoice?.resolved;
  const { credited } = invoice ? sums(invoice) : { credited: 0 };
  // Tell whoever is watching when the courier's answer lands.
  useEffect(() => {
    if (!logistics.ready) return;
    if (seen.current === undefined) {
      seen.current = resolved ?? 0;
      return;
    }
    if (resolved && seen.current !== resolved) {
      seen.current = resolved;
      opsToast(`${naira(credited)} credited by ${invoice ? brand(invoice) : "the courier"}`);
    }
  }, [logistics.ready, resolved, credited, invoice]);

  if (!logistics.ready || !who.ready) return <OpsShell>{null}</OpsShell>;
  const sum = invoice ? sums(invoice) : null;
  if (!invoice || !sum || !sum.off.length)
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <Missing what="dispute" back={list.href} backLabel="Back to invoices" />
        </div>
      </OpsShell>
    );
  const name = brand(invoice);
  const trail = [home, list, { label: `${name} ${invoice.month}`, href: `/admin/logistics/invoices/${invoice.id}` }];
  const first = sum.off.slice(0, 3);
  const rest = sum.off.slice(3);
  const text = note ?? `${WORDS[sum.off.length] ?? sum.off.length} ${invoice.month} lines don't match our bookings. Parcel photos show the declared weight on the label. Please credit ${naira(sum.total)} against December.`;
  const bad = text.trim().length < 20;

  if (invoice.status === "resolved" || invoice.status === "disputed") {
    const done = invoice.status === "resolved";
    const firstRows = done ? sum.off.filter((line, index) => index < 3 || line.result === "refused") : first;
    const others = done ? sum.off.filter((line) => !firstRows.includes(line)) : rest;
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <Head trail={trail} title={done ? "Dispute resolved" : `Waiting for ${name}`} line={done ? `Sent ${day(invoice.disputed!.at)} · ${name} replied ${day(invoice.resolved!)}` : `Sent ${day(invoice.disputed!.at)} at ${clock(invoice.disputed!.at)} by ${invoice.disputed!.by} · ${name} replies within ${DHL_REPLY_DAYS} working days`}>
            <Link href={list.href} className={btn.ghost}>
              Back to invoices
            </Link>
          </Head>
          <div className="mt-4">
            <Table label="Disputed lines" head={["Waybill", "Issue", "Claimed", "Result"]}>
              {firstRows.map((line) => (
                <tr key={line.waybill} className="border-t border-forest/10">
                  <td className={`${td} font-semibold`}>{line.waybill}</td>
                  <td className={td}>{issueText(line)}</td>
                  <td className={td}>{naira(line.diff)}</td>
                  <td className={td}>{done ? <Badge tone={line.result === "refused" ? "clay" : "green"}>{line.result === "refused" ? "Refused" : "Credited"}</Badge> : <Badge tone="plain">Waiting</Badge>}</td>
                </tr>
              ))}
              {others.length > 0 && (
                <tr className="border-t border-forest/10">
                  <td className={`${td} font-semibold`}>+ {others.length} more</td>
                  <td className={td}>Re-weighed</td>
                  <td className={td}>{naira(others.reduce((total, line) => total + line.diff, 0))}</td>
                  <td className={td}>{done ? <Badge tone={others.some((line) => line.result === "refused") ? "clay" : "green"}>{others.some((line) => line.result === "refused") ? "Mixed" : "Credited"}</Badge> : <Badge tone="plain">Waiting</Badge>}</td>
                </tr>
              )}
            </Table>
          </div>
          {done ? (
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Side title="Outcome">
                <dl className="space-y-2">
                  <Line label="Credited" value={`${naira(sum.credited)} against December`} />
                  {sum.refused > 0 && <Line label="Refused" value={`${naira(sum.refused)}${invoice.refused ? ` · ${invoice.refused.line}` : ""}`} flag />}
                </dl>
              </Side>
              {invoice.refused && sum.refused > 0 ? (
                <Side title="The refused one">
                  <p className="text-forest-deep">{invoice.refused.detail}</p>
                </Side>
              ) : (
                <Side title="Nothing refused">
                  <p className="text-forest-deep">Every disputed line was credited.</p>
                </Side>
              )}
            </div>
          ) : (
            <div className="mt-4">
              <Callout>
                The note sent: &ldquo;{invoice.disputed!.note}&rdquo;
              </Callout>
            </div>
          )}
        </div>
      </OpsShell>
    );
  }

  function send() {
    setTried(true);
    if (bad) return;
    logistics.set((now) => ({ ...now, invoices: { ...now.invoices, [invoice!.id]: { ...now.invoices[invoice!.id], disputed: { note: text.trim(), at: Date.now(), by: who.me }, approved: now.invoices[invoice!.id]?.approved ?? { at: Date.now(), by: who.me } } } }));
    logistics.log("Disputed a courier invoice", `${invoice!.courier} · ${invoice!.month}`, `${sum!.off.length} lines · ${naira(sum!.total)} held back; the rest approved`, "money");
    opsToast(`Sent to ${name} — they reply within ${DHL_REPLY_DAYS} working days`);
  }

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Head trail={trail} title={`Dispute ${sum.off.length} lines`} line={`${naira(sum.total)} · ${name} replies within ${DHL_REPLY_DAYS} working days`}>
          <Link href={`/admin/logistics/invoices/${invoice.id}`} className={btn.ghost}>
            Cancel
          </Link>
        </Head>
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-4">
            <Table label="Lines to dispute" head={["Waybill", "Issue", "Amount", "Proof attached"]}>
              {first.map((line) => (
                <tr key={line.waybill} className="border-t border-forest/10">
                  <td className={`${td} font-semibold`}>{line.waybill}</td>
                  <td className={td}>{line.issue === "twice" ? "Billed twice" : `Billed ${line.billed.split(" · ")[0]}, booked ${line.booked.split(" · ")[0]}`}</td>
                  <td className={td}>{naira(line.diff)}</td>
                  <td className={td}>{line.proof}</td>
                </tr>
              ))}
              {rest.length > 0 && (
                <tr className="border-t border-forest/10">
                  <td className={`${td} font-semibold`}>+ {rest.length} more</td>
                  <td className={td}>Re-weighed heavier</td>
                  <td className={td}>{naira(rest.reduce((total, line) => total + line.diff, 0))}</td>
                  <td className={td}>Parcel photos</td>
                </tr>
              )}
            </Table>
            <Field label={`Note to ${name}`}>
              <textarea value={text} onChange={(event) => setNote(event.target.value)} rows={3} disabled={!who.edit} className={`mt-1.5 w-full rounded-xl border-2 px-4 py-3 text-forest-deep ${tried && bad ? "border-clay" : "border-forest/20"}`} />
            </Field>
            {tried && bad && <p className="text-sm text-clay-deep">Say what&apos;s wrong in a sentence — {name} reads this.</p>}
          </div>
          <div className="space-y-3">
            <Side title="Meanwhile">
              <p className="text-forest-deep">
                The other {invoice.parcels - sum.off.length} lines are {invoice.approved ? "already approved" : "approved"} and paid — {short(invoice.billed - sum.total)}. Only the {naira(sum.total)} is held back.
              </p>
            </Side>
            {who.edit ? (
              <button type="button" onClick={send} className={`${btn.clay} w-full py-3`}>
                Send to {name}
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
