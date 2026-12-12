"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Toast } from "@/components/orders/ui";
import { flash } from "@/components/studio/StudioShell";
import { btn, Card, Choices, label, Note, SaveBar, SettingsFrame, Title, useGate } from "@/components/studio/settings/parts";
import { useOnline } from "@/lib/use-online";
import { POLICY_LIMITS, RETURN_TEXT, type Policies } from "@/data/studio-settings";

const PROMISES = ["Faulty or not as described — full refund", "Never arrived — full refund", "Money held until delivery is confirmed"];

/** The first wording that takes away buyer protection, if any. */
export function limitIn(text: string) {
  for (const rule of POLICY_LIMITS) {
    const found = text.match(rule.match);
    if (found && found.index !== undefined && found[0].trim()) return { start: found.index, end: found.index + found[0].length, instead: rule.instead };
  }
  return null;
}

/** /studio/settings/policies */
export function PoliciesPage() {
  const data = useGate();
  const { policies, policyOutbox } = data;
  const shown = policyOutbox ?? policies;
  const items = [
    { id: "custom", title: "Custom orders", text: shown.custom, empty: "Say how you take measurements and what can change once you start." },
    { id: "returns", title: "Returns", text: shown.returns, empty: "Say whether ready-to-ship pieces can come back." },
    { id: "care", title: "Caring for your piece", text: shown.care, empty: "Add a short note on keeping beads and brass looking their best — it cuts down “it tarnished” messages." },
  ];
  return (
    <SettingsFrame section="policies">
      <Title title="Shop policies" line="Shown on every piece. FITS buyer protection always applies on top — you can be more generous, never less." />
      {policyOutbox && <Note className="mb-4">Your latest changes are waiting for a connection. They go live as soon as you&rsquo;re back online.</Note>}
      {data.ready && (
        <div className="grid max-w-4xl gap-3">
          {items.map((item) => (
            <Card key={item.id} className="!py-4">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-lg font-semibold text-forest-deep">{item.title}</h2>
                <Link href={`/studio/settings/policies/edit#${item.id}`} className={item.text ? "text-sm font-semibold text-forest-deep hover:text-clay" : "font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay hover:text-clay-deep"}>
                  {item.text ? "Edit" : "Not set · add"}
                </Link>
              </div>
              <p className={`mt-1 text-sm ${item.text ? "text-forest/80" : "text-forest/60"}`}>{item.text || item.empty}</p>
            </Card>
          ))}
        </div>
      )}
    </SettingsFrame>
  );
}

/** A text box that underlines wording buyers can't be held to. */
function PolicyBox({ id, value, onChange, placeholder, rows = 3 }: { id: string; value: string; onChange: (value: string) => void; placeholder: string; rows?: number }) {
  const limit = limitIn(value);
  const pad = "px-4 py-3 text-base leading-relaxed";
  return (
    <div className="mt-2">
      <div className={`relative rounded-xl border-2 bg-white ${limit ? "border-clay" : "border-forest/10 focus-within:border-forest-deep"}`}>
        <div aria-hidden className={`pointer-events-none absolute inset-0 whitespace-pre-wrap break-words text-transparent ${pad}`}>
          {limit ? (
            <>
              {value.slice(0, limit.start)}
              <mark className="rounded-sm bg-clay-wash text-transparent underline decoration-clay decoration-2 underline-offset-4">{value.slice(limit.start, limit.end)}</mark>
              {value.slice(limit.end)}
            </>
          ) : (
            value
          )}
        </div>
        <textarea
          id={id}
          value={value}
          rows={rows}
          maxLength={800}
          placeholder={placeholder}
          aria-invalid={Boolean(limit)}
          aria-describedby={limit ? `${id}-limit` : undefined}
          onChange={(event) => onChange(event.target.value)}
          className={`relative block w-full resize-y bg-transparent text-forest-deep outline-none placeholder:text-forest/40 ${pad}`}
        />
      </div>
      {limit && (
        <>
          <p id={`${id}-limit`} role="alert" className="mt-1.5 text-sm text-clay-deep">
            Buyers always get a refund if a piece is faulty or doesn&rsquo;t match the order — that part can&rsquo;t be switched off.
          </p>
          <Card className="mt-3">
            <p className={label}>Try this instead</p>
            <p className="mt-2 text-forest-deep">&ldquo;{limit.instead}&rdquo;</p>
            <button type="button" onClick={() => onChange((value.slice(0, limit.start) + limit.instead + value.slice(limit.end)).replace(/^[^.]*can't be returned\. (?=Custom pieces can't)/i, ""))} className={`${btn.dark} mt-3 w-full !py-2.5 text-sm`}>
              Use this wording
            </button>
          </Card>
        </>
      )}
    </div>
  );
}

/** /studio/settings/policies/edit */
export function EditPoliciesPage() {
  const data = useGate();
  if (!data.ready) return <SettingsFrame section="policies">{null}</SettingsFrame>;
  return <PolicyForm data={data} />;
}

