"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type PointerEvent } from "react";

import { Toast } from "@/components/orders/ui";
import { flash } from "@/components/studio/StudioShell";
import { btn, Card, Field, field, label, Note, SaveBar, SettingsFrame, Title, useGate, type SettingsData } from "@/components/studio/settings/parts";
import { useOnline } from "@/lib/use-online";
import { CRAFT_OPTIONS, slugify, TAKEN_LINKS } from "@/data/studio-settings";

/** Reads a chosen photo: its real size, and a smaller copy that fits on the device. */
export function readImage(file: File, max: number): Promise<{ url: string; width: number; height: number }> {
  return new Promise((resolve) => {
    const source = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(source);
      resolve({ url: canvas.toDataURL("image/jpeg", 0.82), width: img.width, height: img.height });
    };
    img.onerror = () => resolve({ url: source, width: 0, height: 0 });
    img.src = source;
  });
}

const blob = (src?: string) => Boolean(src && (src.startsWith("data:") || src.startsWith("blob:")));

function linkProblem(slug: string, current: string) {
  if (slug === current) return null;
  if (!/^[a-z0-9-]{3,30}$/.test(slug)) return "Use 3–30 lowercase letters, numbers or dashes.";
  if (TAKEN_LINKS.includes(slug)) return "taken";
  return null;
}

/** What buyers see: the banner, photo, name and the start of the story. */
function ShopCard({ data, name, story, craft }: { data: SettingsData; name: string; story: string; craft: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-forest/10 bg-white">
      <span className="relative block h-20 bg-forest">
        <Image src={data.banner} alt="" fill sizes="320px" className="object-cover" unoptimized={blob(data.banner)} />
      </span>
      <div className="px-4 pb-4">
        <span className="relative -mt-7 block h-14 w-14 overflow-hidden rounded-full border-[3px] border-white bg-sage">
          {data.photo ? (
            <Image src={data.photo} alt="" fill sizes="56px" className="object-cover" unoptimized={blob(data.photo)} />
          ) : (
            <span className="flex h-full items-center justify-center font-display text-xl text-forest-deep">{name.charAt(0)}</span>
          )}
        </span>
        <p className="mt-2 font-semibold text-forest-deep">
          {name || "Your shop"}
          {data.verified && " ✓"}
        </p>
        <p className="text-xs text-forest/60">
          {craft} · {data.shop?.city ?? ""}, Nigeria · 4.9 ★
        </p>
        <p className="mt-2 line-clamp-2 text-sm text-forest/75">{story || "Your story shows here."}</p>
      </div>
    </div>
  );
}

/** /studio/settings/profile */
export function ProfilePage() {
  const data = useGate();
  if (!data.ready) return <SettingsFrame section="profile">{null}</SettingsFrame>;
  return <ProfileForm data={data} />;
}

