"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Toast } from "@/components/orders/ui";
import { readImage } from "@/components/studio/settings/Profile";
import { btn, Card, Choices, label, Note, Rows, SettingsFrame, Title, useGate } from "@/components/studio/settings/parts";
import { flash } from "@/components/studio/StudioShell";
import { ID_TYPES } from "@/data/studio-settings";

const day = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const time = (at: number) => new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const renewedUntil = (at: number) => new Date(at).getFullYear() + 5;

/** /studio/settings/verification */
export function VerificationPage() {
  const data = useGate();
  const params = useSearchParams();
  const { idUpload, idExpires, idDaysLeft, verified, seed } = data;
  const [toast, setToast] = useState<string | null>(null);
  const checking = useRef(false);
  const checked = idUpload?.checked;

  // The check finished while this page was open.
  useEffect(() => {
    if (checked === false) checking.current = true;
    if (checked && checking.current) {
      checking.current = false;
      setToast(`Badge renewed until ${renewedUntil(idUpload.at)}`);
    }
  }, [checked, idUpload?.at]);

  if (params.get("demo") === "expired" && !idUpload) return <UploadId expired />;

  if (!data.ready) return <SettingsFrame section="verification">{null}</SettingsFrame>;

  if (!verified)
    return (
      <SettingsFrame section="verification">
        <Title title="Verification" line="Your badge tells buyers abroad you're a real maker. It's what lets them pay before you start." />
        <Card className="max-w-2xl">
          <p className="font-semibold text-forest-deep">You&rsquo;re not verified yet</p>
          <p className="mt-1 text-sm text-forest/70">It takes about 10 minutes: your NIN, a selfie and photos of your work. Most shops are approved within a day.</p>
          <Link href="/studio/verification" className={`${btn.primary} mt-4`}>
            Get verified
          </Link>
        </Card>
      </SettingsFrame>
    );

  if (idUpload && !idUpload.checked)
    return (
      <SettingsFrame section="verification">
        <Title title="Verification" line="Buyers see the ✓ next to your name. We check it again when your ID is close to expiring." />
        <div className="max-w-3xl">
          <Card>
            <div className="flex flex-wrap items-center gap-3">
              <span className="relative block h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-sand">
                <Image src="/studio/waist-beads.jpg" alt="" fill sizes="56px" className="object-cover" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-forest-deep">
                  {idUpload.type} · uploaded today, {time(idUpload.at)}
                </p>
                <p className="text-sm text-forest/60">Replaces the one expiring on {day(idExpires)}</p>
              </div>
              <span className="rounded-full bg-clay-wash px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay">Being checked</span>
            </div>
            <ol className="mt-4 space-y-2.5">
              {[
                { text: "Document uploaded", when: `Today, ${time(idUpload.at)}`, state: "done" },
                { text: "Name and photo matched", when: `Today, ${time(idUpload.at + 60_000)}`, state: "done" },
                { text: "Checked by the FITS team", when: "Usually within 1 working day", state: "now" },
                { text: `Badge renewed until ${renewedUntil(idUpload.at)}`, when: "", state: "next" },
              ].map((step) => (
                <li key={step.text} className="flex items-center gap-3 text-sm">
                  <span aria-hidden className={`h-3 w-3 shrink-0 rounded-full ${step.state === "done" ? "bg-forest-deep" : step.state === "now" ? "bg-clay-soft" : "border-2 border-forest/30"}`} />
                  <span className={`flex-1 ${step.state === "next" ? "text-forest/60" : "font-medium text-forest-deep"}`}>{step.text}</span>
                  <span className="text-xs text-forest/55">{step.when}</span>
                </li>
              ))}
            </ol>
          </Card>
          <Note tone="green" className="mt-4">
            <strong className="font-semibold text-forest-deep">Nothing changes for buyers while we check.</strong> Your ✓ stays on and your pieces stay on sale. We&rsquo;ll text you when it&rsquo;s done.
          </Note>
        </div>
      </SettingsFrame>
    );

  const renewed = idUpload?.checked;
  const soon = !renewed && idDaysLeft <= 30;
  return (
    <SettingsFrame section="verification">
      <Title title="Verification" line="Your badge tells buyers abroad you're a real maker. It's what lets them pay before you start." />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_20rem]">
        <Card className="min-w-0 self-start">
          <div className="flex items-center gap-4">
            <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-moss text-2xl text-forest-deep">
              ✓
            </span>
            <div>
              <p className="text-lg font-semibold text-forest-deep">Verified maker</p>
              <p className="text-sm text-forest/60">Since {seed.verifiedSince}</p>
            </div>
          </div>
          <div className="mt-3">
            <Rows
              rows={[
                { name: "Identity", value: "NIN checked · face match" },
                {
                  name: "ID photo",
                  value: renewed ? `${idUpload.type} · valid until ${renewedUntil(idUpload.at)}` : `NIN slip · expires ${day(idExpires)}`,
                  tone: soon ? "clay" : undefined,
                },
                { name: "Craft", value: "Workshop visit and samples approved" },
                { name: "Payout name", value: data.account && data.account.holder === data.idName ? "Matches your NIN" : "Check your payout account" },
              ]}
            />
          </div>
        </Card>
        {soon ? (
          <section className="self-start rounded-2xl border border-clay/50 bg-white p-5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay">{idDaysLeft} days left</p>
            <h2 className="mt-1 text-lg font-semibold text-forest-deep">Upload a new NIN slip</h2>
            <p className="mt-1 text-sm text-forest/70">If it expires, your badge is hidden and buyers abroad can&rsquo;t order until it&rsquo;s renewed. Your shop stays open in Nigeria.</p>
            <Link href="/studio/settings/verification/upload" className={`${btn.primary} mt-4 w-full`}>
              Upload new slip
            </Link>
          </section>
        ) : (
          <Note tone="green" className="self-start">
            <strong className="font-semibold text-forest-deep">Nothing to do.</strong> We&rsquo;ll remind you a month before your ID expires.
          </Note>
        )}
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </SettingsFrame>
  );
}

