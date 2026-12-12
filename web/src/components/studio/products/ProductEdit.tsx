"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Switch, Toast } from "@/components/orders/ui";
import StudioShell, { flash } from "@/components/studio/StudioShell";
import { Crumbs, Radio, btn, label } from "@/components/studio/orders/parts";
import { usePiece } from "@/components/studio/products/ProductPages";
import { keep, naira, type Piece } from "@/components/studio/products/useProducts";
import { COUNTRIES, NAIRA_PER_GBP, SWATCHES, TRANSIT, missingFor, type StudioProduct } from "@/data/studio-products";
import { useOnline } from "@/lib/use-online";

const TABS = [
  { id: "photos", label: "Photos" },
  { id: "details", label: "Details" },
  { id: "sizes", label: "Sizes and colours" },
  { id: "price", label: "Price" },
  { id: "time", label: "Making time" },
  { id: "shipping", label: "Shipping" },
] as const;
type TabId = (typeof TABS)[number]["id"];

type Form = Pick<StudioProduct, "name" | "photos" | "description" | "colours" | "lengths" | "custom" | "price" | "mode" | "days" | "shipsTo">;
const FIELDS: (keyof Form)[] = ["name", "photos", "description", "colours", "lengths", "custom", "price", "mode", "days", "shipsTo"];
/** Changes to these go back to review; everything else goes live straight away. */
const REVIEWED: (keyof Form)[] = ["photos", "name", "description"];
const NAMES: Record<keyof Form, string> = {
  name: "title",
  photos: "photos",
  description: "description",
  colours: "colours",
  lengths: "lengths",
  custom: "custom sizes",
  price: "price",
  mode: "how it's made",
  days: "making time",
  shipsTo: "shipping",
};

const formOf = (piece: StudioProduct): Form => Object.fromEntries(FIELDS.map((field) => [field, piece[field]])) as Form;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const field = "mt-1.5 w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 text-forest-deep outline-none transition-colors focus:border-forest-deep";

/** Shrinks a chosen photo so it can be kept on the device. */
export function shrink(file: File): Promise<string> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(1, 900 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });
}

/** /studio/products/[id]/edit */
export default function ProductEdit({ id }: { id: string }) {
  const data = usePiece(id);
  if (!data.ready) return <StudioShell>{null}</StudioShell>;
  if (!data.piece)
    return (
      <StudioShell>
        <div className="mx-auto max-w-2xl">
          <p className="text-forest/75">That piece isn&rsquo;t in your shop.</p>
          <Link href="/studio/products" className={`${btn.ghost} mt-4`}>
            Back to products
          </Link>
        </div>
      </StudioShell>
    );
  return <Editor key={data.piece.id} piece={data.piece} data={data} />;
}