function ProfileForm({ data }: { data: SettingsData }) {
  const online = useOnline();
  const current = (data.shortLink ?? "").replace("fits.ng/", "");
  const start = { name: data.shop?.name ?? "", slug: current, story: data.shop?.story || "", city: data.shop?.city ?? "", crafts: data.craftsPending ?? data.crafts };
  const [name, setName] = useState(start.name);
  const [slug, setSlug] = useState(start.slug);
  const [slugTouched, setSlugTouched] = useState(false);
  const [story, setStory] = useState(start.story);
  const [city, setCity] = useState(start.city);
  const [crafts, setCrafts] = useState(start.crafts);
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const problem = linkProblem(slug, current);
  const first = (data.name || name).split(" ")[0].toLowerCase();
  const changed = [
    name.trim() !== start.name && "shop name",
    slug !== start.slug && "link",
    story.trim() !== start.story && "story",
    city.trim() !== start.city && "where you work",
    crafts.join() !== start.crafts.join() && "crafts",
  ].filter(Boolean) as string[];
  const nameError = name.trim().length < 3 ? "Give your shop a name of at least 3 letters." : null;

  function save() {
    if (problem || nameError) return;
    data.setProfile({ name: name.trim(), slug, craft: crafts.join(", ") || "Beadwork", city: city.trim(), story: story.trim() });
    if (slug !== current) data.setOldLink(current);
    if (crafts.join() !== data.crafts.join()) data.setCrafts(crafts, true);
    setToast(
      slug !== current
        ? `Saved — your shop is now at fits.ng/${slug}`
        : crafts.join() !== start.crafts.join()
          ? "Saved — your new crafts are being reviewed"
          : "Saved — buyers see the changes now",
    );
  }

  return (
    <SettingsFrame
      section="profile"
      bar={
        changed.length > 0 ? (
          <SaveBar
            message={problem ? "Fix the shop link to save" : nameError ? "Fix the shop name to save" : `Unsaved changes — ${changed.join(" and ").replace(/ and (?=.* and )/g, ", ")}`}
            onDiscard={() => {
              setName(start.name);
              setSlug(start.slug);
              setSlugTouched(false);
              setStory(start.story);
              setCity(start.city);
              setCrafts(start.crafts);
            }}
            onSave={save}
            disabled={Boolean(problem || nameError)}
          />
        ) : undefined
      }
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_17rem]">
        <div className="min-w-0">
          <Title title="Shop profile" line="This is what buyers see at the top of your shop and next to every piece." />
          {!online && (
            <Note className="mb-4">
              <strong className="font-semibold text-forest-deep">You&rsquo;re offline.</strong> Profile changes are saved on this device and go live when you&rsquo;re back online.
            </Note>
          )}
          <div className="relative h-36 overflow-hidden rounded-2xl bg-forest sm:h-40">
            <Image src={data.banner} alt="Your banner" fill sizes="(min-width: 1280px) 50vw, 100vw" className="object-cover" unoptimized={blob(data.banner)} />
            <Link href="/studio/settings/profile/banner" className="absolute right-3 top-3 rounded-full bg-white px-4 py-2 text-sm font-semibold text-forest-deep shadow hover:bg-cream">
              Change banner
            </Link>
          </div>
          <div className="-mt-10 flex items-end gap-4 pl-5">
            <span className="relative block h-20 w-20 shrink-0 overflow-hidden rounded-full border-4 border-[#F6EFE5] bg-sage sm:h-24 sm:w-24">
              {data.photo ? (
                <Image src={data.photo} alt="Your shop photo" fill sizes="96px" className="object-cover" unoptimized={blob(data.photo)} />
              ) : (
                <span className="flex h-full items-center justify-center font-display text-3xl text-forest-deep">{name.charAt(0)}</span>
              )}
            </span>
            <Link href="/studio/settings/profile/photo" className="pb-2 text-sm font-semibold text-forest-deep hover:text-clay">
              Change photo
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field name="Shop name" error={nameError && name ? nameError : null}>
              <input
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (!slugTouched) setSlug(event.target.value.trim() === start.name ? start.slug : slugify(event.target.value) || start.slug);
                }}
                className={field}
              />
            </Field>
            <Field
              name="Shop link"
              error={
                problem === "taken"
                  ? `That link is taken. Free: fits.ng/${slug}-${first} · fits.ng/${first}-${slug}`
                  : problem
              }
            >
              <span className={`flex items-center rounded-xl border-2 bg-white px-4 py-3 ${problem ? "border-clay" : "border-forest/10 focus-within:border-forest-deep"}`}>
                <span className="text-forest/55">fits.ng/</span>
                <input
                  value={slug}
                  aria-label="Shop link"
                  aria-invalid={Boolean(problem)}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setSlug(event.target.value.toLowerCase().replace(/\s+/g, "-"));
                  }}
                  className="min-w-0 flex-1 bg-transparent text-forest-deep outline-none"
                />
              </span>
            </Field>
          </div>
          {problem === "taken" && (
            <div className="mt-2 flex flex-wrap gap-2">
              {[`${slug}-${first}`, `${first}-${slug}`].map((option) => (
                <button key={option} type="button" onClick={() => (setSlug(option), setSlugTouched(true))} className="rounded-full border border-forest/20 bg-white px-3 py-1 text-sm text-forest-deep hover:border-forest/50">
                  Use fits.ng/{option}
                </button>
              ))}
            </div>
          )}
          <Field name="Your story — shown on your shop" className="mt-4">
            <textarea value={story} rows={3} maxLength={600} onChange={(event) => setStory(event.target.value)} className={`${field} resize-y`} />
          </Field>
          <Field name="Where you work" className="mt-4 sm:max-w-sm">
            <input value={city} onChange={(event) => setCity(event.target.value)} className={field} />
          </Field>
          <p className={`${label} mt-4`}>Crafts — up to 3</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {crafts.map((craft) => (
              <span key={craft} className="inline-flex items-center gap-1.5 rounded-full bg-forest-deep py-1.5 pl-3.5 pr-2 text-sm font-semibold text-cream">
                {craft}
                <button type="button" aria-label={`Remove ${craft}`} onClick={() => setCrafts(crafts.filter((item) => item !== craft))} className="rounded-full px-1 hover:bg-cream/15">
                  ✕
                </button>
              </span>
            ))}
            {crafts.length < 3 && (
              <span className="relative">
                <button type="button" aria-expanded={adding} onClick={() => setAdding((value) => !value)} className="rounded-full border border-dashed border-forest/40 px-3.5 py-1.5 text-sm font-semibold text-forest-deep">
                  + Add a craft
                </button>
                {adding && (
                  <span className="absolute left-0 top-10 z-20 grid w-56 gap-1 rounded-2xl border border-forest/10 bg-white p-2 shadow-xl">
                    {CRAFT_OPTIONS.filter((option) => !crafts.includes(option)).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setCrafts([...crafts, option]);
                          setAdding(false);
                        }}
                        className="rounded-lg px-3 py-1.5 text-left text-sm text-forest-deep hover:bg-forest/[0.05]"
                      >
                        {option}
                      </button>
                    ))}
                  </span>
                )}
              </span>
            )}
          </div>
          <p className="mt-3 inline-block rounded-full border border-dashed border-forest/30 px-4 py-1.5 text-sm text-forest/70">
            {data.craftsPending ? "Your craft change is being reviewed — usually within a day" : "Changing crafts is reviewed — it changes your commission rate"}
          </p>
          {slug !== current && !problem && (
            <Note className="mt-4">
              Your shop link will change. <strong className="font-semibold text-forest-deep">fits.ng/{current}</strong> keeps working for 90 days, then stops — update your Instagram and WhatsApp bio.
            </Note>
          )}
          <p className="mt-5 text-sm">
            <Link href="/studio/settings/profile/link" className="font-semibold text-forest-deep hover:text-clay">
              Change just the link
            </Link>
            {data.oldLink && <span className="text-forest/60"> · fits.ng/{data.oldLink.slug} redirects until {new Date(data.oldLink.until).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>}
          </p>
        </div>
        <aside>
          <p className={label}>How buyers see it</p>
          <div className="mt-2">
            <ShopCard data={data} name={name} story={story} craft={crafts[0] ?? "Your craft"} />
          </div>
        </aside>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </SettingsFrame>
  );
}

