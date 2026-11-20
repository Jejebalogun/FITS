"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { Switch, Toast } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { useStudioOrders } from "@/components/studio/orders/useStudioOrders";
import { useStudio } from "@/components/studio/useStudio";

const TABS = [
  { id: "profile", label: "Shop profile" },
  { id: "shipping", label: "Shipping" },
  { id: "holiday", label: "Holiday mode" },
  { id: "policies", label: "Policies" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const CRAFTS = ["Beadwork, jewellery", "Adire, textiles", "Aso-oke weaving", "Leatherwork", "Basketry", "Tailoring", "Knitwear", "Home and living"];

const label = "font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55";
const field =
  "mt-1.5 w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 text-forest-deep outline-none transition-colors focus:border-forest";

/** /studio/settings: shop profile, shipping, holiday mode and policies, one tab each. */
export default function ShopSettings() {
  const router = useRouter();
  const params = useSearchParams();
  const { ready, user } = useStudio();
  const asked = params.get("tab");
  const tab: TabId = TABS.some((item) => item.id === asked) ? (asked as TabId) : "profile";

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login?next=/studio/settings");
  }, [ready, user, router]);

  return (
    <StudioShell>
      <div className="mx-auto max-w-[78rem]">
        <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Shop settings</h1>
        <div role="tablist" aria-label="Shop settings" className="mt-5 flex gap-7 overflow-x-auto border-b border-forest/15">
          {TABS.map((item) => (
            <Link
              key={item.id}
              role="tab"
              aria-selected={item.id === tab}
              href={item.id === "profile" ? "/studio/settings" : `/studio/settings?tab=${item.id}`}
              scroll={false}
              className={`-mb-px shrink-0 border-b-[3px] pb-3 font-semibold transition-colors ${
                item.id === tab ? "border-clay text-forest-deep" : "border-transparent text-forest/55 hover:text-forest"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <div className="mt-6">
          {!ready ? null : tab === "profile" ? (
            <ProfileTab />
          ) : tab === "holiday" ? (
            <HolidayTab />
          ) : (
            <p className="max-w-2xl rounded-2xl border border-dashed border-forest/20 bg-white/60 p-6 text-forest/70">
              {tab === "shipping"
                ? "Shipping settings — the countries you send to and how long making takes — are waiting on their designs."
                : "Your returns and custom-order policies are waiting on their designs."}
            </p>
          )}
        </div>
      </div>
    </StudioShell>
  );
}

// --- Shop profile ---------------------------------------------------------------

function ProfileTab() {
  const { studio, shop, shortLink, setProfile } = useStudio();
  const [name, setName] = useState(shop?.name ?? "");
  const [slug, setSlug] = useState((shortLink ?? "").replace("fits.ng/", ""));
  const [craft, setCraft] = useState(CRAFTS.includes(shop?.craft ?? "") ? shop!.craft : CRAFTS[0]);
  const [city, setCity] = useState(shop ? `${shop.city}, Nigeria` : "");
  const [story, setStory] = useState(
    shop?.story ||
      "I learned to string coral from my mother, who made wedding sets for brides across Kano. Every piece is still strung by hand in our compound.",
  );
  const [photo, setPhoto] = useState<string | undefined>(studio?.avatar);
  const [banner, setBanner] = useState<string | undefined>("/studio/hands.jpg");
  const [tried, setTried] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const errors = {
    name: name.trim().length < 3 ? "Give your shop a name of at least 3 letters." : null,
    slug: !/^[a-z0-9-]{3,30}$/.test(slug)
      ? "Use 3–30 lowercase letters, numbers or dashes."
      : slug !== (shortLink ?? "").replace("fits.ng/", "") && ["yinka", "fits", "shop", "help"].includes(slug)
        ? "That link is taken. Try adding your city."
        : null,
    city: city.trim() ? null : "Tell buyers where you work.",
  };
  const valid = !errors.name && !errors.slug && !errors.city;
  const original = (shortLink ?? "").replace("fits.ng/", "");

  function save() {
    setTried(true);
    if (!valid) return;
    setProfile({ name: name.trim(), slug, craft, city: city.split(",")[0].trim(), story: story.trim() });
    setToast(slug !== original ? `Saved — your shop is now at fits.ng/${slug}` : "Saved — buyers see the changes now");
  }

  function pick(set: (url: string) => void) {
    return (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) set(URL.createObjectURL(file));
    };
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem]">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="min-w-0"
      >
        <div className="flex flex-col gap-5 sm:flex-row">
          <div>
            <p className={label}>Photo</p>
            <label className="relative mt-1.5 block h-28 w-28 cursor-pointer overflow-hidden rounded-full bg-sage">
              {photo && <Image src={photo} alt="Shop photo" fill sizes="112px" className="object-cover" unoptimized={photo.startsWith("blob:")} />}
              <span className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full bg-forest-deep text-sm text-cream">
                ✎
              </span>
              <input type="file" accept="image/*" onChange={pick(setPhoto)} className="sr-only" aria-label="Change shop photo" />
            </label>
          </div>
          <div className="min-w-0 flex-1">
            <p className={label}>Banner</p>
            <div className="relative mt-1.5 h-28 overflow-hidden rounded-2xl bg-forest">
              {banner && <Image src={banner} alt="" fill sizes="700px" className="object-cover object-[50%_35%]" unoptimized={banner.startsWith("blob:")} />}
              <label className="absolute bottom-3 right-3 cursor-pointer rounded-full bg-white px-4 py-2 text-sm font-semibold text-forest-deep shadow">
                Change
                <input type="file" accept="image/*" onChange={pick(setBanner)} className="sr-only" aria-label="Change banner" />
              </label>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Shop name" error={tried ? errors.name : null}>
            <input value={name} onChange={(event) => setName(event.target.value)} className={field} />
          </Field>
          <Field label="Shop link" error={tried ? errors.slug : null}>
            <div className={`${field} flex items-center gap-0.5 focus-within:border-forest`}>
              <span className="text-forest/55">fits.ng/</span>
              <input
                value={slug}
                onChange={(event) => setSlug(event.target.value.toLowerCase().replace(/\s+/g, "-"))}
                aria-label="Shop link"
                className="min-w-0 flex-1 bg-transparent outline-none"
              />
            </div>
          </Field>
          <Field label="What you make">
            <select value={craft} onChange={(event) => setCraft(event.target.value)} className={field}>
              {CRAFTS.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </Field>
          <Field label="Where you work" error={tried ? errors.city : null}>
            <input value={city} onChange={(event) => setCity(event.target.value)} className={field} />
          </Field>
        </div>

        <Field label="Your story — shown on the Story tab" className="mt-4">
          <textarea value={story} onChange={(event) => setStory(event.target.value)} rows={4} maxLength={600} className={`${field} resize-y`} />
          <span className="mt-1 block text-right text-xs text-forest/50">{story.length}/600</span>
        </Field>

        <div className="mt-4 flex flex-wrap gap-3">
          <button type="submit" className="rounded-full bg-clay px-6 py-3 font-semibold text-cream hover:bg-clay-deep">
            Save changes
          </button>
          {studio && (
            <Link href={studio.link.href} className="rounded-full border border-forest/20 bg-white px-6 py-3 font-semibold text-forest-deep hover:border-forest/50">
              See my shop
            </Link>
          )}
        </div>
      </form>

      <div className="grid content-start gap-5">
        <section className="rounded-2xl border border-forest/10 bg-white p-5">
          <p className={label}>Preview</p>
          <div className="relative mt-3 h-24 overflow-hidden rounded-xl bg-forest">
            {banner && <Image src={banner} alt="" fill sizes="350px" className="object-cover object-[50%_35%]" unoptimized={banner.startsWith("blob:")} />}
          </div>
          <span className="relative -mt-8 ml-4 block h-16 w-16 overflow-hidden rounded-full border-4 border-white bg-sage">
            {photo && <Image src={photo} alt="" fill sizes="64px" className="object-cover" unoptimized={photo.startsWith("blob:")} />}
          </span>
          <p className="mt-2 font-display text-xl text-forest-deep">{name.trim() || "Your shop"}</p>
          <p className="text-sm text-forest/65">
            {craft} · {city || "—"}
          </p>
        </section>
        <section className="rounded-2xl bg-forest p-5 text-cream">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay-soft">Changing your name</p>
          <p className="mt-2 text-cream/85">
            Your verified badge stays. Your old link keeps working for 90 days so shared links don&rsquo;t break.
          </p>
        </section>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </div>
  );
}

function Field({ label: text, error, className = "", children }: { label: string; error?: string | null; className?: string; children: ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className={label}>{text}</span>
      {children}
      {error && (
        <span role="alert" className="mt-1.5 block text-sm text-clay-deep">
          {error}
        </span>
      )}
    </label>
  );
}

// --- Holiday mode -----------------------------------------------------------------

const iso = (date: Date) => date.toISOString().slice(0, 10);
const nice = (value: string, weekday = false) =>
  new Date(`${value}T12:00:00`).toLocaleDateString("en-GB", { weekday: weekday ? "short" : undefined, day: "numeric", month: "short" });

function HolidayTab() {
  const { holiday, setHoliday, stage, setStage, dashboard, name, preorder, setPreorder, orders } = useStudioOrders();
  const stillOpen = orders.filter((order) => order.tab === "making" || order.tab === "ready" || order.tab === "shipped");
  const today = iso(new Date());
  const paused = stage === "paused";
  const [on, setOn] = useState(Boolean(holiday) || paused);
  const [from, setFrom] = useState(holiday?.from ?? iso(new Date(Date.now() + 86400000)));
  const [until, setUntil] = useState(holiday?.until ?? iso(new Date(Date.now() + 14 * 86400000)));
  const [message, setMessage] = useState(holiday?.message ?? "");
  const [toast, setToast] = useState<string | null>(null);

  const placed = dashboard ? dashboard.orders.filter((order) => order.status !== "accept").length : 0;
  const error = !from || !until ? "Pick both dates." : until <= from ? "Back on has to be after the day you pause." : from < today ? "Pick today or a later day." : null;
  const scheduled = Boolean(holiday) && !paused;

  function pause() {
    if (error) return;
    const next = { from, until, message: message.trim() };
    setHoliday(next);
    if (from <= today) {
      setStage("paused");
      setToast(`Paused — back on ${nice(until)}`);
    } else {
      setToast(`Set — your shop pauses on ${nice(from)}`);
    }
  }

  function reopen() {
    setHoliday(undefined);
    if (paused) setStage("open");
    setOn(false);
    setToast(paused ? "Your shop is open again" : "Pause cancelled");
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem]">
      <section className="min-w-0 rounded-2xl border border-forest/10 bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-forest-deep">Pause my shop</h2>
            <p className="mt-1 text-forest/70">Buyers can still see, save and follow — they just can&rsquo;t order until you&rsquo;re back.</p>
          </div>
          <Switch
            checked={on}
            hideLabel
            label="Pause my shop"
            onChange={(next) => {
              if (!next && (holiday || paused)) reopen();
              else setOn(next);
            }}
          />
        </div>

        {paused && (
          <p className="mt-4 rounded-xl bg-forest/[0.06] px-4 py-3 text-sm text-forest-deep">
            Your shop is paused{holiday ? ` until ${nice(holiday.until, true)}` : ""}. Turn the switch off or use Reopen now to take orders again.
          </p>
        )}
        {scheduled && holiday && (
          <p className="mt-4 rounded-xl bg-forest/[0.06] px-4 py-3 text-sm text-forest-deep">
            Pauses on {nice(holiday.from, true)}, back on {nice(holiday.until, true)}.
          </p>
        )}

        {on && (
          <>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className={label}>From</span>
                <input type="date" value={from} min={today} disabled={paused} onChange={(event) => setFrom(event.target.value)} className={field} />
              </label>
              <label className="block">
                <span className={label}>Back on</span>
                <input type="date" value={until} min={from || today} onChange={(event) => setUntil(event.target.value)} className={field} />
              </label>
            </div>
            <label className="mt-4 block">
              <span className={label}>Message for buyers — optional</span>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={3}
                maxLength={160}
                placeholder="At my sister's wedding in Zaria — back on the 20th with new bridal sets!"
                className={`${field} resize-y`}
              />
            </label>
            <div className="mt-4 flex items-center gap-4 rounded-2xl border border-forest/10 px-4 py-3">
              <Switch
                checked={preorder}
                hideLabel
                label="Let people pre-order"
                onChange={(next) => {
                  setPreorder(next);
                  setToast(next ? "Saved — buyers can pre-order while you're away" : "Saved — no orders until you're back");
                }}
              />
              <div>
                <p className="font-medium text-forest-deep">Let people pre-order</p>
                <p className="text-sm text-forest/60">They pay now; the 48 hours start the day you&rsquo;re back</p>
              </div>
            </div>
            {placed > 0 && stillOpen.length === 0 && (
              <p className="mt-4 rounded-xl border border-clay/40 bg-clay-wash/50 px-4 py-3 text-sm text-forest/80">
                <strong className="font-semibold text-forest-deep">
                  {placed} {placed === 1 ? "order is" : "orders are"} already placed.
                </strong>{" "}
                Pausing doesn&rsquo;t change their dates — finish them or send new dates first.
              </p>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm text-clay-deep">
                {error}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={pause}
                disabled={Boolean(error)}
                className="flex-1 rounded-full bg-clay px-6 py-3.5 font-semibold text-cream hover:bg-clay-deep disabled:opacity-60"
              >
                {paused || scheduled ? "Save dates" : from <= today ? "Pause now" : `Pause from ${nice(from)}`}
              </button>
              {(paused || scheduled) && (
                <button type="button" onClick={reopen} className="rounded-full border border-forest/20 px-6 py-3.5 font-semibold text-forest-deep hover:border-forest/50">
                  {paused ? "Reopen now" : "Cancel pause"}
                </button>
              )}
            </div>
          </>
        )}
      </section>

      <div className="grid content-start gap-5">
        {on && stillOpen.length > 0 && (
          <section className="rounded-2xl border border-forest/10 bg-white p-5">
            <h2 className="font-semibold text-forest-deep">Still open while you&rsquo;re away</h2>
            <ul className="mt-2 space-y-1.5 text-sm">
              {stillOpen.map((order) => (
                <li key={order.id} className="flex justify-between gap-3">
                  <Link href={`/studio/orders/${order.id}`} className="truncate text-forest/80 hover:text-forest">
                    {order.pieces[0].name}
                  </Link>
                  <span className={order.tab === "shipped" ? "text-forest/60" : "text-clay"}>{order.tab === "shipped" ? "shipped" : `due ${order.newDate ?? order.dueShort}`}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-forest/55">Finish these or send new dates before you go — pausing doesn&rsquo;t move their dates.</p>
          </section>
        )}
        <section className="rounded-2xl border border-forest/10 bg-white p-5">
          <p className={label}>Buyers will see</p>
          {on ? (
            <>
              <p className="mt-3 rounded-xl bg-sand/70 p-4 text-sm text-forest/80">
                <strong className="font-semibold text-forest-deep">Away until {until ? nice(until) : "…"}.</strong>{" "}
                {message.trim() || `New orders open again when ${name.split(" ")[0] || "the maker"} is back.`}
              </p>
              <span className="mt-3 flex w-full items-center justify-center rounded-full border border-forest/20 px-5 py-2.5 font-semibold text-forest-deep">
                Notify me when back
              </span>
            </>
          ) : (
            <p className="mt-3 text-sm text-forest/70">Your shop as normal — open for orders.</p>
          )}
        </section>
        <section className="rounded-2xl bg-forest p-5 text-cream">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay-soft">Your badge is safe</p>
          <p className="mt-2 text-cream/85">Pausing doesn&rsquo;t count against your response time or on-time rate.</p>
        </section>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </div>
  );
}