function Editor({ piece, data }: { piece: Piece; data: ReturnType<typeof usePiece> }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const online = useOnline();
  const asked = params.get("tab");
  const tab: TabId = TABS.some((item) => item.id === asked) ? (asked as TabId) : "photos";
  const saved = { ...formOf(piece), ...(piece.pending as Partial<Form> | undefined) };
  const [form, setForm] = useState<Form>({ ...saved, ...(piece.kept?.patch as Partial<Form> | undefined) });
  const [leaving, setLeaving] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const draft = piece.status === "draft";

  const changed = FIELDS.filter((key) => !same(form[key], saved[key]));
  const dirty = changed.length > 0;
  const reviewed = changed.filter((key) => REVIEWED.includes(key));
  const missing = missingFor({ ...piece, ...form });

  useEffect(() => {
    if (params.get("copied")) setToast("Copy made — saved in Drafts");
  }, [params]);

  // Changes saved offline go out once the connection is back.
  useEffect(() => {
    if (online && piece.pending && Object.keys(piece.pending).length) {
      const timer = window.setTimeout(() => {
        data.flush();
        setToast("Back online — your change is live");
      }, 800);
      return () => window.clearTimeout(timer);
    }
  }, [online, piece.pending, data]);

  // Leaving with unsaved changes: links inside the app ask first; closing the tab warns.
  useEffect(() => {
    if (!dirty) return;
    function click(event: MouseEvent) {
      const link = (event.target as HTMLElement).closest("a");
      const href = link?.getAttribute("href");
      if (!link || !href || href.startsWith("http") || link.target === "_blank") return;
      if (href.startsWith(pathname)) return;
      event.preventDefault();
      event.stopPropagation();
      setLeaving(href);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function unload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    document.addEventListener("click", click, true);
    window.addEventListener("beforeunload", unload);
    return () => {
      document.removeEventListener("click", click, true);
      window.removeEventListener("beforeunload", unload);
    };
  }, [dirty, pathname]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((current) => ({ ...current, [key]: value }));
  const patch = (): Partial<StudioProduct> => Object.fromEntries(changed.map((key) => [key, form[key]]));

  function progress(next: Form) {
    const left = missingFor({ ...piece, ...next }).length;
    return Math.max(10, Math.round(((5 - Math.min(5, left)) / 5) * 100));
  }

  /** Applies the form; returns the message for the toast. */
  function save(): string {
    const change = patch();
    if (!online) {
      data.queue(piece.id, change);
      data.dropKept(piece.id);
      return "Saved on this device — it goes live when you're back online";
    }
    data.dropKept(piece.id);
    if (draft) {
      data.edit(piece.id, { ...change, draft: { progress: progress(form), line: missing.length ? `Still to do: ${missing.join(", ")}` : "Ready to send for review" } });
      return "Draft saved";
    }
    if (piece.status === "sentback") {
      data.edit(piece.id, { ...change, status: "review", sentBack: undefined, review: { line: "Fixed and sent back for review. Usually live within 6 hours.", submittedAt: Date.now() } });
      return "Sent back for review — usually live within 6 hours";
    }
    if (reviewed.length && piece.status === "live") {
      const what = reviewed.includes("photos") ? "new photos" : `new ${reviewed.map((key) => NAMES[key]).join(" and ")}`;
      data.edit(piece.id, {
        ...change,
        change: { what, line: `You changed the ${reviewed.map((key) => NAMES[key]).join(" and ")}. Buyers see the old version until the new one is approved.`, at: Date.now() },
      });
      return `Saved — the ${reviewed.map((key) => NAMES[key]).join(" and ")} went to review; the rest is live`;
    }
    data.edit(piece.id, change);
    return changed.includes("price") ? `Saved — ${naira(form.price)} is live now` : "Saved — buyers see the change now";
  }

  function sendForReview() {
    setTried(true);
    if (missing.length) return;
    data.edit(piece.id, { ...patch(), status: "review", draft: undefined, review: { line: "We're checking it's handmade, the photos are clear and the category is right. Usually done within 6 hours.", submittedAt: Date.now() } });
    data.dropKept(piece.id);
    router.push(`/studio/products?tab=review&said=${encodeURIComponent(`${form.name} sent for review`)}`);
  }

  const footerNote = !online
    ? dirty || piece.pending
      ? `Waiting for connection — ${changed.length || Object.keys(piece.pending ?? {}).length} ${changed.length === 1 ? "change" : "changes"}`
      : "You're offline — changes are saved on this device"
    : draft
      ? missing.length
        ? `Draft saved · add ${missing.join(", ")} to send it for review`
        : "Draft saved · ready to send for review"
      : dirty
        ? `You have unsaved changes — ${
            reviewed.length
              ? reviewed.includes("photos")
                ? "the cover photo will go to review"
                : `the ${reviewed.map((key) => NAMES[key]).join(" and ")} will go to review`
              : changed.includes("price")
                ? "the new price goes live as soon as you save"
                : "it goes live as soon as you save"
          }`
        : "All changes saved";

  const title = draft ? form.name || "New piece" : `Edit — ${piece.name}`;

  return (
    <StudioShell>
      <div className="mx-auto max-w-[80rem] pb-24">
        {leaving ? (
          <div role="alertdialog" aria-label="Leave without saving?" className="flex flex-wrap items-center gap-3 rounded-2xl bg-forest-deep px-5 py-4 text-cream">
            <div className="mr-auto">
              <p className="font-semibold">Leave without saving?</p>
              <p className="text-sm text-cream/75">
                You changed the {changed.map((key) => NAMES[key]).join(", ")}. It&rsquo;s kept as a draft change for 7 days if you leave.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                flash(save());
                router.push(leaving);
              }}
              className="rounded-full bg-clay px-4 py-2 text-sm font-semibold"
            >
              Save and leave
            </button>
            <button
              type="button"
              onClick={() => {
                data.keepDraft(piece.id, patch());
                router.push(leaving);
              }}
              className="rounded-full border border-cream/40 px-4 py-2 text-sm font-semibold"
            >
              Keep as draft
            </button>
            <button
              type="button"
              onClick={() => {
                data.dropKept(piece.id);
                setForm(saved);
                router.push(leaving);
              }}
              className="rounded-full border border-clay-soft px-4 py-2 text-sm font-semibold text-clay-soft"
            >
              Discard
            </button>
          </div>
        ) : (
          <>
            <Crumbs
              items={[
                { label: "Products", href: "/studio/products" },
                { label: piece.name || "New piece", href: draft ? undefined : `/studio/products/${piece.id}` },
                ...(draft ? [] : [{ label: "Edit" }]),
              ]}
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-3xl text-forest-deep">{title}</h1>
              {!draft && (
                <Link href={`/studio/products/${piece.id}/preview`} className="rounded-full border border-forest/20 bg-white px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
                  See it as a buyer
                </Link>
              )}
            </div>
          </>
        )}

        <div role="tablist" aria-label="Edit" className="mt-5 flex gap-6 overflow-x-auto border-b border-forest/15">
          {TABS.map((item) => (
            <Link
              key={item.id}
              role="tab"
              aria-selected={item.id === tab}
              href={`${pathname}?tab=${item.id}`}
              scroll={false}
              className={`-mb-px shrink-0 border-b-[3px] pb-3 font-semibold ${item.id === tab ? "border-clay text-forest-deep" : "border-transparent text-forest/55 hover:text-forest"}`}
            >
              {item.label}
              {changed.some((key) => TAB_FIELDS[item.id].includes(key)) && <span aria-label="changed" className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-clay align-middle" />}
            </Link>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_20rem]">
          <div className="min-w-0">
            {params.get("copied") && tab === "photos" && (
              <p className="mb-4 rounded-2xl border border-moss/40 bg-sage/60 px-5 py-3 text-sm text-forest/80">
                <strong className="font-semibold text-forest-deep">This is a draft copy.</strong> We copied the details, sizes, price, making time and shipping. Add new photos — two pieces
                can&rsquo;t share the same photos.
              </p>
            )}
            {piece.kept && !leaving && (
              <p className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/10 bg-white px-5 py-3 text-sm text-forest/80">
                You&rsquo;re picking up changes you kept as a draft.
                <button
                  type="button"
                  onClick={() => {
                    data.dropKept(piece.id);
                    setForm(saved);
                  }}
                  className="font-semibold text-clay"
                >
                  Throw them away
                </button>
              </p>
            )}
            {piece.status === "sentback" && piece.sentBack && (
              <p className="mb-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
                <strong className="font-semibold text-clay-deep">FITS review team:</strong> &ldquo;{piece.sentBack.note}&rdquo;
              </p>
            )}
            {!online && (
              <p className="mb-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
                <strong className="font-semibold text-forest-deep">You&rsquo;re offline.</strong> This change is saved on your phone and goes live as soon as you&rsquo;re back online.
              </p>
            )}
            {tab === "photos" && <PhotosTab form={form} set={set} />}
            {tab === "details" && (
              <>
                <label className="block">
                  <span className={label}>Title</span>
                  <input value={form.name} onChange={(event) => set("name", event.target.value)} maxLength={80} className={field} />
                </label>
                <label className="mt-5 block">
                  <span className={label}>Description</span>
                  <textarea value={form.description} onChange={(event) => set("description", event.target.value)} rows={4} maxLength={800} className={`${field} resize-y`} />
                </label>
                {tried && missing.some((item) => item === "a title" || item === "a description") && (
                  <p role="alert" className="mt-2 text-sm text-clay-deep">
                    Add a title and a description.
                  </p>
                )}
              </>
            )}
            {tab === "sizes" && <SizesTab form={form} set={set} />}
            {tab === "price" && <PriceTab form={form} set={set} piece={piece} />}
            {tab === "time" && (
              <>
                <div role="radiogroup" className="grid gap-2.5 sm:grid-cols-2">
                  <Radio name="mode" checked={form.mode === "order"} onChange={() => set("mode", "order")} title="Made to order" sub="You make each one after it's ordered" />
                  <Radio name="mode" checked={form.mode === "stock"} onChange={() => set("mode", "stock")} title="Ready to ship" sub="Finished pieces — set how many on Stock" />
                </div>
                {form.mode === "order" ? (
                  <>
                    <h2 className="mt-6 text-lg font-semibold text-forest-deep">How many days to make one?</h2>
                    <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
                      {[2, 3, 4, 5, 6, 7, 8].map((value) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={form.days === value}
                          onClick={() => set("days", value)}
                          className={`rounded-xl py-3.5 font-semibold ${form.days === value ? "bg-forest-deep text-cream" : "border border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
                        >
                          {value === 8 ? "8+" : value}
                        </button>
                      ))}
                    </div>
                    {form.days && (
                      <p className="mt-3 text-sm text-forest/65">
                        Buyers in the UK see &ldquo;arrives {form.days + TRANSIT.min}–{form.days + TRANSIT.max} days after ordering&rdquo;.
                      </p>
                    )}
                  </>
                ) : (
                  <p className="mt-5 text-forest/70">
                    Ready-to-ship pieces leave within 2 days of an order.{" "}
                    {!draft && (
                      <Link href={`/studio/products/${piece.id}/stock`} className="font-semibold text-clay">
                        Set your stock
                      </Link>
                    )}
                  </p>
                )}
              </>
            )}
            {tab === "shipping" && (
              <>
                <h2 className="text-lg font-semibold text-forest-deep">Where you&rsquo;ll send it</h2>
                <p className="mt-1 text-sm text-forest/65">FITS books the courier and handles customs paperwork. The buyer pays for delivery.</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {COUNTRIES.map((country) => {
                    const on = form.shipsTo.includes(country);
                    return (
                      <label key={country} className="flex cursor-pointer items-center gap-3 rounded-xl border border-forest/10 bg-white px-4 py-3">
                        <input
                          type="checkbox"
                          checked={on}
                          disabled={country === "Nigeria"}
                          onChange={() => set("shipsTo", on ? form.shipsTo.filter((item) => item !== country) : [...form.shipsTo, country])}
                          className="h-4 w-4 accent-forest"
                        />
                        <span className="text-forest-deep">{country}</span>
                        {country === "Nigeria" && <span className="ml-auto text-xs text-forest/50">always</span>}
                      </label>
                    );
                  })}
                </div>
              </>
            )}
          </div>
          <aside className="h-fit rounded-2xl border border-forest/10 bg-white p-5 text-sm">
            <p className={label}>What goes back to review</p>
            <p className="mt-2 text-forest/80">
              <strong className="font-semibold text-clay">Reviewed first:</strong> photos, title, description, category
            </p>
            <p className="mt-2 text-forest/80">
              <strong className="font-semibold text-forest-deep">Instant:</strong> price, stock, sizes, colours, making time, shipping
            </p>
            <p className="mt-3 text-xs text-forest/55">While a change is reviewed, the current version stays on sale.</p>
          </aside>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-forest/10 bg-white lg:left-64">
        <div className="mx-auto flex max-w-[80rem] flex-wrap items-center gap-3 px-5 py-3 sm:px-8">
          <p className={`mr-auto text-sm ${dirty || !online ? "text-clay" : "text-forest/60"}`} aria-live="polite">
            {(dirty || !online) && <span aria-hidden>● </span>}
            {footerNote}
          </p>
          {draft ? (
            <>
              <button
                type="button"
                onClick={() => setToast(save())}
                className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50"
              >
                Save draft
              </button>
              <button type="button" onClick={sendForReview} disabled={missing.length > 0 || !online} className="rounded-full bg-clay px-4 py-2 text-sm font-semibold text-cream hover:bg-clay-deep disabled:bg-clay-soft/50">
                Send for review
              </button>
            </>
          ) : (
            <>
              {dirty && (
                <button type="button" onClick={() => setForm(saved)} className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
                  Discard
                </button>
              )}
              <button
                type="button"
                disabled={!dirty || (piece.status === "sentback" && missing.length > 0)}
                onClick={() => {
                  setToast(save());
                  if (piece.status === "sentback") router.push(`/studio/products?tab=review&said=${encodeURIComponent("Sent back for review — usually live within 6 hours")}`);
                }}
                className="rounded-full bg-clay px-4 py-2 text-sm font-semibold text-cream hover:bg-clay-deep disabled:bg-clay-soft/50"
              >
                {piece.status === "sentback" ? "Save and send for review" : "Save changes"}
              </button>
            </>
          )}
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </StudioShell>
  );
}

const TAB_FIELDS: Record<TabId, (keyof Form)[]> = {
  photos: ["photos"],
  details: ["name", "description"],
  sizes: ["colours", "lengths", "custom"],
  price: ["price"],
  time: ["mode", "days"],
  shipping: ["shipsTo"],
};

type SetForm = <K extends keyof Form>(key: K, value: Form[K]) => void;

function PhotosTab({ form, set }: { form: Form; set: SetForm }) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= form.photos.length || from === to) return;
    const next = [...form.photos];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    set("photos", next);
  };
  const slots = Math.max(0, 4 - form.photos.length);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {form.photos.map((src, index) => (
          <div
            key={src + index}
            draggable
            onDragStart={() => setDragging(index)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (dragging !== null) move(dragging, index);
              setDragging(null);
            }}
            className="group relative h-36 cursor-grab overflow-hidden rounded-xl bg-sand"
          >
            <Image src={src} alt={`Photo ${index + 1}`} fill unoptimized={src.startsWith("data:")} sizes="240px" className="object-cover" />
            {index === 0 && <span className="absolute left-2 top-2 rounded-full bg-forest-deep px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-cream">Cover</span>}
            <button
              type="button"
              aria-label={`Remove photo ${index + 1}`}
              onClick={() => set("photos", form.photos.filter((_, at) => at !== index))}
              className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-forest-deep/80 text-cream"
            >
              ×
            </button>
            {index > 0 && (
              <button
                type="button"
                onClick={() => move(index, 0)}
                className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-forest-deep opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100"
              >
                Make cover
              </button>
            )}
          </div>
        ))}
        {Array.from({ length: Math.max(1, slots) }, (_, index) => (
          <button
            key={`add-${index}`}
            type="button"
            onClick={() => input.current?.click()}
            className="flex h-36 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-forest/20 bg-white/50 text-sm font-medium text-forest hover:border-forest/40"
          >
            <span aria-hidden className="text-2xl text-clay">
              +
            </span>
            Add photo
          </button>
        ))}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-label="Add photos"
        onChange={async (event) => {
          const files = Array.from(event.target.files ?? []).slice(0, 8 - form.photos.length);
          event.target.value = "";
          const added = await Promise.all(files.map(shrink));
          set("photos", [...form.photos, ...added]);
        }}
      />
      <p className="mt-3 text-sm text-forest/60">Drag to reorder. The first photo is the cover in search and on your shop. At least 3 photos, in daylight.</p>
    </>
  );
}

function SizesTab({ form, set }: { form: Form; set: SetForm }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [swatch, setSwatch] = useState(SWATCHES[0]);
  const [price, setPrice] = useState(String(form.price || ""));
  const [length, setLength] = useState<string | null>(null);
  const setColour = (index: number, change: Partial<Form["colours"][number]>) =>
    set("colours", form.colours.map((colour, at) => (at === index ? { ...colour, ...change } : colour)));
  return (
    <>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-forest-deep">Colours</h2>
        <button type="button" onClick={() => setAdding(true)} className="text-sm font-semibold text-clay">
          + Add a colour
        </button>
      </div>
      <ul className="mt-2 divide-y divide-forest/10 rounded-2xl border border-forest/10 bg-white">
        {form.colours.length === 0 && !adding && <li className="px-4 py-5 text-sm text-forest/60">No colours yet — add the ones you make.</li>}
        {form.colours.map((colour, index) => (
          <li key={colour.name + index} className="flex flex-wrap items-center gap-4 px-4 py-3">
            <span aria-hidden className="h-8 w-8 shrink-0 rounded-full border border-forest/10" style={{ background: colour.swatch }} />
            <span className="min-w-[9rem] flex-1 font-medium text-forest-deep">{colour.name}</span>
            <label className="flex items-center gap-1 text-sm text-forest/70">
              <span className="sr-only">Price for {colour.name}</span>₦
              <input
                inputMode="numeric"
                value={colour.price.toLocaleString("en-NG")}
                onChange={(event) => setColour(index, { price: Number(event.target.value.replace(/\D/g, "")) || 0 })}
                className="w-24 rounded-lg border border-forest/10 px-2 py-1.5 text-forest-deep outline-none focus:border-forest"
              />
            </label>
            <span className={`w-36 text-sm ${colour.on ? "text-forest/70" : "text-clay"}`}>
              {colour.on ? (form.mode === "order" ? "Made to order" : `${colour.stock ?? 0} ready`) : colour.note ?? "Off"}
            </span>
            <Switch checked={colour.on} hideLabel label={`${colour.name} on sale`} onChange={(on) => setColour(index, { on, note: on ? undefined : `Out of ${colour.name.split(" ")[0].toLowerCase()}` })} />
          </li>
        ))}
        {adding && (
          <li className="flex flex-wrap items-end gap-3 px-4 py-3">
            <label className="block">
              <span className={label}>Name</span>
              <input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Gold and coral" className="mt-1 block w-44 rounded-lg border border-forest/15 px-3 py-2 outline-none focus:border-forest" />
            </label>
            <div>
              <span className={label}>Colour</span>
              <div className="mt-1 flex gap-1.5">
                {SWATCHES.map((value) => (
                  <button key={value} type="button" aria-label={`Swatch ${value}`} aria-pressed={swatch === value} onClick={() => setSwatch(value)} className={`h-7 w-7 rounded-full border ${swatch === value ? "ring-2 ring-forest-deep ring-offset-2" : "border-forest/15"}`} style={{ background: value }} />
                ))}
              </div>
            </div>
            <label className="block">
              <span className={label}>Price ₦</span>
              <input inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value.replace(/\D/g, ""))} className="mt-1 block w-28 rounded-lg border border-forest/15 px-3 py-2 outline-none focus:border-forest" />
            </label>
            <button
              type="button"
              disabled={!name.trim() || !Number(price)}
              onClick={() => {
                set("colours", [...form.colours, { name: name.trim(), swatch, price: Number(price), on: true, ...(form.mode === "stock" ? { stock: 0 } : {}) }]);
                if (!form.price) set("price", Number(price));
                setAdding(false);
                setName("");
              }}
              className="rounded-full bg-forest-deep px-4 py-2 text-sm font-semibold text-cream disabled:opacity-50"
            >
              Add
            </button>
            <button type="button" onClick={() => setAdding(false)} className="text-sm text-forest/60">
              Cancel
            </button>
          </li>
        )}
      </ul>

      <div className="mt-6 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-forest-deep">Lengths</h2>
        <button type="button" onClick={() => setLength("")} className="text-sm font-semibold text-clay">
          + Add a length
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {form.lengths.map((item) => (
          <span key={item} className="flex items-center gap-2 rounded-full bg-forest-deep py-2 pl-4 pr-2 text-sm font-medium text-cream">
            {item}
            <button type="button" aria-label={`Remove ${item}`} onClick={() => set("lengths", form.lengths.filter((value) => value !== item))} className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-cream/15">
              ×
            </button>
          </span>
        ))}
        {length !== null && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const value = /^\d+$/.test(length.trim()) ? `${length.trim()} cm` : length.trim();
              if (value && !form.lengths.includes(value)) set("lengths", [...form.lengths, value]);
              setLength(null);
            }}
          >
            <input autoFocus value={length} onChange={(event) => setLength(event.target.value)} onBlur={(event) => event.currentTarget.form?.requestSubmit()} placeholder="50 cm" aria-label="New length" className="w-24 rounded-full border-2 border-forest-deep px-3 py-1.5 text-sm outline-none" />
          </form>
        )}
        <button
          type="button"
          aria-pressed={form.custom}
          onClick={() => set("custom", !form.custom)}
          className={`rounded-full px-4 py-2 text-sm font-medium ${form.custom ? "border border-clay text-clay" : "border border-dashed border-forest/30 text-forest/60"}`}
        >
          Custom length
        </button>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Switch checked={form.custom} onChange={(on) => set("custom", on)} hideLabel label="Accept custom measurements" />
        <span className="text-sm text-forest-deep">Accept custom measurements — buyers enter neck size and drop</span>
      </div>
    </>
  );
}

function PriceTab({ form, set, piece }: { form: Form; set: SetForm; piece: Piece }) {
  const was = piece.price;
  const lower = was > 0 && form.price > 0 && form.price < was;
  return (
    <div className="max-w-xl">
      <label className="block">
        <span className={label}>Price</span>
        <span className="mt-1.5 flex items-center gap-4">
          <input
            inputMode="numeric"
            value={form.price ? naira(form.price) : ""}
            placeholder="₦0"
            onChange={(event) => set("price", Number(event.target.value.replace(/\D/g, "")) || 0)}
            className="w-48 rounded-xl border-2 border-forest/10 bg-white px-4 py-3 text-forest-deep outline-none focus:border-forest-deep"
          />
          {was > 0 && form.price !== was && <span className="text-sm text-forest/60">was {naira(was)}</span>}
        </span>
      </label>
      {form.price > 0 && (
        <dl className="mt-4 space-y-1.5 rounded-2xl border border-forest/10 bg-white p-5 text-sm">
          <div className="flex justify-between">
            <dt className="text-forest/75">Buyer pays</dt>
            <dd className="text-forest-deep">
              {naira(form.price)} <span className="text-forest/50">(about £{Math.round(form.price / NAIRA_PER_GBP)})</span>
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-forest/75">Commission · jewellery 8%</dt>
            <dd className="text-forest-deep">−{naira(form.price - keep(form.price))}</dd>
          </div>
          <div className="mt-2 flex items-baseline justify-between border-t border-forest/10 pt-3">
            <dt className="font-semibold text-forest-deep">You keep</dt>
            <dd className="font-display text-2xl text-forest-deep">{naira(keep(form.price))}</dd>
          </div>
        </dl>
      )}
      {lower && (piece.saves > 0 || piece.openOrders.length > 0) && (
        <p className="mt-4 rounded-2xl border border-moss/40 bg-sage/60 px-5 py-3 text-sm text-forest/80">
          {piece.saves > 0 && (
            <>
              <strong className="font-semibold text-forest-deep">{piece.saves} people saved this piece.</strong> A lower price shows them a &ldquo;price dropped&rdquo; tag.{" "}
            </>
          )}
          {piece.openOrders.length > 0 && `The ${piece.openOrders.length} ${piece.openOrders.length === 1 ? "order" : "orders"} already in progress ${piece.openOrders.length === 1 ? "keeps" : "keep"} the price it was paid at.`}
        </p>
      )}
      {(form.price || was) > 0 && (
        <p className="mt-3 text-sm text-forest/60">
          Similar pieces on FITS sell for {naira(Math.round(((form.price || was) * 0.72) / 1000) * 1000)}–{naira(Math.round(((form.price || was) * 1.3) / 1000) * 1000)}.
        </p>
      )}
    </div>
  );
}
