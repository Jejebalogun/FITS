"use client";

import Link from "next/link";
import { useState } from "react";

import { useAccount } from "@/components/account/useAccount";
import { useMarket } from "@/components/marketplace/MarketProvider";
import SaveButton from "@/components/marketplace/SaveButton";
import { useShopper } from "@/components/marketplace/ShopperProvider";
import { Action } from "@/components/orders/ui";
import { formatMoney } from "@/data/markets";
import { creatorOf, creators, getProduct, products, type Creator, type Product } from "@/data/marketplace";
import { regions, spotlights, type Region, type Spotlight, type Story } from "@/data/stories";
import { arrivalWindow } from "@/lib/delivery";

function FollowLink({ creator, className = "font-medium text-clay hover:text-clay-deep" }: { creator: Creator; className?: string }) {
  const shopper = useShopper();
  const following = shopper.isFollowing(creator.slug);
  return (
    <button type="button" onClick={() => shopper.toggleFollow(creator.slug)} aria-pressed={following} className={className}>
      {following ? "Following ✓" : "Follow"}
      <span className="sr-only"> {creator.name}</span>
    </button>
  );
}

// --- A region --------------------------------------------------------------------------

export function RegionPage({ region }: { region: Region }) {
  const { market, ready } = useMarket();
  const local = creators.filter((creator) => creator.city === region.city);
  const pieces = products.filter((product) => local.some((creator) => creator.name === product.creator));
  const reaching = pieces.filter((product) => product.shipsTo.includes(market.code));
  const windows = reaching.map((product) => arrivalWindow(product, creatorOf(product)));
  const min = windows.length ? Math.min(...windows.map((window) => window.minDays)) : null;
  const max = windows.length ? Math.max(...windows.map((window) => window.maxDays)) : null;
  const place = market.code === "GB" ? "the UK" : market.placeName;
  const others = regions.filter((item) => creators.some((creator) => creator.city === item.city));

  return (
    <main className="pb-24">
      <section className={`relative overflow-hidden ${region.tone}`}>
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-forest-deep/95 via-forest-deep/70 to-transparent" />
        <div className="relative mx-auto w-full max-w-[90rem] px-6 py-14 text-cream">
          <nav aria-label="Breadcrumb" className="text-sm text-cream/75">
            <Link href="/regions" className="hover:text-cream">
              Explore by region
            </Link>{" "}
            / {region.country} / <span className="text-cream">{region.city}</span>
          </nav>
          <h1 className="mt-3 font-display text-5xl sm:text-6xl">{region.city}</h1>
          <p className="mt-4 max-w-2xl text-lg text-cream/85">{region.blurb}</p>
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2">
            <div className="flex items-baseline gap-2">
              <dt className="sr-only">Creators</dt>
              <dd className="font-display text-2xl">{local.length}</dd>
              <span className="text-cream/80">{local.length === 1 ? "creator" : "creators"}</span>
            </div>
            <div className="flex items-baseline gap-2">
              <dt className="sr-only">Pieces</dt>
              <dd className="font-display text-2xl">{pieces.length}</dd>
              <span className="text-cream/80">pieces</span>
            </div>
            {ready && min !== null && (
              <div className="self-center text-cream/90">
                Reaches {place} in {min === max ? min : `${min}–${max}`} days
              </div>
            )}
          </dl>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[90rem] px-6">
        <nav aria-label="Other regions" className="mt-7 flex flex-wrap items-center gap-2.5">
          {others.map((item) => {
            const active = item.slug === region.slug;
            return (
              <Link
                key={item.slug}
                href={`/regions/${item.slug}`}
                aria-current={active ? "page" : undefined}
                className={`inline-flex h-11 items-center rounded-full px-5 font-medium transition-colors ${
                  active ? "bg-forest text-cream" : "border border-forest/20 text-forest hover:border-forest/50"
                }`}
              >
                {item.city}
              </Link>
            );
          })}
          <Link href="/regions" className="ml-2 font-medium text-clay hover:text-clay-deep">
            All regions →
          </Link>
        </nav>

        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <aside>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/55">Crafts from {region.city}</p>
            <ul className="mt-3 flex flex-wrap gap-2.5">
              {region.crafts.map((craft) => (
                <li key={craft}>
                  <Link href={`/search?q=${encodeURIComponent(craft)}`} className="inline-flex h-10 items-center rounded-full border border-forest/15 bg-white px-4 text-forest hover:border-forest/40">
                    {craft}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-8 font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/55">Creators</p>
            <ul className="mt-3 space-y-4">
              {local.map((creator) => (
                <li key={creator.slug} className="flex items-center gap-3">
                  <span aria-hidden className={`h-12 w-12 shrink-0 rounded-full ${creator.tone}`} />
                  <Link href={`/creator/${creator.slug}`} className="min-w-0 flex-1 font-semibold leading-snug text-forest hover:text-clay-deep">
                    {creator.name}
                    {creator.verified && " ✓"}
                  </Link>
                  <FollowLink creator={creator} />
                </li>
              ))}
            </ul>
          </aside>
          {pieces.length === 0 ? (
            <p className="rounded-3xl bg-white px-8 py-10 text-lg text-forest/70">
              No creators from {region.city} are selling on FITS yet. New shops open every week.
            </p>
          ) : (
            <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
              {pieces.map((product) => (
                <li key={product.id}>
                  <PieceTile product={product} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}

function PieceTile({ product, compact = false }: { product: Product; compact?: boolean }) {
  const { market, ready } = useMarket();
  return (
    <article>
      <div className={`relative ${compact ? "aspect-[10/9]" : "aspect-[9/10]"} rounded-2xl ${product.tone}`}>
        <Link href={`/product/${product.id}`} aria-label={product.name} className="absolute inset-0 rounded-2xl" />
        {!compact && <SaveButton product={product} />}
      </div>
      {!compact && (
        <>
          <h2 className="mt-3 text-lg font-semibold text-forest">
            <Link href={`/product/${product.id}`} className="hover:text-clay-deep">
              {product.name}
            </Link>
          </h2>
          <p className="text-forest/60">{product.creator}</p>
        </>
      )}
      <p className={`${compact ? "mt-2" : "mt-1"} font-display text-xl text-forest`}>{ready ? formatMoney(product.priceGBP, market) : " "}</p>
    </article>
  );
}

// --- A story -----------------------------------------------------------------------------

export function StoryPage({ story }: { story: Story }) {
  const { market, ready } = useMarket();
  const shopper = useShopper();
  const picks = story.productIds.map((id) => getProduct(id)).filter((item): item is Product => Boolean(item));

  return (
    <main className="mx-auto grid w-full max-w-[90rem] items-start gap-12 px-6 pb-24 pt-9 lg:grid-cols-[minmax(0,1fr)_25rem]">
      <article>
        <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-clay-deep">
          FITS Editorial · {story.section}
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-forest sm:text-5xl">{story.title}</h1>
        <p className="mt-4 text-forest/65">
          Words by {story.author} · {story.readMinutes} min read · {story.published}
        </p>
        <div aria-hidden className={`mt-7 aspect-[2.6] rounded-3xl ${story.heroTone}`} />
        <div className="mt-8 max-w-3xl space-y-6 text-lg leading-relaxed text-forest/85">
          {story.body.slice(0, 1).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {story.quote && (
            <blockquote className="border-l-4 border-clay py-1 pl-6 font-display text-2xl leading-snug text-forest">
              &ldquo;{story.quote}&rdquo;
            </blockquote>
          )}
          {story.body.slice(1).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </article>
      <aside className="space-y-4 lg:sticky lg:top-6">
        <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/55">Shop this story</p>
        <ul className="space-y-3">
          {picks.map((product) => {
            const saved = shopper.isSaved(product.id);
            return (
              <li key={product.id} className="flex items-center gap-4 rounded-2xl border border-forest/[0.06] bg-white p-3.5">
                <Link href={`/product/${product.id}`} aria-label={product.name} className={`h-20 w-20 shrink-0 rounded-xl ${product.tone}`} />
                <div className="min-w-0 flex-1">
                  <Link href={`/product/${product.id}`} className="font-semibold text-forest hover:text-clay-deep">
                    {product.name}
                  </Link>
                  <p className="text-sm text-forest/60">{product.creator}</p>
                  <p className="font-display text-lg text-forest">{ready ? formatMoney(product.priceGBP, market) : " "}</p>
                </div>
                <button
                  type="button"
                  onClick={() => shopper.toggleSaved(product.id)}
                  aria-pressed={saved}
                  aria-label={saved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-xl text-clay hover:bg-cream"
                >
                  {saved ? "♥" : "♡"}
                </button>
              </li>
            );
          })}
        </ul>
        <Subscribe />
      </aside>
    </main>
  );
}

function Subscribe() {
  const { user, prefs, update } = useAccount();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const on = Boolean(user && prefs.editorial.email);

  return (
    <section className="rounded-3xl bg-forest-deep p-6 text-cream">
      <h2 className="text-lg font-semibold">One email a week</h2>
      <p className="mt-1 text-cream/75">Stories like this, and the makers behind them.</p>
      {on || done ? (
        <p role="status" className="mt-4 rounded-full bg-forest-card px-5 py-3 text-center">
          ✓ You&rsquo;re subscribed{user ? " — change it in Settings" : ""}
        </p>
      ) : (
        <form
          className="mt-4 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (user) {
              update((current) => ({ ...current, prefs: { ...prefs, editorial: { ...prefs.editorial, email: true } } }));
              setDone(true);
            } else if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
              setDone(true);
            }
          }}
        >
          {!user && (
            <label className="block">
              <span className="sr-only">Email</span>
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Your email" className="h-12 w-full rounded-full border border-cream/20 bg-forest-card px-5 text-cream outline-none placeholder:text-cream/45 focus:border-cream" />
            </label>
          )}
          <button type="submit" className="h-12 w-full rounded-full bg-clay font-semibold text-cream hover:bg-clay-deep">
            Subscribe
          </button>
        </form>
      )}
    </section>
  );
}

// --- A creator spotlight -----------------------------------------------------------------

export function SpotlightPage({ spotlight }: { spotlight: Spotlight }) {
  const shopper = useShopper();
  const creator = creators.find((item) => item.slug === spotlight.creatorSlug);
  if (!creator) return null;
  const theirs = products.filter((product) => product.creator === creator.name).slice(0, 4);
  // The page is handed a copy, so it's found by slug rather than by identity.
  const index = spotlights.findIndex((item) => item.slug === spotlight.slug);
  const previous = spotlights[index + 1];
  const previousCreator = previous && creators.find((item) => item.slug === previous.creatorSlug);
  const following = shopper.isFollowing(creator.slug);

  return (
    <main className="grid min-h-[calc(100vh-5rem)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className={`relative flex min-h-[26rem] items-end ${spotlight.tone}`}>
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-forest-deep/90 via-forest-deep/20 to-transparent" />
        <div className="relative p-8 text-cream sm:p-12">
          <p className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-clay-soft">
            Creator spotlight · week {spotlight.week}
          </p>
          <h1 className="mt-2 font-display text-5xl">{creator.name}</h1>
          <p className="mt-1 text-lg text-cream/85">
            {creator.craft} · {creator.city}, {creator.country}
          </p>
        </div>
      </section>
      <section className="px-6 py-10 sm:px-12">
        <div className="flex flex-wrap gap-3">
          <Action onClick={() => shopper.toggleFollow(creator.slug)} variant={following ? "dark" : "primary"}>
            {following ? `Following ${creator.shortName} ✓` : `Follow ${creator.shortName}`}
          </Action>
          <Action variant="secondary" href={`/creator/${creator.slug}`}>
            Visit {creator.shortName}&rsquo;s shop
          </Action>
        </div>
        <dl className="mt-8 max-w-3xl space-y-6">
          {spotlight.questions.map((item) => (
            <div key={item.q}>
              <dt className="font-semibold text-clay-deep">{item.q}</dt>
              <dd className="mt-1 text-lg leading-relaxed text-forest/85">{item.a}</dd>
            </div>
          ))}
        </dl>
        {theirs.length > 0 && (
          <>
            <p className="mt-10 font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/55">
              From {creator.shortName}&rsquo;s shop
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {theirs.map((product) => (
                <li key={product.id}>
                  <PieceTile product={product} compact />
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="mt-8 flex flex-wrap justify-between gap-4">
          {previous && previousCreator ? (
            <Link href={`/editorial/spotlight/${previous.slug}`} className="text-forest/75 hover:text-forest">
              ← Last week: {previousCreator.name}
            </Link>
          ) : (
            <span />
          )}
          <Link href="/editorial" className="font-medium text-clay hover:text-clay-deep">
            All spotlights →
          </Link>
        </div>
      </section>
    </main>
  );
}
