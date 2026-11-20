"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { useAccount } from "@/components/account/useAccount";
import { useShopper, type Fit, type MeasureField, type MeasureProfile } from "@/components/marketplace/ShopperProvider";
import { AccountFrame, MoneyCard, PageTitle } from "@/components/orders/ParcelPage";
import { listStatus, parcelHref } from "@/components/orders/status";
import { Action, Card, Eyebrow, StarRow, Switch, Toast } from "@/components/orders/ui";
import { useOrders } from "@/components/orders/useOrders";
import {
  FIELDS,
  FITS_LABEL,
  inUnit,
  sanityCheck,
  showValue,
  toCm,
  toOrderMeasurements,
  type FieldInfo,
} from "@/lib/account";

const RELATIONS = ["Partner", "Husband", "Wife", "Mum", "Dad", "Daughter", "Son", "Sister", "Brother", "Friend", "Other"];

function profileLabel(profile: MeasureProfile) {
  if (profile.id === "me") return "Me";
  return profile.relation && profile.relation !== "Other" ? `${profile.relation} — ${profile.name}` : profile.name;
}

function UnitToggle() {
  const { unit, update } = useAccount();
  return (
    <div role="radiogroup" aria-label="Units" className="inline-flex rounded-full border border-forest/15 bg-white p-1">
      {(["cm", "in"] as const).map((value) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={unit === value}
          onClick={() => update((current) => ({ ...current, unit: value }))}
          className={`h-10 rounded-full px-5 font-medium transition-colors ${unit === value ? "bg-forest text-cream" : "text-forest hover:bg-sand/50"}`}
        >
          {value === "cm" ? "cm" : "inches"}
        </button>
      ))}
    </div>
  );
}

// --- Overview -----------------------------------------------------------------------

