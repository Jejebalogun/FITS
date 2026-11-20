"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import { useAccount } from "@/components/account/useAccount";
import { useMarket } from "@/components/marketplace/MarketProvider";
import { useShopper } from "@/components/marketplace/ShopperProvider";
import { AccountFrame } from "@/components/orders/ParcelPage";
import { Action, Toast } from "@/components/orders/ui";
import { posts, NEW_WITHIN_HOURS } from "@/data/feed";
import { creators, products, type Creator } from "@/data/marketplace";

/** What a creator has done lately, in a few words. */
function activity(creator: Creator) {
  const fresh = products.filter((product) => product.creator === creator.name && product.addedDaysAgo <= 7).length;
  if (fresh) return { text: `${fresh} new ${fresh === 1 ? "piece" : "pieces"} this week`, live: true };
  const making = posts.find((post) => post.creatorSlug === creator.slug && post.kind === "making-of" && post.hoursAgo <= NEW_WITHIN_HOURS);
  if (making) return { text: "Posted a making-of video", live: true };
  return { text: "Nothing new this week", live: false };
}

export default function Following() {
  const shopper = useShopper();
  const { ready, account, update } = useAccount();
  const { market } = useMarket();
  const [query, setQuery] = useState("");
  // Unfollowing keeps the row in place until the page is left, so it can be undone.
  const [kept, setKept] = useState<string[]>([]);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  if (!ready) {
    return (
      <AccountFrame>
        <div aria-hidden className="space-y-4 motion-safe:animate-pulse">
          <div className="h-12 w-64 rounded-full bg-white/70" />
          {[0, 1, 2].map((key) => (
            <div key={key} className="h-36 rounded-3xl bg-white/70" />
          ))}
        </div>
      </AccountFrame>
    );
  }

  const followed = creators.filter((creator) => shopper.following.includes(creator.slug) || kept.includes(creator.slug));
  const needle = query.trim().toLowerCase();
  const shown = followed.filter((creator) =>
    [creator.name, creator.craft, creator.city, creator.country].some((text) => text.toLowerCase().includes(needle)),
  );
  const quiet = account.quietCreators ?? [];

  function toggle(creator: Creator) {
    const following = shopper.isFollowing(creator.slug);
    shopper.toggleFollow(creator.slug);
    if (following) {
      setKept((current) => (current.includes(creator.slug) ? current : [...current, creator.slug]));
      setToast({ text: `You unfollowed ${creator.name}`, undo: () => shopper.toggleFollow(creator.slug) });
    } else {
      setToast({ text: `Following ${creator.name}` });
    }
  }

  function toggleQuiet(creator: Creator) {
    update((current) => {
      const list = current.quietCreators ?? [];
      return {
        ...current,
        quietCreators: list.includes(creator.slug) ? list.filter((slug) => slug !== creator.slug) : [...list, creator.slug],
      };
    });
  }

  if (followed.length === 0) {
    const reaches = (creator: Creator) =>
      products.some((product) => product.creator === creator.name && product.shipsTo.includes(market.code));
    const popular = [...creators]
      .filter((creator) => creator.identity === "confirmed" && reaches(creator))
      .sort((a, b) => b.followers - a.followers)
      .slice(0, 3);
    const place = market.code === "GB" ? "the UK" : market.placeName;
    return (
      <AccountFrame>
        <h1 className="font-display text-4xl text-forest sm:text-5xl">Following</h1>
        <section className="mt-6 flex flex-col items-center gap-10 rounded-3xl border border-forest/[0.06] bg-white px-8 py-12 sm:flex-row sm:px-14">
          <span aria-hidden className="flex h-48 w-48 shrink-0 items-center justify-center rounded-full bg-sand/70 text-6xl text-forest/25">
            ♡
          </span>
          <div className="text-center sm:text-left">
            <h2 className="font-display text-3xl text-forest">You&rsquo;re not following anyone yet</h2>
            <p className="mt-3 text-lg text-forest/70">
              Follow a creator and their new pieces, making-of videos and restocks show up first in your feed.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
              <Action href="/creators">Find creators who ship to {place}</Action>
              <Action variant="secondary" href="/feed">
                Browse the feed
              </Action>
            </div>
          </div>
        </section>
        {popular.length > 0 && (
          <>
            <p className="mt-10 font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/55">
              Popular with buyers in {place}
            </p>
            <ul className="mt-3 space-y-4">
              {popular.map((creator) => (
                <li key={creator.slug}>
                  <CreatorRow creator={creator} following={false} quiet={false} onToggle={() => toggle(creator)} />
                </li>
              ))}
            </ul>
          </>
        )}
        <Toast message={toast?.text ?? null} onDone={clearToast} tick={!toast?.undo} action={toast?.undo ? { label: "Undo", onClick: toast.undo } : undefined} />
      </AccountFrame>
    );
  }

  const count = shopper.following.length;
  return (
    <AccountFrame>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-forest sm:text-5xl">Following</h1>
          <p className="mt-2 text-lg text-forest/70">
            {count} {count === 1 ? "creator" : "creators"} · their new pieces and posts appear first in your feed.
          </p>
        </div>
        <label className="relative w-full sm:w-80">
          <span className="sr-only">Search creators you follow</span>
          <span aria-hidden className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-forest/50" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search creators you follow"
            className="h-12 w-full rounded-full border border-forest/15 bg-white pl-12 pr-5 text-forest outline-none placeholder:text-forest/45 focus:border-forest"
          />
        </label>
      </div>
      {shown.length === 0 ? (
        <p className="mt-6 rounded-3xl bg-white px-8 py-10 text-lg text-forest/70">
          You don&rsquo;t follow anyone matching &ldquo;{query.trim()}&rdquo;.{" "}
          <Link href={`/search?q=${encodeURIComponent(query.trim())}`} className="font-medium text-clay hover:text-clay-deep">
            Search all creators
          </Link>
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {shown.map((creator) => (
            <li key={creator.slug}>
              <CreatorRow
                creator={creator}
                following={shopper.isFollowing(creator.slug)}
                quiet={quiet.includes(creator.slug)}
                onToggle={() => toggle(creator)}
                onQuiet={() => toggleQuiet(creator)}
              />
            </li>
          ))}
        </ul>
      )}
      <Toast message={toast?.text ?? null} onDone={clearToast} tick={!toast?.undo} action={toast?.undo ? { label: "Undo", onClick: toast.undo } : undefined} />
    </AccountFrame>
  );
}