function PolicyForm({ data }: { data: ReturnType<typeof useGate> }) {
  const router = useRouter();
  const online = useOnline();
  const start = data.policyOutbox ?? data.policies;
  const [value, setValue] = useState<Policies>(start);
  const [preview, setPreview] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const blocked = [value.returns, value.custom, value.care].some((text) => limitIn(text));
  const changed = JSON.stringify(value) !== JSON.stringify(data.policies);
  const queued = Boolean(data.policyOutbox);

  // Focus the policy the list's Edit link pointed at.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.focus();
  }, []);

  // Back online: send what was waiting.
  useEffect(() => {
    if (online && data.policyOutbox) {
      data.setPolicies(data.policyOutbox);
      setToast("Back online — policies saved");
    }
  }, [online, data]);

  function save() {
    if (blocked) return;
    if (!online) {
      data.queuePolicies(value);
      return;
    }
    data.setPolicies(value);
    flash("Policies saved — buyers see them on every piece");
    router.push("/studio/settings/policies");
  }

  const pickDays = (days: Policies["returnDays"]) =>
    setValue((current) => ({ ...current, returnDays: days, returns: Object.values(RETURN_TEXT).includes(current.returns) || !current.returns ? RETURN_TEXT[days] : current.returns }));

  return (
    <SettingsFrame
      section="policies"
      bar={
        !online && (queued || changed) ? (
          <SaveBar
            tone="amber"
            message={queued ? "Waiting for connection — 1 change. It saves on its own when you're back online." : "You're offline — saving will wait for a connection"}
            onSave={save}
            saveLabel={queued ? "Saved on this phone" : "Save when online"}
            disabled={queued && !changed}
          />
        ) : undefined
      }
    >
      <Title title="Shop policies" line={'Shown on every product page under "Before you order". Buyer protection always applies, whatever you write.'} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_17rem]">
        <div className="min-w-0">
          <p className={label} id="returns-label">
            Returns on ready-to-ship pieces
          </p>
          <div className="mt-2">
            <Choices
              name="Returns on ready-to-ship pieces"
              value={value.returnDays}
              onChange={pickDays}
              options={[
                { id: 0, label: "No returns" },
                { id: 7, label: "Within 7 days" },
                { id: 14, label: "Within 14 days" },
              ]}
            />
          </div>
          <PolicyBox id="returns" value={value.returns} onChange={(returns) => setValue((current) => ({ ...current, returns }))} placeholder="What happens if a buyer wants to send a piece back" rows={2} />
          <label htmlFor="custom" className={`${label} mt-5 block`}>
            Custom and made-to-order pieces
          </label>
          <PolicyBox id="custom" value={value.custom} onChange={(custom) => setValue((current) => ({ ...current, custom }))} placeholder="How you take measurements, and what can change once you start" />
          <label htmlFor="care" className={`${label} mt-5 block`}>
            Care
          </label>
          <PolicyBox id="care" value={value.care} onChange={(care) => setValue((current) => ({ ...current, care }))} placeholder="Keep away from perfume and water. Store flat in the pouch it comes in." rows={2} />
        </div>
        <aside className="grid content-start gap-3">
          <Card>
            <p className={label}>Always true on FITS</p>
            <ul className="mt-2 space-y-1.5 text-sm text-forest-deep">
              {PROMISES.map((promise) => (
                <li key={promise}>· {promise}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-forest/60">Your policy can add to these, but can&rsquo;t take them away.</p>
          </Card>
          <button type="button" onClick={save} disabled={blocked || (!changed && !queued) || (queued && !online && !changed)} className={btn.primary}>
            Save policies
          </button>
          <button type="button" onClick={() => setPreview((open) => !open)} aria-expanded={preview} className={btn.ghost}>
            {preview ? "Hide preview" : "Preview on a product page"}
          </button>
          <Link href="/studio/settings/policies" className="text-center text-sm font-semibold text-forest/70 hover:text-forest-deep">
            Cancel
          </Link>
          {blocked && <p className="text-sm text-clay-deep">Fix the underlined wording to save.</p>}
        </aside>
      </div>
      {preview && (
        <Card className="mt-6 max-w-2xl">
          <p className={label}>Before you order</p>
          <dl className="mt-2 divide-y divide-forest/10 text-sm">
            {[
              ["Made to order", value.custom],
              ["Returns", value.returns],
              ["Care", value.care],
              ["FITS buyer protection", "Full refund if it's faulty, not as described or never arrives. We hold the money until you confirm delivery."],
            ]
              .filter(([, text]) => text)
              .map(([name, text]) => (
                <div key={name} className="py-2.5">
                  <dt className="font-semibold text-forest-deep">{name}</dt>
                  <dd className="text-forest/80">{text}</dd>
                </div>
              ))}
          </dl>
        </Card>
      )}
      <Toast message={toast} onDone={() => setToast(null)} />
    </SettingsFrame>
  );
}