/** Drag-and-zoom framing for a chosen photo. */
function useFrame() {
  const [zoom, setZoom] = useState(1.2);
  const [y, setY] = useState(50);
  const [x, setX] = useState(50);
  const drag = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  return {
    zoom,
    setZoom,
    style: { objectPosition: `${x}% ${y}%`, transform: `scale(${zoom})` },
    handlers: {
      onPointerDown: (event: PointerEvent) => {
        (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, startX: x, startY: y };
      },
      onPointerMove: (event: PointerEvent) => {
        if (!drag.current) return;
        setX(Math.max(0, Math.min(100, drag.current.startX - (event.clientX - drag.current.x) / 4)));
        setY(Math.max(0, Math.min(100, drag.current.startY - (event.clientY - drag.current.y) / 3)));
      },
      onPointerUp: () => (drag.current = null),
    },
  };
}

function Zoom({ frame }: { frame: ReturnType<typeof useFrame> }) {
  return (
    <label className="mt-3 flex items-center gap-3 text-forest/60">
      <span aria-hidden>−</span>
      <input type="range" min={1} max={2} step={0.05} value={frame.zoom} onChange={(event) => frame.setZoom(Number(event.target.value))} aria-label="Zoom" className="flex-1 accent-[#1E3E33]" />
      <span aria-hidden>+</span>
    </label>
  );
}