function CreatorRow({
  creator,
  following,
  quiet,
  onToggle,
  onQuiet,
}: {
  creator: Creator;
  following: boolean;
  quiet: boolean;
  onToggle: () => void;
  onQuiet?: () => void;
}) {
  const recent = activity(creator);
  const theirs = products
    .filter((product) => product.creator === creator.name)
    .sort((a, b) => a.addedDaysAgo - b.addedDaysAgo)
    .slice(0, 3);

  return (
    <article className="flex flex-col gap-5 rounded-3xl border border-forest/[0.06] bg-white p-5 sm:p-6 lg:flex-row lg:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-5">
        <Link href={`/creator/${creator.slug}`} aria-label={creator.name} className={`h-16 w-16 shrink-0 rounded-full ${creator.tone}`} />
        <div className="min-w-0">
          <h2 className="font-display text-xl text-forest">
            <Link href={`/creator/${creator.slug}`} className="hover:text-clay-deep">
              {creator.name}
              {creator.verified && " ✓"}
            </Link>
          </h2>
          <p className="text-forest/70">
            {creator.craft} · {creator.city}, {creator.country}
          </p>
          <p className={`mt-1 text-sm ${recent.live ? "font-medium text-clay-deep" : "text-forest/55"}`}>{recent.text}</p>
        </div>
      </div>
      <ul aria-label={`New from ${creator.shortName}`} className="grid grid-cols-3 gap-2.5 lg:w-[26rem]">
        {theirs.map((product) => (
          <li key={product.id}>
            <Link href={`/product/${product.id}`} className={`block h-24 rounded-xl ${product.tone} transition-opacity hover:opacity-90`}>
              <span className="sr-only">{product.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex shrink-0 items-center gap-4 lg:w-40 lg:flex-col lg:gap-2">
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={following}
          className={`h-12 w-36 rounded-full font-semibold transition-colors ${
            following ? "bg-forest text-cream hover:bg-forest-deep" : "border border-forest/30 text-forest hover:border-forest"
          }`}
        >
          {following ? "Following ✓" : "Follow"}
        </button>
        {following && onQuiet ? (
          <button type="button" onClick={onQuiet} aria-pressed={!quiet} className="text-sm text-forest/70 hover:text-forest">
            <span aria-hidden>{quiet ? "🔕" : "🔔"}</span> {quiet ? "Muted" : "New pieces"}
            <span className="sr-only"> — notifications {quiet ? "off" : "on"}</span>
          </button>
        ) : (
          onQuiet && <span className="text-sm text-forest/55">Unfollowed</span>
        )}
      </div>
    </article>
  );
}