export function MeasurementsOverview({ who }: { who?: string }) {
  const { ready, profiles, unit, update } = useAccount();
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  if (!ready) {
    return (
      <AccountFrame>
        <div aria-hidden className="grid gap-4 motion-safe:animate-pulse sm:grid-cols-4">
          {Array.from({ length: 8 }, (_, key) => (
            <div key={key} className="h-24 rounded-2xl bg-white/70" />
          ))}
        </div>
      </AccountFrame>
    );
  }

  if (profiles.length === 0) {
    return (
      <AccountFrame>
        <h1 className="font-display text-4xl text-forest sm:text-5xl">My measurements</h1>
        <section className="mt-6 flex flex-col items-center gap-10 rounded-3xl border border-forest/[0.06] bg-white px-8 py-12 sm:flex-row sm:px-14">
          <span className="flex h-52 w-52 shrink-0 items-center justify-center rounded-full bg-sand/70">
            <Figure mark="all" className="h-40" />
          </span>
          <div className="text-center sm:text-left">
            <h2 className="font-display text-3xl text-forest">Save your measurements once</h2>
            <p className="mt-3 text-lg text-forest/70">
              Most pieces on FITS are made to order. With your measurements saved, any made-to-measure piece is two
              taps instead of eight fields — and creators get it right first time.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
              <Action href="/account/measurements/edit?who=me">Add my measurements</Action>
              <Action variant="secondary" href="/account/measurements/new">
                Add someone else&rsquo;s
              </Action>
            </div>
            <p className="mt-4 text-sm text-forest/55">Takes about 5 minutes with a soft tape measure.</p>
          </div>
        </section>
      </AccountFrame>
    );
  }

  const profile = profiles.find((item) => item.id === who) ?? profiles[0];
  const empty = Object.values(profile.values).every((value) => !value);

  function setFit(fit: Fit) {
    update((current) => ({
      ...current,
      profiles: profiles.map((item) => (item.id === profile.id ? { ...item, fit } : item)),
    }));
    setToast(`Saved — creators will make ${profile.id === "me" ? "your" : `${profile.name}'s`} pieces ${FITS_LABEL[fit].toLowerCase()}`);
  }

  return (
    <AccountFrame>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-forest sm:text-5xl">My measurements</h1>
          <p className="mt-2 text-lg text-forest/70">
            Used for made-to-measure orders. A creator only sees them on an order that needs them.
          </p>
        </div>
        <UnitToggle />
      </div>
      <nav aria-label="Whose measurements" className="mt-5 flex flex-wrap gap-2.5">
        {profiles.map((item) => {
          const active = item.id === profile.id;
          return (
            <Link
              key={item.id}
              href={`/account/measurements?who=${item.id}`}
              scroll={false}
              aria-current={active ? "page" : undefined}
              className={`inline-flex h-12 items-center rounded-full px-5 font-medium transition-colors ${
                active ? "bg-forest text-cream" : "border border-forest/20 bg-white/60 text-forest hover:border-forest/50"
              }`}
            >
              {profileLabel(item)}
            </Link>
          );
        })}
        <Link
          href="/account/measurements/new"
          className="inline-flex h-12 items-center rounded-full border-2 border-dashed border-clay/50 px-5 font-medium text-clay hover:border-clay"
        >
          + Add someone
        </Link>
      </nav>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div>
          {empty ? (
            <Card>
              <h2 className="text-xl font-semibold text-forest">
                {profile.invite ? `Waiting for ${profile.name}` : `No measurements for ${profile.name} yet`}
              </h2>
              <p className="mt-2 text-forest/75">
                {profile.invite
                  ? `We sent a link to ${profile.invite.contact} on ${new Date(profile.invite.sentAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}. When ${profile.name} saves, the numbers appear here.`
                  : "Add them now, or send a link so they can fill in their own."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Action href={`/account/measurements/edit?who=${profile.id}`}>Fill them in myself</Action>
                {profile.invite && (
                  <Action variant="secondary" onClick={() => setToast(`Link sent to ${profile.invite!.contact} again`)}>
                    Send the link again
                  </Action>
                )}
              </div>
            </Card>
          ) : (
            <>
              <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {FIELDS.map((field) => (
                  <li key={field.key} className="rounded-2xl border border-forest/[0.06] bg-white px-5 py-4">
                    <p className="text-forest/70">{field.label}</p>
                    <p className="mt-1 whitespace-nowrap font-display text-2xl text-forest 2xl:text-3xl">
                      {showValue(field.key, profile.values[field.key], unit) || <span className="text-forest/30">—</span>}
                    </p>
                  </li>
                ))}
              </ul>
              <Card className="mt-4 flex flex-wrap items-center justify-between gap-4 !py-5">
                <div>
                  <h2 className="text-lg font-semibold text-forest">How do you like things to fit?</h2>
                  <p className="text-forest/65">Creators add ease to your measurements to match</p>
                </div>
                <div role="radiogroup" aria-label="Fit" className="flex gap-2">
                  {(["close", "regular", "relaxed"] as Fit[]).map((fit) => (
                    <button
                      key={fit}
                      type="button"
                      role="radio"
                      aria-checked={profile.fit === fit}
                      onClick={() => setFit(fit)}
                      className={`h-11 rounded-full px-5 font-medium transition-colors ${
                        profile.fit === fit ? "bg-forest text-cream" : "border border-forest/20 text-forest hover:border-forest/50"
                      }`}
                    >
                      {FITS_LABEL[fit]}
                    </button>
                  ))}
                </div>
              </Card>
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
                <Action href={`/account/measurements/edit?who=${profile.id}`}>Edit measurements</Action>
                {profile.updatedAt && (
                  <p className="text-forest/60">
                    Last updated{" "}
                    {new Date(profile.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
        <div className="space-y-5">
          {profile.id === "me" && <UsedOn />}
          <MoneyCard
            eyebrow="New to measuring?"
            title=""
            body="A soft tape measure and a friend is all you need. Each measurement has a short guide when you edit it."
          />
          <Card>
            <h2 className="text-lg font-semibold text-forest">Not sure? Ask the creator</h2>
            <p className="mt-1 text-forest/70">On any order you can leave a gap and the creator will message you.</p>
          </Card>
        </div>
      </div>
      <Toast message={toast} onDone={clearToast} />
    </AccountFrame>
  );
}

/** The orders the buyer's own measurements were used on. */
function UsedOn() {
  const { ready, orders, now, stageOf, updateOf } = useOrders();
  if (!ready) return null;
  const used = orders.flatMap((order) =>
    order.summary.parcels.flatMap((parcel) =>
      parcel.lines
        .filter((item) => item.line.measurements)
        .map((item) => {
          const stage = stageOf(order, parcel.creator.slug);
          return { order, parcel, item, stage, view: { order, parcel, stage, update: updateOf(order, parcel.creator.slug), now } };
        }),
    ),
  );
  if (used.length === 0) return null;
  return (
    <Card>
      <Eyebrow>
        Used on {used.length} {used.length === 1 ? "order" : "orders"}
      </Eyebrow>
      <ul className="mt-4 space-y-4">
        {used.slice(0, 3).map(({ order, parcel, item, stage, view }) => {
          const review = stage.kind === "confirmed" ? view.update.review : undefined;
          return (
            <li key={item.line.key}>
              <Link href={parcelHref(order, parcel)} className="group flex items-center gap-4">
                <span aria-hidden className={`h-20 w-14 shrink-0 rounded-xl ${item.product.tone}`} />
                <span className="min-w-0">
                  <span className="block text-lg font-semibold text-forest group-hover:text-clay-deep">{item.product.name}</span>
                  <span className="block text-sm text-forest/65">
                    {listStatus(view).text.split(" · ")[0]} · {parcel.creator.name}
                  </span>
                  {review?.aspects?.fit ? (
                    <span className="block text-sm text-forest/65">
                      fit rated <StarRow stars={review.aspects.fit} size="text-sm" />
                    </span>
                  ) : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

// --- Editing --------------------------------------------------------------------------

export function EditMeasurements({ who }: { who?: string }) {
  const router = useRouter();
  const shopper = useShopper();
  const { ready, profiles, unit, update } = useAccount();
  const existing = profiles.find((item) => item.id === (who ?? "me"));
  const profile: MeasureProfile = existing ?? { id: who ?? "me", name: "Me", values: {}, fit: "regular" };
  const [values, setValues] = useState<Partial<Record<MeasureField, string>> | null>(null);
  const [focus, setFocus] = useState<FieldInfo>(FIELDS[1]);
  const [kept, setKept] = useState<MeasureField[]>([]);

  if (!ready) return <AccountFrame>{null}</AccountFrame>;

  // What's typed, in the unit on screen; filled from the profile on first render.
  const typed =
    values ??
    Object.fromEntries(FIELDS.map((field) => [field.key, inUnit(field.key, profile.values[field.key], unit)]));
  const suffix = unit === "cm" ? "cm" : "in";

  const warnings = Object.fromEntries(
    FIELDS.map((field) => {
      const cm = toCm(field.key, typed[field.key] ?? "", unit);
      const warning = kept.includes(field.key) ? null : sanityCheck(field, cm, profile.values[field.key]);
      return [field.key, warning];
    }),
  );

  function save(event: React.FormEvent) {
    event.preventDefault();
    const next = Object.fromEntries(
      FIELDS.map((field) => [field.key, toCm(field.key, typed[field.key] ?? "", unit) || undefined]),
    ) as MeasureProfile["values"];
    const saved: MeasureProfile = { ...profile, values: next, updatedAt: new Date().toISOString() };
    update((current) => {
      const list = current.profiles ?? profiles;
      const exists = list.some((item) => item.id === saved.id);
      return { ...current, profiles: exists ? list.map((item) => (item.id === saved.id ? saved : item)) : [...list, saved] };
    });
    // The product page reads the buyer's own measurements from here too.
    if (saved.id === "me") shopper.saveMeasurements(toOrderMeasurements(saved, shopper.measurements?.length ?? ""));
    router.push(`/account/measurements?who=${saved.id}`);
  }

  const title = profile.id === "me" ? "Edit measurements" : `Edit ${profile.name}'s measurements`;
  return (
    <AccountFrame>
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <form onSubmit={save} noValidate>
          <PageTitle
            crumbs={[{ label: "My measurements", href: "/account/measurements" }, { label: `Edit "${profileLabel(profile)}"` }]}
            title={title}
            subtitle="Measure over thin clothing, keeping the tape snug but not tight."
          />
          <div className="mt-6 grid gap-x-5 gap-y-5 sm:grid-cols-2">
            {FIELDS.map((field) => {
              const warning = warnings[field.key];
              const id = `m-${field.key}`;
              return (
                <div key={field.key}>
                  <label htmlFor={id} className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/60">
                    {field.label}
                  </label>
                  <div className="relative mt-2">
                    <input
                      id={id}
                      inputMode={field.key === "shoe" ? "text" : "decimal"}
                      value={typed[field.key] ?? ""}
                      onFocus={() => setFocus(field)}
                      onChange={(event) => {
                        const value = field.key === "shoe" ? event.target.value : event.target.value.replace(/[^\d.]/g, "");
                        setValues({ ...typed, [field.key]: value });
                        setKept((current) => current.filter((key) => key !== field.key));
                      }}
                      placeholder={field.key === "shoe" ? "UK 6" : "—"}
                      aria-describedby={warning ? `${id}-warn` : undefined}
                      className={`h-14 w-full rounded-xl border bg-white px-5 pr-14 text-lg text-forest outline-none focus:border-2 focus:border-forest ${
                        warning ? "border-2 border-clay-soft" : "border-forest/15"
                      }`}
                    />
                    {field.key !== "shoe" && (
                      <span className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-forest/55">{suffix}</span>
                    )}
                  </div>
                  {warning && (
                    <p id={`${id}-warn`} role="alert" className="mt-2 rounded-xl border border-clay-soft/50 bg-clay-wash/60 px-4 py-3 text-sm text-forest">
                      {warning.message}{" "}
                      {warning.suggestion && (
                        <button
                          type="button"
                          onClick={() => setValues({ ...typed, [field.key]: inUnit(field.key, warning.suggestion!, unit) })}
                          className="font-semibold text-clay-deep hover:underline"
                        >
                          Use {inUnit(field.key, warning.suggestion, unit)} {suffix}
                        </button>
                      )}{" "}
                      ·{" "}
                      <button type="button" onClick={() => setKept((current) => [...current, field.key])} className="text-forest/70 hover:text-forest">
                        Keep {typed[field.key]}
                      </button>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <Action type="submit">Save measurements</Action>
            <Action variant="secondary" href={`/account/measurements?who=${profile.id}`}>
              Cancel
            </Action>
          </div>
        </form>
        <Card className="xl:sticky xl:top-6">
          <div className="flex h-72 items-center justify-center rounded-2xl bg-sand/60">
            <Figure mark={focus.guide.mark} className="h-60" />
          </div>
          <h2 className="mt-5 text-xl font-semibold text-forest" aria-live="polite">
            {focus.guide.title}
          </h2>
          <ol className="mt-3 space-y-3">
            {focus.guide.steps.map((step, index) => (
              <li key={step} className="flex gap-3 text-forest/80">
                <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sand text-sm font-semibold text-forest">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </AccountFrame>
  );
}

// --- Adding someone ---------------------------------------------------------------------

export function AddSomeone() {
  const router = useRouter();
  const { ready, profiles, update } = useAccount();
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("Partner");
  const [invite, setInvite] = useState(true);
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  const first = name.trim().split(/\s+/)[0] || "them";
  const contactOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact.trim()) || contact.replace(/\D/g, "").length >= 7;

  if (!ready) return <AccountFrame>{null}</AccountFrame>;

  function add(fillIn: boolean) {
    setTried(true);
    if (!name.trim() || (!fillIn && invite && !contactOk)) return;
    const id = `p-${Date.now().toString(36)}`;
    const profile: MeasureProfile = {
      id,
      name: name.trim().split(/\s+/)[0],
      relation,
      values: {},
      fit: "regular",
      invite: !fillIn && invite ? { contact: contact.trim(), note: note.trim(), sentAt: new Date().toISOString() } : undefined,
    };
    update((current) => ({ ...current, profiles: [...(current.profiles ?? profiles), profile] }));
    router.push(fillIn ? `/account/measurements/edit?who=${id}` : `/account/measurements?who=${id}`);
  }

  const label = "font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/60";
  const input = "mt-2 h-14 w-full rounded-xl border border-forest/15 bg-white px-5 text-lg text-forest outline-none focus:border-2 focus:border-forest";

  return (
    <AccountFrame>
      <PageTitle
        crumbs={[{ label: "My measurements", href: "/account/measurements" }, { label: "Add someone" }]}
        title="Add someone"
        subtitle="Save measurements for a person you order for — or ask them to fill in their own."
      />
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            add(!invite);
          }}
        >
          <Card>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className={label}>Their name</span>
                <input value={name} onChange={(event) => setName(event.target.value)} aria-invalid={tried && !name.trim()} className={input} />
                {tried && !name.trim() && <span className="mt-1.5 block text-sm text-clay-deep">Add their name, so you can tell profiles apart.</span>}
              </label>
              <label className="block">
                <span className={label}>Who are they to you?</span>
                <select value={relation} onChange={(event) => setRelation(event.target.value)} className={input}>
                  {RELATIONS.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl bg-sand/60 px-5 py-4">
              <div>
                <p className="text-lg font-semibold text-forest">Send {first} a link to fill in their own</p>
                <p className="text-sm text-forest/65">They won&rsquo;t see your account or anything else you&rsquo;ve saved</p>
              </div>
              <Switch checked={invite} onChange={setInvite} label="Send a link" hideLabel />
            </div>
            {invite && (
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <label className="block">
                  <span className={label}>Their email or phone</span>
                  <input value={contact} onChange={(event) => setContact(event.target.value)} aria-invalid={tried && !contactOk} className={input} />
                  {tried && !contactOk && <span className="mt-1.5 block text-sm text-clay-deep">Add an email address or a phone number.</span>}
                </label>
                <label className="block">
                  <span className={label}>A note — optional</span>
                  <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="For the agbada — chest and length please" className={input} />
                </label>
              </div>
            )}
          </Card>
          <div className="mt-6 flex flex-wrap gap-3">
            {invite && <Action type="submit">Send the link</Action>}
            <Action variant={invite ? "secondary" : "primary"} onClick={() => add(true)}>
              Fill it in myself
            </Action>
          </div>
        </form>
        <div className="space-y-5">
          <Card>
            <Eyebrow>What {name.trim() ? first : "they"} {name.trim() ? "gets" : "get"}</Eyebrow>
            <p className="mt-3 text-forest/80">
              A short page with the guide for each measurement. When {name.trim() ? first : "they"} {name.trim() ? "saves" : "save"}, the numbers
              appear here under {name.trim() ? `${first}'s` : "their"} name.
            </p>
            <div className="mt-4 flex justify-between border-t border-forest/10 pt-4">
              <span className="text-forest/70">Link expires</span>
              <span className="font-semibold text-forest">In 14 days</span>
            </div>
          </Card>
          <MoneyCard
            eyebrow="Private by default"
            title=""
            body="Profiles are only visible to you. Creators see a profile only when you choose it for an order."
          />
        </div>
      </div>
    </AccountFrame>
  );
}

// --- The figure --------------------------------------------------------------------------

/** A line drawing of a body, with the measurement being taken marked in clay. */
export function Figure({ mark, className = "" }: { mark: FieldInfo["guide"]["mark"] | "all"; className?: string }) {
  const clay = "#C05B28";
  const marks: Record<string, React.ReactNode> = {
    bust: <ellipse cx="60" cy="72" rx="23" ry="4" />,
    waist: <ellipse cx="60" cy="96" rx="17" ry="3.5" />,
    hips: <ellipse cx="60" cy="118" rx="24" ry="4" />,
    shoulder: <line x1="35" y1="52" x2="85" y2="52" />,
    arm: <line x1="36" y1="54" x2="26" y2="118" />,
    leg: <line x1="56" y1="132" x2="54" y2="200" />,
    height: <line x1="100" y1="12" x2="100" y2="204" />,
    foot: <line x1="44" y1="206" x2="56" y2="206" />,
  };
  return (
    <svg viewBox="0 0 120 214" aria-hidden className={className}>
      <g fill="none" stroke="#1E3E33" strokeWidth="1.6" strokeLinejoin="round">
        <circle cx="60" cy="24" r="12" />
        <path d="M54 36v8M66 36v8" />
        <path d="M54 44 C 44 46 36 48 34 54 L 28 118 L 33 119 L 42 70 L 40 96 C 36 108 36 118 37 130 L 47 204 L 57 204 L 59 134 L 61 134 L 63 204 L 73 204 L 83 130 C 84 118 84 108 80 96 L 78 70 L 87 119 L 92 118 L 86 54 C 84 48 76 46 66 44 Z" />
      </g>
      <g fill="none" stroke={clay} strokeWidth="2.4" strokeDasharray="3 3">
        {mark === "all" ? (
          <>
            {marks.bust}
            {marks.waist}
            {marks.hips}
          </>
        ) : (
          marks[mark]
        )}
      </g>
    </svg>
  );
}
