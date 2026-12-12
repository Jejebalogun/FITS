"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/useAccount";
import EmptyPanel, { PanelAction, PanelBody } from "@/components/marketplace/EmptyPanel";
import { useMarket } from "@/components/marketplace/MarketProvider";
import { useShopper, type SavedList } from "@/components/marketplace/ShopperProvider";
import { AccountFrame } from "@/components/orders/ParcelPage";
import { Action, Switch, Toast, copyText } from "@/components/orders/ui";
import { convert, formatAmount, formatMoney, type Market } from "@/data/markets";
import { creatorOf, getProduct, sizesFor, type Product } from "@/data/marketplace";
import { encodeShare, letterSize, listSlug } from "@/lib/account";
import { blockerFor } from "@/lib/cart";
import { useDismiss } from "@/lib/use-dismiss";

const ALL = "all";
type Sort = "recent" | "low" | "high" | "name";
const SORTS: { key: Sort; label: string }[] = [
  { key: "recent", label: "Recently saved" },
  { key: "low", label: "Price, low to high" },
  { key: "high", label: "Price, high to low" },
  { key: "name", label: "Name, A to Z" },
];

export default function SavedPieces({ initialList }: { initialList?: string }) {
  const shopper = useShopper();
  const { market, ready: marketReady } = useMarket();
  const { user, ready } = useAccount();
  const router = useRouter();
  const [selected, setSelected] = useState(initialList ?? ALL);
  const [sort, setSort] = useState<Sort>("recent");
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  function pick(listId: string) {
    setSelected(listId);
    router.replace(listId === ALL ? "/account/wishlist" : `/account/wishlist?list=${listId}`, { scroll: false });
  }

  if (!ready || !marketReady) {
    return (
      <AccountFrame>
        <div aria-hidden className="grid gap-8 motion-safe:animate-pulse xl:grid-cols-[15rem_1fr]">
          <div className="space-y-3">
            {[0, 1, 2, 3].map((key) => (
              <div key={key} className="h-12 rounded-xl bg-white/70" />
            ))}
          </div>
          <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
            {[0, 1, 2].map((key) => (
              <div key={key} className="aspect-square rounded-2xl bg-white/70" />
            ))}
          </div>
        </div>
      </AccountFrame>
    );
  }

  const saved = [...shopper.saved]
    .reverse()
    .map((id) => getProduct(id))
    .filter((product): product is Product => Boolean(product));
  const list = shopper.lists.find((item) => item.id === selected) ?? null;
  const base = list ? saved.filter((product) => list.productIds.includes(product.id)) : saved;
  const shown = [...base].sort((a, b) =>
    sort === "low"
      ? a.priceGBP - b.priceGBP
      : sort === "high"
        ? b.priceGBP - a.priceGBP
        : sort === "name"
          ? a.name.localeCompare(b.name)
          : 0,
  );

  function remove(product: Product) {
    const inLists = shopper.lists.filter((item) => item.productIds.includes(product.id)).map((item) => item.id);
    shopper.toggleSaved(product.id);
    setToast({ text: `${product.name} removed from saved`, undo: () => shopper.restoreSaved(product.id, inLists) });
  }

  if (saved.length === 0) {
    return (
      <AccountFrame>
        <h1 className="font-display text-4xl text-forest sm:text-5xl">Saved pieces</h1>
        <EmptyPanel icon="heart" title="Nothing saved yet" className="mt-6">
          <PanelBody>
            Tap the heart on any piece to keep it here. We&rsquo;ll tell you if the price drops or it&rsquo;s nearly
            sold out — and you can group pieces into lists to share.
          </PanelBody>
          <div className="mt-7 flex flex-wrap justify-center gap-3 sm:justify-start">
            <PanelAction href="/shop">Browse the marketplace</PanelAction>
            <PanelAction variant="secondary" href="/feed">
              Watch the feed
            </PanelAction>
          </div>
        </EmptyPanel>
        <Toast message={toast?.text ?? null} onDone={clearToast} tick={false} action={toast?.undo ? { label: "Undo", onClick: toast.undo } : undefined} />
      </AccountFrame>
    );
  }

  return (
    <AccountFrame>
      <div className="grid items-start gap-8 xl:grid-cols-[15rem_minmax(0,1fr)]">
        <ListsColumn selected={list?.id ?? ALL} onPick={pick} total={saved.length} />

        <section aria-label={list ? list.name : "All saved pieces"} className="min-w-0">
          {list ? (
            <ListHeader list={list} products={base} market={market} owner={user?.email ?? null} onRenamed={() => setToast({ text: "List renamed" })} onAdded={(text) => setToast({ text })} />
          ) : (
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-4xl text-forest sm:text-5xl">Saved pieces</h1>
                <p className="mt-2 text-lg text-forest/70">
                  {saved.length} {saved.length === 1 ? "piece" : "pieces"} · prices and delivery shown for{" "}
                  {market.placeName}
                </p>
              </div>
              <label className="relative">
                <span className="sr-only">Sort</span>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as Sort)}
                  className="h-12 appearance-none rounded-xl border border-forest/15 bg-white pl-4 pr-10 text-forest outline-none focus:border-forest"
                >
                  {SORTS.map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs text-forest/60">
                  ▾
                </span>
              </label>
            </div>
          )}

          {sessionNote(user)}

          {list && shown.length === 0 ? (
            <p className="mt-6 rounded-3xl bg-white px-8 py-10 text-lg text-forest/70">
              Nothing in {list.name} yet. Use the heart on any saved piece to add it here.
            </p>
          ) : (
            <ul className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
              {shown.map((product) => (
                <li key={product.id}>
                  <SavedCard
                    product={product}
                    market={market}
                    bought={Boolean(list?.bought?.includes(product.id))}
                    onRemove={() => remove(product)}
                    onAdded={() => setToast({ text: `${product.name} added to your cart` })}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <Toast
        message={toast?.text ?? null}
        onDone={clearToast}
        tick={!toast?.undo}
        action={toast?.undo ? { label: "Undo", onClick: toast.undo } : undefined}
      />
    </AccountFrame>
  );
}

function sessionNote(user: { email: string } | null) {
  if (user) return null;
  return (
    <p className="mt-3 text-forest/65">
      Saved on this device.{" "}
      <Link href="/login?next=/account/wishlist" className="font-medium text-clay underline hover:text-clay-deep">
        Log in
      </Link>{" "}
      to keep them on every device.
    </p>
  );
}

// --- Lists --------------------------------------------------------------------------

function ListsColumn({ selected, onPick, total }: { selected: string; onPick: (id: string) => void; total: number }) {
  const shopper = useShopper();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");

  const item = (id: string, label: string, count: number) => {
    const active = selected === id;
    return (
      <li key={id}>
        <button
          type="button"
          onClick={() => onPick(id)}
          aria-current={active ? "true" : undefined}
          className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-lg transition-colors ${
            active ? "border border-forest/10 bg-white font-semibold text-forest shadow-sm" : "text-forest/85 hover:bg-white/60"
          }`}
        >
          <span className="truncate">{label}</span>
          <span className="text-sm font-normal text-forest/55">{count}</span>
        </button>
      </li>
    );
  };

  return (
    <nav aria-label="Lists">
      <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/55">Lists</p>
      <ul className="mt-3 space-y-1">
        {item(ALL, "All saved", total)}
        {shopper.lists.map((list) => item(list.id, list.name, list.productIds.filter((id) => shopper.saved.includes(id)).length))}
      </ul>
      {naming ? (
        <form
          className="mt-3 rounded-2xl border-2 border-forest bg-white p-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) return;
            onPick(shopper.createList(name, false));
            setName("");
            setNaming(false);
          }}
        >
          <label className="block">
            <span className="sr-only">List name</span>
            <input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={40}
              placeholder="e.g. Christmas"
              className="h-12 w-full rounded-xl border border-forest/15 px-4 text-forest outline-none focus:border-forest"
            />
          </label>
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={!name.trim()} className="h-11 rounded-full bg-clay px-5 font-semibold text-cream hover:bg-clay-deep disabled:bg-clay/45">
              Create
            </button>
            <button
              type="button"
              onClick={() => {
                setNaming(false);
                setName("");
              }}
              className="h-11 rounded-full border border-forest/20 px-5 font-semibold text-forest hover:border-forest/50"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setNaming(true)} className="mt-3 px-4 font-medium text-clay hover:text-clay-deep">
          + New list
        </button>
      )}
    </nav>
  );
}

function ListHeader({
  list,
  products,
  market,
  owner,
  onRenamed,
  onAdded,
}: {
  list: SavedList;
  products: Product[];
  market: Market;
  owner: string | null;
  onRenamed: () => void;
  onAdded: (text: string) => void;
}) {
  const shopper = useShopper();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(list.name);
  const [sharing, setSharing] = useState(false);

  useEffect(() => setName(list.name), [list.name]);

  const bought = list.bought ?? [];
  const toBuy = products.filter((product) => !bought.includes(product.id) && !blockerFor(product, market));
  const total = toBuy.reduce((sum, product) => sum + convert(product.priceGBP, market), 0);
  const facts = [
    `${products.length} ${products.length === 1 ? "piece" : "pieces"}`,
    list.shared
      ? list.sharedWith
        ? `shared with ${list.sharedWith} ${list.sharedWith === 1 ? "person" : "people"}`
        : "anyone with the link can see it"
      : "only you can see it",
    bought.length ? `${bought.length} bought as a gift` : null,
  ].filter(Boolean);

  function addAll() {
    let added = 0;
    let sized = 0;
    for (const product of toBuy) {
      if (sizesFor(product).length > 0) {
        sized += 1;
        continue;
      }
      shopper.addToCart({ productId: product.id, size: null, measurements: null, colour: product.colours?.[0]?.name ?? null, note: "" });
      added += 1;
    }
    onAdded(
      [`Added ${added} to your cart`, sized ? `${sized} ${sized === 1 ? "needs" : "need"} a size first` : null]
        .filter(Boolean)
        .join(" · "),
    );
  }

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        {renaming ? (
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (name.trim()) {
                shopper.renameList(list.id, name);
                onRenamed();
              }
              setRenaming(false);
            }}
          >
            <label>
              <span className="sr-only">List name</span>
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={40}
                className="h-14 rounded-xl border-2 border-forest px-4 font-display text-3xl text-forest outline-none"
              />
            </label>
            <Action type="submit" variant="dark">
              Save
            </Action>
          </form>
        ) : (
          <h1 className="font-display text-4xl text-forest sm:text-5xl">{list.name}</h1>
        )}
        <p className="mt-2 text-lg text-forest/70">{facts.join(" · ")}</p>
      </div>
      <div className="relative flex flex-wrap gap-3">
        <Action variant="secondary" onClick={() => setSharing((value) => !value)}>
          Share
        </Action>
        <Action variant="secondary" onClick={() => setRenaming((value) => !value)}>
          {renaming ? "Cancel" : "Rename"}
        </Action>
        <Action onClick={addAll} disabled={toBuy.length === 0}>
          Add all to cart{total > 0 && ` — ${formatAmount(total, market)}`}
        </Action>
        {sharing && <SharePanel list={list} products={products} owner={owner} onClose={() => setSharing(false)} />}
      </div>
    </div>
  );
}

function SharePanel({
  list,
  products,
  owner,
  onClose,
}: {
  list: SavedList;
  products: Product[];
  owner: string | null;
  onClose: () => void;
}) {
  const shopper = useShopper();
  const { profiles } = useAccount();
  const panel = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  useDismiss(panel, true, onClose);

  const home = shopper.addresses.find((address) => address.isDefault) ?? shopper.addresses[0];
  const ownerName = home?.name.split(" ")[0] ?? owner?.split("@")[0] ?? "A friend";
  const slug = listSlug(ownerName, list);
  const data = encodeShare({
    name: list.name,
    owner: ownerName,
    town: home?.town.split(",").slice(-1)[0].trim() ?? "",
    products: products.map((product) => product.id),
    bought: list.bought ?? [],
    giftable: list.giftable ?? false,
    size: list.showSizes ? letterSize(profiles.find((profile) => profile.id === "me")) : null,
    note: list.note,
  });
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/l/${slug}?d=${data}`;
  const shown = `fits.ng/l/${slug}`;
  const message = `${list.name} — ${products.length} pieces on FITS`;

  async function copy() {
    if (!list.shared) shopper.setListShared(list.id, true);
    if (await copyText(link)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  }

  return (
    <div
      ref={panel}
      role="dialog"
      aria-label={`Share ${list.name}`}
      className="absolute right-0 top-full z-40 mt-3 w-[30rem] max-w-[calc(100vw-3rem)] rounded-3xl border border-forest/10 bg-white p-6 shadow-xl"
    >
      <h2 className="text-xl font-semibold text-forest">Share &ldquo;{list.name}&rdquo;</h2>
      <p className="mt-1 text-forest/65">
        {list.shared ? "Anyone with the link can see it — no account needed." : "The link is off. Copying it turns it on."}
      </p>
      <div className="mt-4 flex gap-2.5">
        <p className="flex h-12 min-w-0 flex-1 items-center truncate rounded-xl bg-sand/70 px-4 font-mono text-forest">{shown}</p>
        <button type="button" onClick={copy} className="h-12 shrink-0 rounded-xl bg-forest px-5 font-semibold text-cream hover:bg-forest-deep">
          {copied ? "✓ Copied" : "Copy"}
        </button>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2.5">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${message} ${link}`)}`}
          target="_blank"
          rel="noreferrer"
          onClick={() => !list.shared && shopper.setListShared(list.id, true)}
          className="flex h-16 items-center justify-center rounded-xl border border-forest/15 text-sm font-medium text-forest hover:border-forest/40"
        >
          WhatsApp
        </a>
        <a
          href={`mailto:?subject=${encodeURIComponent(message)}&body=${encodeURIComponent(link)}`}
          onClick={() => !list.shared && shopper.setListShared(list.id, true)}
          className="flex h-16 items-center justify-center rounded-xl border border-forest/15 text-sm font-medium text-forest hover:border-forest/40"
        >
          Email
        </a>
        <button
          type="button"
          onClick={async () => {
            await copy();
            setNote("Link copied — paste it into your Instagram story or a message.");
          }}
          className="h-16 rounded-xl border border-forest/15 text-sm font-medium text-forest hover:border-forest/40"
        >
          Instagram
        </button>
        <button
          type="button"
          onClick={async () => {
            if (!list.shared) shopper.setListShared(list.id, true);
            if (navigator.share) {
              await navigator.share({ title: message, url: link }).catch(() => undefined);
            } else {
              await copy();
              setNote("Link copied.");
            }
          }}
          className="h-16 rounded-xl border border-forest/15 text-sm font-medium text-forest hover:border-forest/40"
        >
          More
        </button>
      </div>
      {note && (
        <p role="status" className="mt-3 text-sm text-forest/70">
          {note}
        </p>
      )}
      <div className="mt-5 space-y-4 border-t border-forest/10 pt-5">
        <ShareToggle
          label="Let people buy from it as a gift"
          sub="Bought pieces show as “Taken” so nobody doubles up"
          checked={list.giftable ?? false}
          onChange={(giftable) => shopper.updateList(list.id, { giftable })}
        />
        <ShareToggle
          label="Show my sizes"
          sub="A letter size only — measurements are never shared"
          checked={list.showSizes ?? false}
          onChange={(showSizes) => shopper.updateList(list.id, { showSizes })}
        />
        <ShareToggle label={list.shared ? "Link is on" : "Link is off"} checked={list.shared} onChange={(shared) => shopper.setListShared(list.id, shared)} />
      </div>
      <p className="mt-4 text-xs text-forest/50">
        The link carries the list as it is now. Changes after sharing need a new link until lists are saved to your account.
      </p>
    </div>
  );
}

function ShareToggle({ label, sub, checked, onChange }: { label: string; sub?: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="font-medium text-forest">{label}</p>
        {sub && <p className="text-sm text-forest/60">{sub}</p>}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} hideLabel />
    </div>
  );
}

// --- A saved piece --------------------------------------------------------------------

function badgeFor(product: Product, market: Market, bought: boolean) {
  if (bought) return { label: "Bought by a friend", tone: "bg-forest-deep/90 text-cream" };
  const blocker = blockerFor(product, market);
  if (blocker === "sold-out") return { label: "Sold out", tone: "bg-forest/60 text-cream" };
  if (blocker === "not-open") return { label: "Not yet orderable", tone: "bg-clay text-cream" };
  if (blocker === "no-delivery") return { label: `Can't ship to ${market.code === "GB" ? "UK" : market.country}`, tone: "bg-clay text-cream" };
  if (product.priceWasGBP && product.priceWasGBP > product.priceGBP) {
    const drop = convert(product.priceWasGBP, market) - convert(product.priceGBP, market);
    return { label: `Price dropped ${formatAmount(drop, market)}`, tone: "bg-forest-deep/90 text-cream" };
  }
  if (product.stockLeft !== undefined && product.stockLeft <= 3) {
    return { label: `Only ${product.stockLeft} left`, tone: "bg-clay text-cream" };
  }
  return null;
}

function SavedCard({
  product,
  market,
  bought,
  onRemove,
  onAdded,
}: {
  product: Product;
  market: Market;
  bought: boolean;
  onRemove: () => void;
  onAdded: () => void;
}) {
  const shopper = useShopper();
  const creator = creatorOf(product);
  const blocker = blockerFor(product, market);
  const badge = badgeFor(product, market, bought);
  const faded = blocker === "sold-out";
  const link = "font-medium text-clay hover:text-clay-deep";

  let action: React.ReactNode;
  if (bought) {
    action = <span className="text-sm text-forest/55">Taken</span>;
  } else if (blocker === "sold-out") {
    action = (
      <Link href={`/category/${product.category}`} className={link}>
        Similar
      </Link>
    );
  } else if (blocker === "no-delivery") {
    action = (
      <Link href={`/product/${product.id}`} className={link}>
        Change ship-to
      </Link>
    );
  } else if (blocker === "not-open") {
    const following = shopper.isFollowing(creator.slug);
    action = (
      <button type="button" onClick={() => shopper.toggleFollow(creator.slug)} className={link}>
        {following ? "We'll tell you" : "Notify me"}
      </button>
    );
  } else if (sizesFor(product).length > 0) {
    action = (
      <Link href={`/product/${product.id}`} className={link}>
        Choose size
      </Link>
    );
  } else {
    action = (
      <button
        type="button"
        onClick={() => {
          shopper.addToCart({ productId: product.id, size: null, measurements: null, colour: product.colours?.[0]?.name ?? null, note: "" });
          onAdded();
        }}
        className={link}
      >
        Add to cart
      </button>
    );
  }

  return (
    <article>
      <div className={`relative aspect-square overflow-hidden rounded-2xl ${product.tone}`}>
        <Link href={`/product/${product.id}`} aria-label={product.name} className={`absolute inset-0 ${faded ? "bg-cream/40" : ""}`} />
        {badge && (
          <span className={`absolute left-3 top-3 rounded-full px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.12em] ${badge.tone}`}>
            {badge.label}
          </span>
        )}
        <div className="absolute right-3 top-3">
          <HeartMenu product={product} onRemove={onRemove} />
        </div>
      </div>
      <h2 className={`mt-3 text-lg font-semibold ${faded ? "text-forest/55" : "text-forest"}`}>
        <Link href={`/product/${product.id}`} className="hover:text-clay-deep">
          {product.name}
        </Link>
      </h2>
      <p className="text-forest/60">{creator.name}</p>
      <div className="mt-1.5 flex items-baseline justify-between gap-3">
        <p className={`font-display text-xl ${faded ? "text-forest/50" : "text-forest"}`}>
          {formatMoney(product.priceGBP, market)}
          {product.priceWasGBP && product.priceWasGBP > product.priceGBP && !faded && (
            <s className="ml-2 font-sans text-sm font-normal text-forest/45">{formatMoney(product.priceWasGBP, market)}</s>
          )}
        </p>
        {action}
      </div>
    </article>
  );
}

/** The heart on a saved piece: which lists it's in, or take it out of saved. */
function HeartMenu({ product, onRemove }: { product: Product; onRemove: () => void }) {
  const shopper = useShopper();
  const [open, setOpen] = useState(false);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const wrapper = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    setNaming(false);
    setName("");
  }, []);
  useDismiss(wrapper, open, close);

  return (
    <div ref={wrapper} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={`${product.name}: saved. Choose lists`}
        className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-xl text-clay shadow-sm"
      >
        ♥
      </button>
      {open && (
        <div className="absolute right-0 top-full z-30 mt-2 w-72 rounded-2xl border border-forest/10 bg-white p-3 shadow-xl">
          <p className="px-2 pb-2 font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/55">Save to</p>
          <ul className="space-y-1">
            <li>
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-cream px-3 py-2.5 text-forest">
                All saved
                <input type="checkbox" checked onChange={() => { close(); onRemove(); }} className="h-5 w-5 accent-forest" />
              </label>
            </li>
            {shopper.lists.map((list) => {
              const inList = list.productIds.includes(product.id);
              return (
                <li key={list.id}>
                  <label className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-forest ${inList ? "bg-cream" : "hover:bg-cream/60"}`}>
                    {list.name}
                    <input type="checkbox" checked={inList} onChange={() => shopper.toggleInList(list.id, product.id)} className="h-5 w-5 accent-forest" />
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 border-t border-forest/10 px-2 pt-3">
            {naming ? (
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!name.trim()) return;
                  shopper.createList(name, false, product.id);
                  setNaming(false);
                  setName("");
                }}
              >
                <label className="min-w-0 flex-1">
                  <span className="sr-only">New list name</span>
                  <input autoFocus value={name} onChange={(event) => setName(event.target.value)} maxLength={40} placeholder="List name" className="h-10 w-full rounded-lg border border-forest/20 px-3 text-forest outline-none focus:border-forest" />
                </label>
                <button type="submit" disabled={!name.trim()} className="h-10 rounded-lg bg-forest px-3 text-sm font-semibold text-cream disabled:opacity-40">
                  Add
                </button>
              </form>
            ) : (
              <button type="button" onClick={() => setNaming(true)} className="font-medium text-clay hover:text-clay-deep">
                + New list
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                close();
                onRemove();
              }}
              className="mt-2 block text-forest/60 hover:text-forest"
            >
              Remove from saved
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