/** /studio/settings/profile/banner */
export function BannerPage() {
  const data = useGate();
  const router = useRouter();
  const params = useSearchParams();
  const [chosen, setChosen] = useState<{ url: string; width: number; height: number } | null>(null);
  const [tooSmall, setTooSmall] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const frame = useFrame();
  useEffect(() => {
    if (params.get("demo") === "small") {
      setChosen({ url: "/studio/waist-beads.jpg", width: 640, height: 480 });
      setTooSmall(true);
    }
  }, [params]);
  const src = chosen?.url ?? data.banner;

  async function pick(file?: File) {
    if (!file) return;
    const read = await readImage(file, 1800);
    setChosen(read);
    setTooSmall(read.width > 0 && (read.width < 1600 || read.height < 400));
  }

  return (
    <SettingsFrame section="profile">
      <Title title="Change your banner" line="The wide photo across the top of your shop. Your work, a workbench or the market you buy from all work well." />
      <input ref={input} type="file" accept="image/jpeg,image/png,image/heic" className="sr-only" aria-label="Choose a banner photo" onChange={(event) => pick(event.target.files?.[0])} />
      {tooSmall && chosen ? (
        <>
          <div className="max-w-2xl rounded-2xl border-2 border-dashed border-clay/70 bg-clay-wash/40 px-6 py-8 text-center">
            <span className="relative mx-auto block h-20 w-28 overflow-hidden rounded-lg">
              <Image src={chosen.url} alt="" fill sizes="112px" className="object-cover" unoptimized={blob(chosen.url)} />
            </span>
            <p className="mt-3 font-semibold text-clay-deep">This photo is too small for a banner</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-forest/75">
              It&rsquo;s {chosen.width} × {chosen.height} pixels. Banners need at least 1600 × 400, or they look blurry on big screens. Phone photos are usually fine — this one may have been sent through WhatsApp, which shrinks it.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => input.current?.click()} className={btn.primary}>
                Choose another photo
              </button>
              <button type="button" onClick={() => setTooSmall(false)} className={btn.ghost}>
                Use it anyway
              </button>
            </div>
          </div>
          <Note className="mt-4 max-w-2xl">Your current banner stays up until you save a new one. Files can be JPG, PNG or HEIC, up to 15 MB.</Note>
        </>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_15rem]">
          <div className="min-w-0">
            <div className="relative aspect-[2/1] cursor-grab touch-none overflow-hidden rounded-2xl bg-forest-deep active:cursor-grabbing" {...frame.handlers}>
              <Image src={src} alt="Banner being framed" fill sizes="(min-width: 1280px) 50vw, 100vw" draggable={false} className="select-none object-cover" style={frame.style} unoptimized={blob(src)} />
              <span aria-hidden className="pointer-events-none absolute inset-x-[5%] top-[28%] h-[44%] rounded-xl ring-[999px] ring-black/45" />
            </div>
            <Zoom frame={frame} />
            <p className="mt-1 text-sm text-forest/60">Drag to move it · at least 1600 × 400 pixels</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  data.setBanner(src);
                  flash("Banner updated — it's live on your shop");
                  router.push("/studio/settings/profile");
                }}
                className={btn.primary}
              >
                Save banner
              </button>
              <button type="button" onClick={() => input.current?.click()} className={btn.ghost}>
                Choose another photo
              </button>
              <Link href="/studio/settings/profile" className={btn.ghost}>
                Cancel
              </Link>
            </div>
          </div>
          <aside className="space-y-4">
            <div>
              <p className={label}>On a computer</p>
              <span className="relative mt-2 block h-16 overflow-hidden rounded-xl bg-forest">
                <Image src={src} alt="" fill sizes="240px" className="object-cover" style={frame.style} unoptimized={blob(src)} />
              </span>
            </div>
            <div>
              <p className={label}>On a phone</p>
              <span className="mt-2 block w-36 overflow-hidden rounded-2xl border-4 border-forest-deep bg-white">
                <span className="relative block h-12 bg-forest">
                  <Image src={src} alt="" fill sizes="144px" className="object-cover" style={frame.style} unoptimized={blob(src)} />
                </span>
                <span className="block px-2 pb-3">
                  <span className="relative -mt-4 block h-8 w-8 overflow-hidden rounded-full border-2 border-white bg-sage">
                    {data.photo && <Image src={data.photo} alt="" fill sizes="32px" className="object-cover" unoptimized={blob(data.photo)} />}
                  </span>
                  <span className="mt-1.5 block h-1.5 w-20 rounded bg-forest/15" />
                  <span className="mt-1 block h-1.5 w-14 rounded bg-forest/10" />
                </span>
              </span>
            </div>
          </aside>
        </div>
      )}
    </SettingsFrame>
  );
}

