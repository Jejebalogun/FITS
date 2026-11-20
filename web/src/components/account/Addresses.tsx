"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import { useAccount } from "@/components/account/useAccount";
import { useMarket } from "@/components/marketplace/MarketProvider";
import { useShopper } from "@/components/marketplace/ShopperProvider";
import { AccountFrame, PageTitle } from "@/components/orders/ParcelPage";
import { Action, Card, Switch, Toast } from "@/components/orders/ui";
import { getMarket, markets, type MarketCode } from "@/data/markets";
import {
  lookupPostcode,
  postcodeRules,
  tidyPostcode,
  validateAddress,
  type Address,
  type AddressDraft,
  type AddressErrors,
} from "@/lib/checkout";

const PHONE_HINT: Record<MarketCode, string> = {
  GB: "+44 7700 900412",
  NG: "+234 803 123 4567",
  GH: "+233 24 123 4567",
  US: "+1 212 555 0142",
  CA: "+1 416 555 0142",
};

export function AddressBook() {
  const shopper = useShopper();
  const { ready } = useAccount();
  const { setMarket } = useMarket();
  const router = useRouter();
  const [confirming, setConfirming] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  if (!ready) {
    return (
      <AccountFrame>
        <div aria-hidden className="grid gap-5 motion-safe:animate-pulse md:grid-cols-2">
          <div className="h-56 rounded-3xl bg-white/70" />
          <div className="h-56 rounded-3xl bg-white/70" />
        </div>
      </AccountFrame>
    );
  }

  function makeDefault(address: Address) {
    shopper.saveAddress({ ...address, isDefault: true });
    // The default sets prices and dates, so the ship-to country follows it.
    setMarket(address.country);
    setToast({ text: `${address.label} is now your default — prices shown for ${getMarket(address.country).placeName}` });
  }

  function remove(address: Address) {
    shopper.removeAddress(address.id);
    setConfirming(null);
    setToast({ text: `${address.label} removed`, undo: () => shopper.saveAddress(address) });
  }

  const addresses = [...shopper.addresses].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));

  return (
    <AccountFrame>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-forest sm:text-5xl">Delivery addresses</h1>
          <p className="mt-2 text-lg text-forest/70">Your default is used for prices and delivery dates across FITS.</p>
        </div>
        <Action href="/account/addresses/new">+ Add an address</Action>
      </div>
      <ul className="mt-6 grid gap-5 md:grid-cols-2">
        {addresses.map((address) => (
          <li key={address.id}>
            <Card className="flex h-full flex-col">
              <div className="flex items-start justify-between gap-3">
                <h2 className="flex flex-wrap items-center gap-2.5 font-display text-xl text-forest">
                  {address.label}
                  {address.isDefault && (
                    <span className="rounded-full bg-sage px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest">
                      Default
                    </span>
                  )}
                </h2>
                <span role="img" aria-label={getMarket(address.country).country} className="text-xl">
                  {getMarket(address.country).flag}
                </span>
              </div>
              <address className="mt-3 flex-1 not-italic leading-relaxed text-forest/85">
                {address.name}
                <br />
                {[address.flat, address.street].filter(Boolean).join(", ")}
                <br />
                {address.town}
                {address.postcode && ` ${address.postcode}`} · {getMarket(address.country).country}
                <br />
                {address.phone}
                {address.note && (
                  <>
                    <br />
                    <span className="text-forest/60">{address.note}</span>
                  </>
                )}
              </address>
              {confirming === address.id ? (
                <div className="mt-5 rounded-2xl border border-clay/40 bg-clay-wash/30 p-4">
                  <p className="font-semibold text-forest">Remove {address.label}?</p>
                  <p className="text-sm text-forest/70">Orders already on their way keep the address they were placed with.</p>
                  <div className="mt-3 flex gap-3">
                    <button type="button" onClick={() => remove(address)} className="h-10 rounded-full bg-clay px-5 font-semibold text-cream hover:bg-clay-deep">
                      Remove
                    </button>
                    <button type="button" onClick={() => setConfirming(null)} className="h-10 rounded-full border border-forest/20 px-5 font-semibold text-forest">
                      Keep it
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-5 flex gap-6 border-t border-forest/10 pt-4 font-medium">
                  <button type="button" onClick={() => router.push(`/account/addresses/edit?id=${address.id}`)} className="text-forest hover:text-clay-deep">
                    Edit<span className="sr-only"> {address.label}</span>
                  </button>
                  {!address.isDefault && (
                    <button type="button" onClick={() => makeDefault(address)} className="text-forest hover:text-clay-deep">
                      Make default
                    </button>
                  )}
                  <button type="button" onClick={() => setConfirming(address.id)} className="text-forest/55 hover:text-forest">
                    Remove<span className="sr-only"> {address.label}</span>
                  </button>
                </div>
              )}
            </Card>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => router.push("/account/addresses/new")}
            className="flex h-full min-h-[14rem] w-full flex-col items-center justify-center gap-1 rounded-3xl border-2 border-dashed border-forest/20 text-center transition-colors hover:border-forest/40"
          >
            <span aria-hidden className="text-3xl text-clay">
              +
            </span>
            <span className="text-lg font-semibold text-clay">Add an address</span>
            <span className="text-forest/60">
              {addresses.length ? "Sending a gift abroad? Add theirs." : "Where should your pieces go?"}
            </span>
          </button>
        </li>
      </ul>
      <Toast message={toast?.text ?? null} onDone={clearToast} tick={!toast?.undo} action={toast?.undo ? { label: "Undo", onClick: toast.undo } : undefined} />
    </AccountFrame>
  );
}

// --- Adding and editing ---------------------------------------------------------------------

export function AddressEditor({ id }: { id?: string }) {
  const router = useRouter();
  const shopper = useShopper();
  const { ready } = useAccount();
  const { market, setMarket } = useMarket();
  const existing = shopper.addresses.find((item) => item.id === id);

  if (!ready) return <AccountFrame>{null}</AccountFrame>;
  return (
    <AccountFrame>
      <EditorForm
        key={existing?.id ?? "new"}
        existing={existing}
        fallbackCountry={market.code}
        first={shopper.addresses.length === 0}
        onSave={(address) => {
          shopper.saveAddress(address);
          if (address.isDefault) setMarket(address.country);
          router.push("/account/addresses");
        }}
        onDelete={
          existing
            ? () => {
                shopper.removeAddress(existing.id);
                router.push("/account/addresses");
              }
            : undefined
        }
      />
    </AccountFrame>
  );
}

function EditorForm({
  existing,
  fallbackCountry,
  first,
  onSave,
  onDelete,
}: {
  existing?: Address;
  fallbackCountry: MarketCode;
  first: boolean;
  onSave: (address: Address) => void;
  onDelete?: () => void;
}) {
  const [draft, setDraft] = useState<AddressDraft>({
    label: existing?.label ?? "",
    name: existing?.name ?? "",
    phone: existing?.phone ?? "",
    country: existing?.country ?? fallbackCountry,
    postcode: existing?.postcode ?? "",
    street: existing?.street ?? "",
    flat: existing?.flat ?? "",
    town: existing?.town ?? "",
  });
  const [note, setNote] = useState(existing?.note ?? "");
  const [isDefault, setIsDefault] = useState(existing?.isDefault ?? first);
  const [picking, setPicking] = useState(false);
  const [manual, setManual] = useState(Boolean(existing?.street));
  const [tried, setTried] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const rule = postcodeRules[draft.country];
  const errors = validateAddress(draft);
  const shown = (field: keyof AddressErrors) => (tried ? errors[field] : undefined);
  const matches = draft.country === "GB" && picking && !errors.postcode ? lookupPostcode(draft.postcode) : [];
  const set = (field: keyof AddressDraft, value: string) => setDraft((current) => ({ ...current, [field]: value }));

  const label = "font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/60";
  const input = (bad?: string) =>
    `mt-2 h-14 w-full rounded-xl border bg-white px-5 text-lg text-forest outline-none focus:border-2 focus:border-forest ${
      bad ? "border-2 border-clay" : "border-forest/15"
    }`;
  const error = (message?: string) => message && <span className="mt-1.5 block text-sm text-clay-deep">{message}</span>;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setTried(true);
    if (Object.keys(errors).length) {
      setManual(true);
      return;
    }
    onSave({
      ...draft,
      id: existing?.id ?? `addr-${Date.now().toString(36)}`,
      label: draft.label.trim() || (first ? "Home" : draft.town.split(",")[0] || "Address"),
      postcode: tidyPostcode(draft.postcode, draft.country),
      isDefault,
      note: note.trim() || undefined,
    });
  }

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <form onSubmit={submit} noValidate>
        <PageTitle
          crumbs={[
            { label: "Delivery addresses", href: "/account/addresses" },
            { label: existing ? `Edit "${existing.label}"` : "Add an address" },
          ]}
          title={existing ? "Edit address" : "Add an address"}
        />
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={label}>Label</span>
            <input value={draft.label} onChange={(event) => set("label", event.target.value)} placeholder="Home, Work, Mum in Lagos" maxLength={30} className={input()} />
          </label>
          <label className="block">
            <span className={label}>Country</span>
            <select
              value={draft.country}
              onChange={(event) => {
                setDraft((current) => ({ ...current, country: event.target.value as MarketCode, postcode: "" }));
                setManual(event.target.value !== "GB");
              }}
              className={input()}
            >
              {markets.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.flag} {item.country}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={label}>Full name</span>
            <input value={draft.name} onChange={(event) => set("name", event.target.value)} autoComplete="name" className={input(shown("name"))} />
            {error(shown("name"))}
          </label>
          <label className="block">
            <span className={label}>Phone</span>
            <input
              value={draft.phone}
              onChange={(event) => set("phone", event.target.value)}
              inputMode="tel"
              autoComplete="tel"
              placeholder={PHONE_HINT[draft.country]}
              className={input(shown("phone"))}
            />
            {error(shown("phone"))}
          </label>
        </div>

        <div className="mt-5">
          <label className="block">
            <span className={label}>{rule.required ? rule.label : `${rule.label} — optional`}</span>
            <input
              value={draft.postcode}
              onChange={(event) => {
                set("postcode", event.target.value.toUpperCase());
                setPicking(true);
              }}
              placeholder={rule.example}
              autoComplete="postal-code"
              className={input(shown("postcode"))}
            />
            {error(shown("postcode"))}
          </label>
          {matches.length > 0 && (
            <ul aria-label="Addresses at this postcode" className="mt-2 overflow-hidden rounded-xl border border-forest/10 bg-white">
              {matches.map((match) => (
                <li key={`${match.flat}${match.street}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft((current) => ({
                        ...current,
                        street: match.street,
                        flat: match.flat ?? "",
                        town: match.town,
                        postcode: tidyPostcode(current.postcode, "GB"),
                      }));
                      setPicking(false);
                      setManual(true);
                    }}
                    className="block w-full px-5 py-3.5 text-left text-forest hover:bg-cream"
                  >
                    {[match.flat, match.street, match.town].filter(Boolean).join(", ")}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setPicking(false);
                    setManual(true);
                  }}
                  className="block w-full px-5 py-3.5 text-left font-medium text-clay hover:bg-cream"
                >
                  Type the address myself
                </button>
              </li>
            </ul>
          )}
        </div>

        {(manual || draft.country !== "GB") && (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className={label}>Street address</span>
              <input value={draft.street} onChange={(event) => set("street", event.target.value)} autoComplete="address-line1" className={input(shown("street"))} />
              {error(shown("street"))}
            </label>
            <label className="block">
              <span className={label}>Flat, floor or building — optional</span>
              <input value={draft.flat} onChange={(event) => set("flat", event.target.value)} autoComplete="address-line2" className={input()} />
            </label>
            <label className="block">
              <span className={label}>Town or city</span>
              <input value={draft.town} onChange={(event) => set("town", event.target.value)} autoComplete="address-level2" className={input(shown("town"))} />
              {error(shown("town"))}
            </label>
          </div>
        )}
        {draft.country === "GB" && !manual && !matches.length && (
          <button type="button" onClick={() => setManual(true)} className="mt-3 font-medium text-clay hover:text-clay-deep">
            Type the address myself
          </button>
        )}

        <label className="mt-5 block">
          <span className={label}>Note for the courier — optional</span>
          <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={120} placeholder="Reception closes 6pm" className={input()} />
        </label>

        <div className="mt-7 flex flex-wrap gap-3">
          <Action type="submit">{existing ? "Save changes" : "Save address"}</Action>
          <Action variant="secondary" href="/account/addresses">
            Cancel
          </Action>
        </div>
      </form>

      <Card className="xl:mt-16">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-forest">Make this my default</h2>
            <p className="mt-1 text-forest/65">
              Prices and delivery dates across FITS use {getMarket(draft.country).placeName}.
            </p>
          </div>
          <Switch checked={isDefault} onChange={setIsDefault} disabled={existing?.isDefault} label="Make this my default" hideLabel />
        </div>
        {existing?.isDefault && <p className="mt-2 text-sm text-forest/55">Make another address the default to change this.</p>}
        <p className="mt-4 border-t border-forest/10 pt-4 text-forest/65">
          Orders already on their way keep the address they were placed with.
        </p>
        {onDelete &&
          (deleting ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="text-forest">Delete {existing?.label}?</span>
              <button type="button" onClick={onDelete} className="font-semibold text-clay-deep hover:underline">
                Yes, delete
              </button>
              <button type="button" onClick={() => setDeleting(false)} className="text-forest/60 hover:text-forest">
                Keep it
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setDeleting(true)} className="mt-3 font-medium text-clay hover:text-clay-deep">
              Delete this address
            </button>
          ))}
      </Card>
    </div>
  );
}
