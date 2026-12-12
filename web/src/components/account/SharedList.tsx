"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import EmptyPanel, { PanelAction, PanelBody } from "@/components/marketplace/EmptyPanel";
import { useMarket } from "@/components/marketplace/MarketProvider";
import { useShopper } from "@/components/marketplace/ShopperProvider";
import { formatMoney } from "@/data/markets";
import { creatorOf, getProduct, sizesFor, type Product } from "@/data/marketplace";
import { decodeShare } from "@/lib/account";
import { blockerFor, listPlaces } from "@/lib/cart";

/** A list someone shared: what's on it, what's taken, and buying from it as a gift. */
export default function SharedList({ data: encoded }: { data?: string }) {
  const router = useRouter();
  const shopper = useShopper();
  const { market, ready } = useMarket();
  const data = encoded ? decodeShare(encoded) : null;

  if (!data) {
    return (
      <main className="mx-auto w-full max-w-[90rem] px-6 pb-24 pt-10">
        <EmptyPanel icon="heart" title="This list link doesn't work" className="">
          <PanelBody>
            It may have been cut short when it was copied. Ask whoever sent it for the link again.
          </PanelBody>
          <div className="mt-7">
            <PanelAction href="/shop">Browse FITS</PanelAction>
          </div>
        </EmptyPanel>
      </main>
    );
  }

  const products = data.products.map((id) => getProduct(id)).filter((item): item is Product => Boolean(item));
  const countries = Array.from(new Set(products.map((product) => creatorOf(product).country)));
  const made = products.some((product) => product.delivery);

  function gift(product: Product) {
    const size = data!.size && sizesFor(product).includes(data!.size) ? data!.size : null;
    shopper.addToCart({
      productId: product.id,
      size,
      measurements: null,
      colour: product.colours?.[0]?.name ?? null,
      note: `Gift from ${data!.owner}'s list “${data!.name}”`,
    });
    router.push("/cart");
  }

  return (
    <main className="mx-auto grid w-full max-w-[90rem] gap-10 px-6 pb-24 pt-10 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <aside>
        <span aria-hidden className="flex h-20 w-20 items-center justify-center rounded-full bg-moss font-display text-3xl text-forest-deep">
          {data.owner.charAt(0)}
        </span>
        <p className="mt-5 font-mono text-xs font-bold uppercase tracking-[0.22em] text-clay-deep">{data.owner}&rsquo;s list</p>
        <h1 className="mt-2 font-display text-4xl text-forest">{data.name}</h1>
        <p className="mt-3 text-lg text-forest/75">
          {products.length} {products.length === 1 ? "piece" : "pieces"} from creators in {listPlaces(countries)}.
          {data.giftable && data.town && ` Gifts are delivered to ${data.owner} in ${data.town} — you won't see the address.`}
        </p>
        {(data.note || made) && (
          <p className="mt-5 rounded-2xl bg-sand/70 px-5 py-4 text-forest/85">
            {data.note ?? "Some of these are made to order, so allow a few weeks."}
          </p>
        )}
        <Link href="/account/wishlist" className="mt-5 inline-block font-medium text-clay hover:text-clay-deep">
          Make your own list on FITS →
        </Link>
      </aside>

      <ul className="grid gap-x-6 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">
        {products.map((product) => {
          const taken = data.bought.includes(product.id);
          const blocker = ready ? blockerFor(product, market) : null;
          const sized = sizesFor(product).length > 0;
          return (
            <li key={product.id}>
              <div className={`relative aspect-[8/7] rounded-2xl ${product.tone}`}>
                <Link href={`/product/${product.id}`} aria-label={product.name} className={`absolute inset-0 rounded-2xl ${taken ? "bg-cream/45" : ""}`} />
                {taken && (
                  <span className="absolute left-3 top-3 rounded-full bg-moss/90 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest-deep">
                    Taken
                  </span>
                )}
              </div>
              <h2 className={`mt-3 text-lg font-semibold ${taken ? "text-forest/60" : "text-forest"}`}>{product.name}</h2>
              <p className="text-forest/60">
                {creatorOf(product).name}
                {taken
                  ? " · Someone is getting this"
                  : data.size && sized
                    ? ` · ${data.owner}'s size: ${data.size}`
                    : ""}
              </p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className={`font-display text-xl ${taken ? "text-forest/50" : "text-forest"}`}>
                  {ready ? formatMoney(product.priceGBP, market) : " "}
                </p>
                {!taken && data.giftable && !blocker && (
                  <button
                    type="button"
                    onClick={() => gift(product)}
                    className="rounded-full bg-clay px-5 py-2.5 font-semibold text-cream transition-colors hover:bg-clay-deep"
                  >
                    Buy as a gift
                  </button>
                )}
                {!taken && blocker && (
                  <span className="text-sm text-forest/55">
                    {blocker === "no-delivery" ? `Doesn't ship to ${market.placeName}` : "Not available"}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