/** /studio/settings/profile/photo */
export function PhotoPage() {
  const data = useGate();
  const router = useRouter();
  const [chosen, setChosen] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const frame = useFrame();
  const src = chosen ?? data.photo;
  const name = data.shop?.name ?? "Your shop";
  return (
    <SettingsFrame section="profile">
      <Title title="Change your shop photo" line="Shown on your shop, next to every piece and in messages. A clear photo of you builds more trust than a logo." />
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Choose a shop photo"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (file) setChosen((await readImage(file, 500)).url);
        }}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,24rem)_1fr]">
        <div>
          <div className="relative aspect-square cursor-grab touch-none overflow-hidden rounded-2xl bg-forest-deep" {...frame.handlers}>
            {src ? (
              <Image src={src} alt="Photo being framed" fill sizes="384px" draggable={false} className="select-none object-cover" style={frame.style} unoptimized={blob(src)} />
            ) : (
              <button type="button" onClick={() => input.current?.click()} className="flex h-full w-full items-center justify-center text-cream">
                Choose a photo
              </button>
            )}
            <span aria-hidden className="pointer-events-none absolute inset-[6%] rounded-full ring-[999px] ring-black/45" />
          </div>
          <Zoom frame={frame} />
        </div>
        <div>
          <p className={label}>How it looks</p>
          <div className="mt-2 flex items-center gap-4">
            {[84, 48, 28].map((size) => (
              <span key={size} className="relative block shrink-0 overflow-hidden rounded-full bg-sage" style={{ width: size, height: size }}>
                {src && <Image src={src} alt="" fill sizes="84px" className="object-cover" style={frame.style} unoptimized={blob(src)} />}
              </span>
            ))}
          </div>
          <Card className="mt-4 flex items-center gap-3 !p-4">
            <span className="relative block h-10 w-10 shrink-0 overflow-hidden rounded-full bg-sage">
              {src && <Image src={src} alt="" fill sizes="40px" className="object-cover" unoptimized={blob(src)} />}
            </span>
            <span>
              <span className="block font-semibold text-forest-deep">
                {name}
                {data.verified && " ✓"}
              </span>
              <span className="block text-xs text-forest/60">{data.shop?.city}, Nigeria · 4.9 ★</span>
            </span>
          </Card>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={!src}
              onClick={() => {
                data.setPhoto(src ?? null);
                flash("Shop photo updated");
                router.push("/studio/settings/profile");
              }}
              className={btn.primary}
            >
              Save photo
            </button>
            <button type="button" onClick={() => input.current?.click()} className={btn.ghost}>
              Choose another photo
            </button>
            {data.photo && (
              <button
                type="button"
                onClick={() => {
                  data.setPhoto(null);
                  flash("Photo removed — buyers see your first initial");
                  router.push("/studio/settings/profile");
                }}
                className={btn.ghost}
              >
                Remove photo
              </button>
            )}
          </div>
        </div>
      </div>
    </SettingsFrame>
  );
}

/** /studio/settings/profile/link */
export function LinkPage() {
  const data = useGate();
  const router = useRouter();
  const current = (data.shortLink ?? "").replace("fits.ng/", "");
  const [slug, setSlug] = useState("");
  const problem = slug ? linkProblem(slug, current) : null;
  const same = slug === current;
  const until = new Date(Date.now() + 90 * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return (
    <SettingsFrame section="profile">
      <Title title="Change your shop link" line="The address you share on WhatsApp and Instagram. You can change it twice a year." />
      <form
        className="max-w-2xl"
        onSubmit={(event) => {
          event.preventDefault();
          if (!slug || problem || same || !data.shop) return;
          data.setProfile({ name: data.shop.name, slug, craft: data.shop.craft, city: data.shop.city, story: data.shop.story });
          data.setOldLink(current);
          flash(`Your shop is now at fits.ng/${slug}`);
          router.push("/studio/settings/profile");
        }}
      >
        <Field name="Your link" error={problem === "taken" ? "That link is taken — try adding your name or city." : problem}>
          <span className={`flex items-center rounded-xl border-2 bg-white px-4 py-3 ${problem ? "border-clay" : "border-forest/10 focus-within:border-forest-deep"}`}>
            <span className="text-forest/55">fits.ng/&nbsp;</span>
            <input
              value={slug}
              autoFocus
              placeholder={current}
              aria-label="Your link"
              onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/\s+/g, "-"))}
              className="min-w-0 flex-1 bg-transparent font-semibold text-forest-deep outline-none placeholder:font-normal"
            />
            {slug && !problem && !same && <span className="text-sm text-forest-deep">✓ Available</span>}
          </span>
        </Field>
        {slug && !problem && !same && (
          <>
            <Card className="mt-4">
              <div className="flex justify-between gap-4 py-1 text-sm">
                <span className="text-forest/70">New link</span>
                <span className="font-semibold text-forest-deep">fits.ng/{slug}</span>
              </div>
              <div className="flex justify-between gap-4 py-1 text-sm">
                <span className="text-forest/70">Old link</span>
                <span className="text-right text-forest-deep">
                  fits.ng/{current} — redirects until {until}
                </span>
              </div>
            </Card>
            <Note className="mt-4">Update it in your Instagram bio and WhatsApp catalogue. Anyone using the old link will still land on your shop for 90 days.</Note>
          </>
        )}
        <div className="mt-4 flex gap-3">
          <button type="submit" disabled={!slug || Boolean(problem) || same} className={btn.primary}>
            Change link
          </button>
          <Link href="/studio/settings/profile" className={btn.ghost}>
            Cancel
          </Link>
        </div>
      </form>
    </SettingsFrame>
  );
}
