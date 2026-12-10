"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Switch, Toast } from "@/components/orders/ui";
import { flash } from "@/components/studio/StudioShell";
import { btn, Card, Field, field, label, Note, SettingsFrame, Title, useGate } from "@/components/studio/settings/parts";
import { ASKED_FOR, COUNTRIES, countryOf, type Country, type PickupAddress } from "@/data/studio-settings";

const STATES = ["Abia", "Abuja (FCT)", "Adamawa", "Anambra", "Bauchi", "Delta", "Edo", "Enugu", "Imo", "Kaduna", "Kano", "Katsina", "Kwara", "Lagos", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto"];

const routeLine = (country: Country) =>
  country.courier ? `${country.courier === "GIG Logistics" ? "GIG Logistics" : "DHL"} · ${country.days}${country.duty ? " · duty prepaid" : ""}` : "Not available yet — no courier route";

/** /studio/settings/shipping */
export function ShippingPage() {
  const data = useGate();
  const [asking, setAsking] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const { address, shipsTo, seed, openOrders } = data;
  const shown = [...shipsTo, ...seed.suggested.filter((code) => !shipsTo.includes(code))];
  const openIn = (code: string) => openOrders.filter((order) => order.buyer.country === countryOf(code)?.name);
  const asked = asking ? countryOf(asking) : undefined;
  const askedOpen = asking ? openIn(asking) : [];

  function turnOff(code: string) {
    const before = shipsTo;
    data.setShipsTo(shipsTo.filter((item) => item !== code));
    setAsking(null);
    setToast({ text: `${countryOf(code)?.name} turned off`, undo: () => data.setShipsTo(before) });
  }

  return (
    <SettingsFrame section="shipping">
      {asked && (
        <div role="alertdialog" aria-label={`Stop selling to ${asked.name}?`} className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl bg-forest-deep px-5 py-4 text-cream">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Stop selling to {asked.code === "US" || asked.code === "GB" || asked.code === "NL" ? "the " : ""}{asked.name}?</p>
            <p className="text-sm text-cream/75">
              Buyers there won&rsquo;t be able to order. Your {askedOpen.length} open {askedOpen.length === 1 ? "order" : "orders"} to {askedOpen.map((order) => order.buyer.city).join(" and ")} still{" "}
              {askedOpen.length === 1 ? "ships" : "ship"} as normal.
            </p>
          </div>
          <button type="button" onClick={() => turnOff(asked.code)} className={`${btn.primary} !py-2.5`}>
            Turn off
          </button>
          <button type="button" onClick={() => setAsking(null)} className="rounded-full border border-cream/40 px-5 py-2.5 font-semibold text-cream hover:border-cream">
            Keep it on
          </button>
        </div>
      )}
      <Title title="Pickup and shipping" line="Where couriers collect from, and the countries you ship to. FITS books and pays the courier." />
      {data.ready && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_22rem]">
          <div className="grid min-w-0 content-start gap-4">
            <Card>
              <p className={label}>Pickup address — only couriers see this</p>
              <p className="mt-2 text-lg font-semibold leading-snug text-forest-deep">
                {address.street}, {address.area}
                <br />
                {address.state}, Nigeria
              </p>
              {address.landmark && <p className="text-sm text-forest/70">{address.landmark}</p>}
              <p className="mt-1 text-sm text-forest/70">Collection 10am–2pm or 2pm–6pm, Monday to Saturday</p>
              <Link href="/studio/settings/shipping/address" className="mt-3 inline-block font-semibold text-forest-deep hover:text-clay">
                Change address
              </Link>
            </Card>
            <Card>
              <p className={label}>Packing time</p>
              <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Packing time">
                {(["Same day", "1 day", "2 days"] as const).map((text, index) => (
                  <button
                    key={text}
                    type="button"
                    role="radio"
                    aria-checked={data.packing === index}
                    onClick={() => {
                      data.setPacking(index as 0 | 1 | 2);
                      setToast({ text: `Packing time saved — ${text.toLowerCase()}` });
                    }}
                    className={`rounded-xl px-3 py-3 font-semibold ${data.packing === index ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest-deep hover:border-forest/50"}`}
                  >
                    {text}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-sm text-forest/65">For ready-to-ship pieces: how long before the courier can collect.</p>
            </Card>
          </div>
          <Card className="self-start !p-0">
            <div className="flex items-center justify-between px-5 pb-1 pt-4">
              <p className={label}>Ships to</p>
              <Link href="/studio/settings/shipping/countries" className="text-sm font-semibold text-clay hover:text-clay-deep">
                + Add countries
              </Link>
            </div>
            <ul className="divide-y divide-forest/10">
              {shown.map((code) => {
                const country = countryOf(code);
                if (!country) return null;
                const on = shipsTo.includes(code);
                const open = openIn(code);
                return (
                  <li key={code} className="flex items-center gap-3 px-5 py-3">
                    <span aria-hidden className="text-lg">
                      {country.flag}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-forest-deep">{country.name}</span>
                      <span className={`block text-xs ${!on && open.length ? "text-clay-deep" : "text-forest/60"}`}>
                        {on ? routeLine(country) : open.length ? `${open.length} open ${open.length === 1 ? "order ships" : "orders ship"} here` : `Turn on to sell to ${country.name}`}
                      </span>
                    </span>
                    <Switch
                      hideLabel
                      label={`Ship to ${country.name}`}
                      checked={on && asking !== code}
                      disabled={code === "NG"}
                      onChange={(next) => {
                        if (next) {
                          data.setShipsTo([...shipsTo, code], [code]);
                          setToast({ text: `${country.name} added — buyers there can order now` });
                        } else if (open.length) setAsking(code);
                        else turnOff(code);
                      }}
                    />
                  </li>
                );
              })}
            </ul>
            <p className="border-t border-forest/10 px-5 py-3 text-xs text-forest/60">Nigeria is always on — every shop ships at home.</p>
          </Card>
        </div>
      )}
      <Toast message={toast?.text ?? null} onDone={() => setToast(null)} action={toast?.undo ? { label: "Undo", onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />
    </SettingsFrame>
  );
}

/** /studio/settings/shipping/countries */
export function CountriesPage() {
  const data = useGate();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const { shipsTo } = data;
  const needle = query.trim().toLowerCase();
  const list = COUNTRIES.filter((country) => !shipsTo.includes(country.code) && (!needle || country.name.toLowerCase().includes(needle) || country.code.toLowerCase() === needle));
  const toggle = (code: string) => setPicked((current) => (current.includes(code) ? current.filter((item) => item !== code) : [...current, code]));

  function add() {
    if (!picked.length) return;
    data.setShipsTo([...shipsTo, ...picked], picked);
    const names = picked.map((code) => countryOf(code)?.name ?? code);
    flash(`${names.length === 1 ? names[0] : `${names.length} countries`} added — buyers there can order now`);
    router.push("/studio/settings/shipping");
  }

  return (
    <SettingsFrame section="shipping">
      <Title title="Add countries you ship to" line="FITS books the courier and the buyer pays for delivery and import duty. You only need to say yes." />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_17rem]">
        <div className="min-w-0">
          <label className="flex items-center gap-3 rounded-2xl border-2 border-forest/15 bg-white px-4 py-3 focus-within:border-forest-deep">
            <span aria-hidden className="text-forest/50">
              ⌕
            </span>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search countries" aria-label="Search countries" className="min-w-0 flex-1 bg-transparent text-forest-deep outline-none" />
          </label>
          <ul className="mt-3 divide-y divide-forest/10 overflow-hidden rounded-2xl border border-forest/10 bg-white">
            {list.length === 0 && <li className="px-5 py-6 text-center text-forest/60">No country matches &ldquo;{query}&rdquo;.</li>}
            {list.map((country) => {
              const can = Boolean(country.courier);
              const on = picked.includes(country.code);
              return (
                <li key={country.code}>
                  <label className={`flex items-center gap-3 px-5 py-3 ${can ? "cursor-pointer hover:bg-forest/[0.03]" : "opacity-55"} ${on ? "bg-sage/50" : ""}`}>
                    <span aria-hidden className="text-lg">
                      {country.flag}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-forest-deep">{country.name}</span>
                      <span className="block text-xs text-forest/60">{can ? `${country.courier === "GIG Logistics" ? "GIG" : "DHL"} · ${country.days} after you hand it over` : "Not available yet — no courier route"}</span>
                    </span>
                    <span className="hidden w-32 text-right text-sm text-forest-deep sm:block">{can ? `Buyer pays ${country.buyerPays}` : "—"}</span>
                    <input type="checkbox" disabled={!can} checked={on} onChange={() => toggle(country.code)} className="h-5 w-5 accent-[#1E3E33]" aria-label={`Ship to ${country.name}`} />
                  </label>
                </li>
              );
            })}
          </ul>
          {ASKED_FOR.some((item) => !shipsTo.includes(item.code)) && (
            <>
              <p className={`${label} mt-5`}>Most asked for by buyers who saved your pieces</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {ASKED_FOR.filter((item) => !shipsTo.includes(item.code)).map((item) => {
                  const country = countryOf(item.code)!;
                  const on = picked.includes(item.code);
                  return (
                    <button
                      key={item.code}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(item.code)}
                      className={`rounded-full px-4 py-2 text-sm ${on ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest-deep hover:border-forest/50"}`}
                    >
                      {country.flag} {country.name} · {item.count}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
        <aside className="grid content-start gap-4">
          <Card>
            <p className={label}>You ship to</p>
            <ul className="mt-2 space-y-1 text-forest-deep">
              {shipsTo.map((code) => (
                <li key={code}>
                  {countryOf(code)?.flag} {countryOf(code)?.name}
                  {code === "NG" && " · all states"}
                </li>
              ))}
              {picked.map((code) => (
                <li key={code} className="font-semibold">
                  + {countryOf(code)?.flag} {countryOf(code)?.name}
                </li>
              ))}
            </ul>
            <button type="button" disabled={!picked.length} onClick={add} className={`${btn.primary} mt-4 w-full`}>
              {picked.length ? `Add ${picked.length} ${picked.length === 1 ? "country" : "countries"}` : "Pick a country"}
            </button>
            <Link href="/studio/settings/shipping" className="mt-2 block text-center text-sm font-semibold text-forest/70 hover:text-forest-deep">
              Cancel
            </Link>
          </Card>
          <Note>Shipping abroad adds about 4 days to what buyers see. Your making time stays the same.</Note>
        </aside>
      </div>
    </SettingsFrame>
  );
}

/** /studio/settings/shipping/address */
export function AddressPage() {
  const data = useGate();
  if (!data.ready) return <SettingsFrame section="shipping">{null}</SettingsFrame>;
  return <AddressForm data={data} />;
}

function AddressForm({ data }: { data: ReturnType<typeof useGate> }) {
  const router = useRouter();
  const [value, setValue] = useState<PickupAddress>(data.address);
  const [tried, setTried] = useState(false);
  const booked = data.orders.filter((order) => order.now === "ready");
  const set = (key: keyof PickupAddress) => (event: { target: { value: string } }) => setValue((current) => ({ ...current, [key]: event.target.value }));
  const phoneOk = /^(\+?234|0)[789][01]\d{8}$/.test(value.phone.replace(/\s/g, ""));
  const missing = !value.street.trim() || !value.area.trim();
  const changed = JSON.stringify(value) !== JSON.stringify(data.address);

  return (
    <SettingsFrame section="shipping">
      <Title title="Change pickup address" line="Where the courier collects from. Buyers never see it." />
      <form
        className="max-w-2xl"
        onSubmit={(event) => {
          event.preventDefault();
          setTried(true);
          if (missing || !phoneOk) return;
          data.setAddress({ ...value, street: value.street.trim(), area: value.area.trim(), landmark: value.landmark.trim() });
          flash("Pickup address saved — new pickups come here");
          router.push("/studio/settings/shipping");
        }}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field name="Street and number" className="sm:col-span-2" error={tried && !value.street.trim() ? "Add the street and house number." : null}>
            <input value={value.street} onChange={set("street")} className={field} autoComplete="address-line1" />
          </Field>
          <Field name="Area" error={tried && !value.area.trim() ? "Add the area so the rider finds you." : null}>
            <input value={value.area} onChange={set("area")} className={field} autoComplete="address-level3" />
          </Field>
          <Field name="State">
            <select value={value.state} onChange={set("state")} className={field}>
              {STATES.map((state) => (
                <option key={state}>{state}</option>
              ))}
            </select>
          </Field>
          <Field name="Landmark" hint="Helps the rider on the last bit" className="sm:col-span-2">
            <input value={value.landmark} onChange={set("landmark")} placeholder="e.g. Green gate by the mosque" className={field} />
          </Field>
          <Field name="Phone for the rider" error={tried && !phoneOk ? "Use a Nigerian mobile number, like 0806 125 4088." : null}>
            <input value={value.phone} onChange={set("phone")} inputMode="tel" className={field} autoComplete="tel" />
          </Field>
        </div>
        {booked.length > 0 && changed && (
          <Note className="mt-4">
            {booked.length} {booked.length === 1 ? "pickup is" : "pickups are"} booked for tomorrow at the old address — the courier still comes there. New pickups use this address.
          </Note>
        )}
        <div className="mt-5 flex gap-3">
          <button type="submit" disabled={!changed} className={btn.primary}>
            Save address
          </button>
          <Link href="/studio/settings/shipping" className={btn.ghost}>
            Cancel
          </Link>
        </div>
      </form>
    </SettingsFrame>
  );
}