/** /studio/settings/verification/upload */
export function UploadIdPage() {
  const params = useSearchParams();
  return <UploadId expired={params.get("demo") === "expired"} />;
}

function UploadId({ expired = false }: { expired?: boolean }) {
  const data = useGate();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [type, setType] = useState(ID_TYPES[0]);
  const [photo, setPhoto] = useState<{ url: string; clear: boolean } | null>(null);
  const [sending, setSending] = useState(false);
  const open = data.openOrders.length;

  async function pick(file?: File) {
    if (!file) return;
    const read = await readImage(file, 1200);
    setPhoto({ url: read.url, clear: read.width === 0 || Math.min(read.width, read.height) >= 500 });
  }

  function send() {
    if (!photo?.clear) return;
    setSending(true);
    data.uploadId(type);
    flash("ID sent — we'll text you when it's checked");
    router.push("/studio/settings/verification");
  }

  return (
    <SettingsFrame section="verification">
      {expired && (
        <Note tone="red" className="mb-5">
          <strong className="font-semibold text-clay-deep">Your ID expired on {day(data.idExpires)}, so new orders are paused.</strong> Your shop is still visible and open orders carry on as normal.
          Upload a current ID to start taking orders again — most are approved within a few hours.
        </Note>
      )}
      <Title
        title={expired ? "Upload a current ID" : `Upload a new ${type === "NIN slip" ? "NIN slip" : type.toLowerCase()}`}
        line={expired ? "The same as when you joined. We'll match it to your selfie from before — no new selfie needed unless the photo has changed a lot." : "Lay it flat, in daylight, with all four corners showing."}
      />
      <input ref={input} type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Photo of your ID" onChange={(event) => pick(event.target.files?.[0])} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_17rem]">
        <div className="min-w-0 max-w-2xl">
          <p className={label}>Type of ID</p>
          <div className="mt-2">
            <Choices name="Type of ID" value={type} onChange={setType} options={ID_TYPES.map((item) => ({ id: item, label: item }))} />
          </div>
          {photo ? (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr]">
              <span className="relative block aspect-[16/10] overflow-hidden rounded-2xl bg-sand">
                <Image src={photo.url} alt={`Your ${type}`} fill sizes="320px" className="object-cover" unoptimized />
                {photo.clear && <span className="absolute right-2 top-2 rounded-full bg-forest-deep px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-cream">✓ Clear</span>}
              </span>
              {photo.clear ? (
                <Note tone="green" className="self-start">
                  <strong className="font-semibold text-forest-deep">That&rsquo;s clear.</strong> Name, number and photo are readable. We&rsquo;ll check it against your record within a day — your
                  badge stays on meanwhile.
                </Note>
              ) : (
                <Note tone="red" className="self-start">
                  <strong className="font-semibold text-clay-deep">That&rsquo;s too small to read.</strong> Take the photo again, closer, with all four corners in view.
                </Note>
              )}
            </div>
          ) : (
            <button type="button" onClick={() => input.current?.click()} className="mt-4 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-forest/25 bg-white px-6 py-14 text-center hover:border-forest/50">
              <span aria-hidden className="text-2xl text-clay">
                +
              </span>
              <span className="mt-1 font-semibold text-forest-deep">Take a photo or upload</span>
              <span className="text-sm text-forest/60">All four corners in view, no glare</span>
            </button>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={send} disabled={!photo?.clear || sending} className={btn.primary}>
              {expired ? "Send for checking" : "Send it"}
            </button>
            {photo ? (
              <button type="button" onClick={() => input.current?.click()} className={btn.ghost}>
                Retake
              </button>
            ) : expired ? (
              <a href="https://wa.me/2347003487000" target="_blank" rel="noreferrer" className={btn.ghost}>
                Get help on WhatsApp
              </a>
            ) : (
              <Link href="/studio/settings/verification" className={btn.ghost}>
                Cancel
              </Link>
            )}
          </div>
        </div>
        {expired && (
          <Card className="self-start">
            <p className={label}>While orders are paused</p>
            <ul className="mt-2 space-y-1.5 text-sm text-forest-deep">
              <li>· Buyers see &ldquo;Back soon&rdquo; instead of Add to cart</li>
              <li>
                · {open} open {open === 1 ? "order carries" : "orders carry"} on
              </li>
              <li>· Payouts still arrive</li>
              <li>· Your rating isn&rsquo;t affected</li>
            </ul>
          </Card>
        )}
      </div>
    </SettingsFrame>
  );
}
