# FITS — Feature Spec & Screen Map

Source: *FITS Design Features, updated 22 September 2026* (Founders Meetings of 3 and 17 September 2026).
This file is the working reference for the design and development teams. The PDF is the authority on
*what* we build; this file adds the *where* — how each screen maps onto routes in `web/`.

Status of the codebase as of this document: `web/` is a Next.js 14 + Tailwind marketing site only
(`/`, `/shop`, `/creators`, `/collections`, `/editorial`, `/regions`). None of the product screens below
exist yet. Designs are in progress; screens get built as Figma output lands.

---

## 1. Decisions that change the architecture

These four cut across many screens. Settle them before building, because retrofitting is expensive.

**One account, one email, buyer by default.** A single user record, single shared database. Every account
starts with buyer access; "creator" is an elevated privilege on that same account, not a separate account
or a second email. Model this as a role/capability flag on the user, never as two tables. Creators shop as
buyers through a workspace switch, so the session must carry both contexts at once.

**Sign-up is email + password only.** Everything else — location, craft category, phone, bank details,
NIN/BVN — is collected later, through the creator upgrade or progressive profile-completion prompts at
checkout. So every profile field must be nullable, and every screen must render correctly for a user who
has filled in almost nothing.

**Every visitor is a buyer.** The homepage is the default landing page for authenticated and
unauthenticated visitors alike. There is no separate seller front door; there is a persistent
"Become a Creator" link.

**Verification is creator-paid and buys visibility.** The creator pays the verification fee; in return the
verified badge boosts ranking across search, the content feed, and discovery surfaces. Fee payment status
is tracked in the admin onboarding queue, so payment state and verification state are separate fields.

---

## 2. Feature deltas from the September update

Tags follow the PDF: **NEW**, **UPDATED**, **DEFERRED**, **V2**.

### Creator (seller)

| Feature | Tag | Note |
|---|---|---|
| Simple onboarding & registration | UPDATED | Email + password to start; rest captured at upgrade and via prompts |
| Dynamic creator profile | UPDATED | Now also hosts a feed of the creator's own videos and posts |
| Verification badge system | UPDATED | Creator-paid; grants visibility across search, feed, discovery |
| Creator operations dashboard | — | Listings, orders, revenue, ratings |
| Structured listing manager | — | Up to 10 images, variant matrix, lead times, made-to-order vs ready-to-ship |
| Flexible shipping configuration | — | Local / national courier / international |
| Order management system | — | Push + SMS + email; statuses Accepted → In Production → Ready to Ship → Shipped |
| In-app communications hub | — | Phone numbers masked |
| Earnings dashboard & payouts | — | NGN banks, MTN MoMo, OPay, USD/GBP |
| Behind-the-scenes content studio | **NEW** | Short video + photo posts, each taggable with one or more listings |
| Committed delivery timelines | **NEW** | Firm dispatch/delivery window per listing, shown pre-purchase, enforced by the platform |
| Shop as a buyer (dual role) | **NEW** | Same login; a button switches creator workspace ↔ buyer marketplace |

### Buyer

| Feature | Tag | Note |
|---|---|---|
| Curated discovery homepage | UPDATED | Default landing for every visitor; persistent "Become a Creator" link |
| Advanced category & region browsing | UPDATED | Adds location-based browsing — creators and products near the buyer |
| Typo-tolerant native search | UPDATED | Adds an Items / Creators filter toggle |
| Bespoke ordering module | — | Size guides, custom measurements, checkout under 3 minutes, guest path |
| Multi-gateway secure payments | — | Paystack (NGN) + Stripe (intl); escrow holds funds until receipt is confirmed |
| Post-purchase milestone tracking | — | Milestones updated by the creator |
| Verified community reviews | — | Confirmed purchasers only |
| Dispute & return resolution | UPDATED | Explicitly balanced to protect both buyer and creator |
| Shoppable content feed (swipe-to-cart) | **NEW** | Vertical short-video feed; swipe right adds the tagged item to cart |
| Frictionless sign-up & progressive verification | **NEW** | Browse immediately; NIN/BVN requested later, at checkout or via prompts |
| Transparent price breakdown | **NEW** | Item + shipping + fees shown upfront on PDP and in cart, before payment |

### Platform & community

FITS Editorial · Creator Spotlight · Interactive Wishlists · Digital Gift Cards — unchanged.

| Feature | Tag | Note |
|---|---|---|
| Loyalty & milestone rewards | **DEFERRED** | Until active marketing; reward structure undefined |
| Two-sided referral architecture | **DEFERRED** | Until active marketing |
| Unified account & creator upgrade | **NEW** | See §1 |
| Role-based onboarding | **NEW** | Buyer/Seller choice after sign-up; creator page URL TBC |
| Web3 creator wallets & airdrops | **V2** | Post-MVP |

### Admin

| Feature | Tag | Note |
|---|---|---|
| Onboarding verification queue | UPDATED | Also tracks creator verification-fee payment |
| Product listing moderation engine | UPDATED | Extends to feed videos and posts |
| Dispute mediation console | — | Message logs, neutral judgments |
| Global analytics dashboard | — | GMV, trending groups, seller performance, growth |
| Promotions engine | — | Flash discounts, seasonal campaigns, coupons |
| Logistics partner core | — | GIG Logistics, Sendbox, DHL, Shippo |
| Delivery timeline compliance monitor | **NEW** | Flags late/at-risk orders, records on-time performance per creator |

---

## 3. Screen checklist → route map

Screen numbers 1–29 are preserved from the original design set; 30–34 are new. Routes are proposals for
`web/src/app/` and should be confirmed as designs land.

> **Naming note.** The PDF calls Screen 1 the "Homepage", but in this build `/` is the marketing
> landing page and the Discovery Hub lives at `/shop` — you reach it by clicking Shop. The two are
> different pages with different chrome: `/` uses the marketing `Navbar`/`Footer`, `/shop` uses
> `MarketplaceHeader`/`MarketplaceFooter` with the ship-to selector.

### Public track (9 screens) — unauthenticated

| # | Screen | Proposed route | Tag |
|---|---|---|---|
| 1 | Homepage (Discovery Hub) | `/shop` | UPDATED — adds "Near Me" entry point |
| 2 | Category pages | `/category/[slug]` | — |
| 3 | Search results | `/search` | UPDATED — Items / Creators toggle |
| 4 | Creator public storefront | `/creator/[handle]` | UPDATED — adds video/post feed tab |
| 5 | Login | `/login` | — |
| 6 | Sign-up | `/signup` | UPDATED — email + password only |
| 7 | Guest checkout | `/checkout/guest` | — |
| 30 | Role selection onboarding | `/onboarding/role` | **NEW** |
| 31 | "Become a Creator" landing | `/creators` (URL TBC — or `/studios`) | **NEW** |
| — | Reset your password | `/forgot-password` | **not in the checklist** |
| — | Check your email (reset link sent) | `/forgot-password`, second state | **not in the checklist** |

> The last two came from the designer's auth set but appear nowhere in the PDF's 34 screens.
> Screen 5 links to them via "Forgot password?", so they are required, not optional. The public
> track is therefore 11 screens, not 9, and the total is 36. Worth renumbering them (37, 38?) or
> explicitly folding them into Screen 5 so design and dev counts agree.

> Note: `/creators` already exists as a marketing page listing creators. Screen 31 is a different page —
> a sales page for *becoming* one. One of the two needs to move; suggest the existing listing becomes
> `/creators/directory` or `/discover/creators`.

### Buyer track (11 screens) — authenticated

| # | Screen | Proposed route | Tag |
|---|---|---|---|
| 8 | Product detail (PDP) | `/product/[id]` | UPDATED — delivery window + price breakdown |
| 9 | Shopping cart | `/cart` | UPDATED — doubles as swipe-to-cart dashboard, itemised fees |
| 10 | Multi-gateway checkout | `/checkout` | — |
| 11 | Order milestone tracking | `/orders/[id]` | — |
| 12 | Wishlist | `/account/wishlist` | — |
| 13 | Order history | `/account/orders` | — |
| 14 | Review & ratings submission | `/orders/[id]/review` | — |
| 15 | Returns & dispute panel | `/orders/[id]/dispute` | — |
| 16 | Buyer settings | `/account/settings` | — |
| 32 | Shoppable content feed | `/feed` | **NEW** |
| 33 | Profile completion & verification prompt | modal/interstitial, not a route | **NEW** |

### Creator track (9 screens)

| # | Screen | Proposed route | Tag |
|---|---|---|---|
| 17 | Creator registration form | `/studio/register` | UPDATED — upgrades the existing account |
| 18 | KYC verification | `/studio/verification` | UPDATED — includes fee payment |
| 19 | Bank & payout setup | `/studio/payouts` | — |
| 20 | Creator command dashboard | `/studio` | UPDATED — adds "Shop as Buyer" switch |
| 21 | Listing manager catalog | `/studio/listings` | — |
| 22 | Add/edit product listing | `/studio/listings/[id]` | UPDATED — committed delivery window field |
| 23 | Order inbox & fulfilment | `/studio/orders` | — |
| 24 | Secure chat workspace | `/studio/messages` | — |
| 34 | Content studio | `/studio/content` | **NEW** |

### Admin track (5 screens)

| # | Screen | Proposed route | Tag |
|---|---|---|---|
| 25 | Onboarding verification queue | `/admin/verification` | UPDATED — fee payment status |
| 26 | Listing moderation queue | `/admin/moderation` | UPDATED — covers feed content |
| 27 | Dispute console | `/admin/disputes` | — |
| 28 | Global analytics | `/admin/analytics` | — |
| 29 | Promotions & logistics configurator | `/admin/operations` | UPDATED — delivery compliance view |

Total: 34 screens (9 public + 11 buyer + 9 creator + 5 admin).

---

## 3b. End-to-end flow (the 8 bands)

From the flow diagram of 2026-10-02. Each band hands off to the next; screen numbers in brackets.

1. **Arrival and account.** Visitor lands on the homepage as a buyer [1] and browses freely — feed,
   search, Near Me [2, 3, 4, 32]. Nothing asks for an account until they try to save or buy. Then:
   log in [5], sign up [6], or check out as a guest [7]. Sign-up leads to the role question [30] —
   Buyer continues to band 2, Seller branches to band 6.
2. **Discovery to cart.** Two routes in: the product page [8], or a swipe right on a tagged post in
   the shoppable feed [32]. The delivery window and the full price are both shown *before* she
   commits. Custom measurements are saved to the profile for reuse [8, 16].
3. **Checkout, progressive verification, payment.** Only here are the details collected that the
   account never asked for — NIN/BVN where the order needs it, delivery address [33]. Price breaks
   down into item, shipping and fees [9]. Paystack (₦) or Stripe ($/£) [10]. **Money goes to escrow,
   never straight to the maker.** A failed payment keeps the cart.
4. **Maker: acceptance to dispatch.** Accept within 48h or the order auto-cancels with a full refund.
   Then order inbox [23] → chat with numbers masked [24] → in production → ready to ship → courier
   handoff, with FITS booking and paying. If the committed window slips, **compliance flags it before
   it is late, and the buyer — not the maker — decides whether to wait.** If she won't: full refund,
   and the maker's on-time rate takes the hit.
5. **Delivery, money and disputes.** Escrow releases on confirmation or automatically on **day 7**;
   payout within 24h. Then review [14], wishlist/follow/re-order [12, 13]. A dispute [15] freezes
   everything: maker has 48h to respond, then an operator rules on log, spec and photos [27].
6. **Becoming a creator, on the same account.** From [30] or the "Become a Creator" link [31] →
   creator profile [17] → KYC [18] → **verification fee**; unpaid means setup continues but selling
   stays locked → payout setup [19] → ops review [25] → approved gives badge and visibility.
   No second email, no second login.
7. **Listing products and posting content.** Two things a creator publishes: products [22] (photos
   up to 10, committed dispatch and delivery window, shipping scope) and behind-the-scenes posts
   [34] tagged with those products for swipe-to-cart. **Both pass the same moderation queue** [26].
8. **One account, two surfaces.** A creator shops with the login they already have. One button
   crosses from studio [20] to marketplace and back, in both directions.

Two things this flow pins down that the feature list alone does not: escrow auto-releases on **day 7**,
and a slipping delivery window is **the buyer's call, not the maker's**. Both need backend rules, and
both are listed as open questions below.

## 4. Open questions

1. **Creator page URL** — `fit.ng/creators` vs `fit.ng/studios`, marked TBC in the PDF. Blocks Screen 31
   and collides with the existing `/creators` marketing page (see note above).
2. **Verification fee** — amount, currency, whether it is refundable on rejection, and whether it recurs.
3. **Delivery-window enforcement** — *answered by the flow:* flagged before it is late, the buyer
   chooses whether to wait, cancelling means a full refund and a hit to the maker's on-time rate.
   Still open: how far ahead "at risk" fires, and what a poor on-time rate costs beyond the number.
4. **Swipe-right on desktop** — the feed is specified as a mobile gesture; the web app needs an
   equivalent affordance.
5. **Escrow release** — *answered by the flow:* on buyer confirmation, or automatically on day 7.
   Still open: whether day 7 counts from courier-delivered or from dispatch, and what happens to the
   clock while a dispute is open.
6. **Maker acceptance window** — the flow sets auto-cancel at 48h and dispute response at 48h.
   Confirm both, since they drive notification scheduling.
7. **Loyalty & referral** — both DEFERRED with structure undefined; confirm they are out of MVP data
   modelling entirely, or whether we reserve the fields now.
8. **Auth screen numbering** — the reset-password pair is missing from the 34-screen checklist
   (see §3).

---

## 5. Built so far

The auth cluster, from the designer's first Figma set (2026-10-02):

| Route | Screen | States built |
|---|---|---|
| `/login` | 5 | default, validation, wrong password with attempts remaining, lockout after 3, offline, submitting |
| `/signup` | 6 | empty, valid with strength meter, field validation, account-exists conflict, submitting, offline, saved-item banner via `?save=` |
| `/forgot-password` | — | request form (prefills from `?email=`), then "check your email" with a 45s resend countdown |
| `/onboarding/role` | 30 | **placeholder only** — sign-up routes here per Band 1; awaiting design |
| `/category/[slug]` | 2 | 8 categories; filters, sort, grid/list, pagination, ship-to market switching, geo banner, empty state |
| `/shop` | 1 | Discovery Hub: hero, craft tray, new from verified creators, trending, feed strip, countries, spotlight, sell CTA |
| `/search` | 3 | Pieces / Creators tabs, typo correction with "search instead for", no-results with "try instead", filters shared with category |
| `/product/[id]` | 8 | gallery, sizes + size guide, custom measurements (saved for reuse), colour, note to creator, can't-ship-here, sold out, added-to-cart popover |
| `/cart` | 9 | one parcel per creator with its own arrival window and shipping, duty line, sold-out and can't-ship lines excluded from totals, empty state |
| `/creator/[handle]` | 4 | cover, follow and share, catalogue with shop shelves and sort, story, reviews with rating breakdown, new-shop "verification in progress" state |
| `/feed` | 32 | posts from followed creators, Everything / New pieces / Making of, post menu (hide, fewer making-of, unfollow, report) with undo, save to a list, offline banner, caught up, follow-nobody introductions, skeleton |
| `/account/wishlist` | 12 | saved pieces and named lists, new list (with link sharing), rename, copy link, add all to cart, price-dropped / only N left / not yet orderable / no longer available, empty state |
| `/checkout` | 7 + 10 | guest details or saved addresses (add, edit, default, label), per-country address rules with a UK postcode lookup, parcels and dates; card with brand detection and specific number errors, bank approval in app or by text code, decline, cancel; Apple Pay, PayPal; pay in naira by Paystack transfer (30-minute account), Nigerian card or USSD |
| `/checkout/done` | — | order number, what each creator does next and when, track or keep shopping |
| `/account/orders` | 13 | second design pass: one card per parcel with status, progress bars and two actions per state; In progress / Delivered / Cancelled and refunds with counts; alert strips (new photos, running late, creator's offer, fix to check); search across all tabs with its own empty state; find an order by number; skeleton; no-orders state; copy tracking with a toast; sidebar badge counts parcels waiting on the buyer |
| `/account/messages` | 24 (buyer side) | one conversation per parcel, unread dot, quick replies, photo attach, phone numbers and emails masked before sending |
| `/orders/[id]` | 11 | order overview, one card per parcel; signed out it is the guest page with "Make an account in one step"; a signed-in one-parcel order goes straight to its parcel |
| `/orders/[id]/[parcel]` | 11 | the tracker: timeline before it ships (accepted, being made with the latest photos, running late with wait or cancel), DHL view once shipped (route, updates, arriving, not going to be in), next step once delivered, complete or refunded |
| `/orders/[id]/[parcel]/…` | 11, 14, 15 | `messages`, `updates`, `new-date`, `cancel`, `cancelled` (refund timeline, ready to ship instead), `confirm`, `review` (overall and four aspect ratings, headline, photos; then "your review is live" with follow), `again` (same choices, price change, changed measurements), `problem` (two steps, measurement check, preferred remedy; "it never came" goes to DHL's record), `case` (waiting, two offers, FITS deciding, return label, back to check, reopen, missing, closed) |
| `/orders/[id]/receipt`, `/help`, `/welcome` | — | printable receipt with refunds; help topics that answer for this order's parcels; account created from a guest order |
| `/account/wishlist` | 12 | second pass: lists column with inline new list, sort, badges (price dropped, only N left, sold out, can't ship, not yet orderable, bought by a friend), heart menu to add to lists or remove, remove with undo, list view with share / rename / add all, share panel (copy, WhatsApp, email, Instagram, more; gift buying, sizes, link on/off), empty state |
| `/l/[slug]` | 12 | a shared list for anyone with the link: owner's note, taken pieces, the owner's letter size, buy as a gift |
| `/account/following` | — | followed creators with latest pieces and what's new, mute new-piece alerts, unfollow with undo, search, empty state with creators popular in the ship-to country |
| `/account/measurements` (+ `/edit`, `/new`) | 16 | profiles for the buyer and people they order for, cm or inches, fit preference, orders the measurements were used on; edit with a guide per field and a check for slips ("that's double your last hips"); add someone and send them a link; empty state |
| `/account/addresses` (+ `/edit`, `/new`) | 16 | address cards with default, remove with undo, add tile; edit with country, postcode lookup, courier note, default switch, delete |
| `/account/payments` (+ `/add`) | 16 | saved cards (default, expired, new), remove confirm, gift card balance and redeem; add a card with live preview, bank approval or text code, decline |
| `/account/settings` | 16 | notifications by channel, email, phone, password, Google sign-in, devices, data request, personalised picks, delete account (blocked while an order is open) |
| `/logged-out`, `/gift-cards` (+ `/sent`) | — | logged out (or deleted); buy a gift card with amount, design, recipient, message and send date; scheduled or sent confirmation with date change |
| `/regions/[slug]`, `/editorial/[slug]`, `/editorial/spotlight/[slug]` | 1 | a region's crafts, creators and pieces; a story with "shop this story" and subscribe; a creator spotlight with follow and shop |
| `/checkout` payment step | 10 | gift card balance applied first, then saved cards, with "Pay the rest" and the summary showing "To pay" |

The category page (Screen 2) also gained the second design pass: white category row, a loading
skeleton while the ship-to market is read, and a "no pieces match" panel that names the filters
ruling everything out and counts what removing each brings back. The header search suggests
phrases, creators and pieces as you type.

Cart, saved pieces and measurements live in `ShopperProvider`, held in the root layout and
remembered in `localStorage`. Search is a local stand-in in `web/src/lib/search.ts`; parcel, duty
and total rules are in `web/src/lib/cart.ts`.

Shared pieces live in `web/src/components/auth/`; rules in `web/src/lib/auth-validation.ts`;
mock accounts in `web/src/data/accounts.ts` (`amara.obi@gmail.com` / `fitslagos1` signs in,
and is also the address that triggers the sign-up conflict).

The marketplace adds `web/src/components/marketplace/`, the catalogue in
`web/src/data/marketplace.ts`, markets and currency in `web/src/data/markets.ts`, and the filter
and sort rules in `web/src/lib/marketplace-filters.ts`.

**Ship-to market is the spine of the category page.** Choosing a country changes prices and
currency, the "Shipping to X, all in" promise, the "Arrives in X within" filter heading, the
"Ships to X" toggle, and which pieces that toggle keeps. It is held in `MarketProvider` and
remembered in `localStorage`, so one choice follows the visitor around. Prices are stored in GBP
and converted at render; a real build should price per market instead, because a floating rate
would make the same piece cost a different amount day to day.

Decisions taken from the designs, all worth confirming:

- **Login offers Google and Facebook; sign-up does not.** That is what the designs show, and it is
  what is built. If it was not deliberate, sign-up needs the same two buttons.
- **The error copy reveals whether an account exists** ("That password doesn't match", and the
  sign-up conflict card naming the join month). This is a deliberate usability-over-enumeration-
  resistance trade, so it should be a conscious one. Password reset deliberately does *not* leak:
  it reports success for any address.
- **The category frames arrived in two versions**, one on cream and one on black. The black ones
  put dark-green titles and prices on a near-black background, around 1.3:1 contrast, and five of
  the six were identical repeats of one frame. Built as the cream version; if a dark theme is
  genuinely wanted, the text tokens need redefining, not just the background.
- **Facet counts are the designer's illustrative numbers** (412 dresses, 612 from Nigeria) while
  the result count is derived from the real mock catalogue of 24 pieces. So the sidebar says 412
  and the heading says 8. Wire both to the same source once a search backend exists.
- **Duty is a placeholder rate per market** (10% of pieces plus shipping for the UK). It matches
  the designs' one-piece cart (£3.60) but not the two-piece one (designs say £6.40, the rule gives
  £7.00), because the designer's figures do not follow a single rate. Needs a real duty source.
- **Sold out has no live trigger yet.** Set `soldOut: true` on a product in the fixtures to see the
  product page and cart states; a real build needs stock from the backend.
- **Shop verification and the verified badge are two things.** The storefront designs show a new
  shop as "verification in progress" with ordering closed, while the spec's verified badge is a
  paid visibility boost. Built as `identity: "pending" | "confirmed"` (gates ordering on the PDP,
  cart and cards) alongside the existing `verified` badge. Confirm that reading.
- **Awa Diop is the pending shop**, following the storefront designs, so Awa's pieces now show
  "Not yet orderable" and no ratings everywhere — earlier search designs showed Awa as verified.
- **Storefront copy avoids pronouns** ("In Yinka's words" rather than "In her words"), since
  creators have not told us theirs. Worth adding a pronoun field to the creator profile if the
  designs want them.
- **The storefront video/post feed tab** from the spec's Screen 4 note is not in these designs and
  is not built.
- **The feed designs are a post feed, not the swipe-to-cart video feed** the feature list
  describes for Screen 32. Built as designed; the `/shop` feed strip still links to
  `/feed?clip=…`, which this page ignores. Decide whether video clips join this feed or live
  elsewhere.
- **Saved pieces no longer need an account.** Hearts always worked signed out, but the header
  sent signed-out visitors to sign-up instead of their saved list. Both now go to
  `/account/wishlist`, which says "Saved on this device" with a log-in link when signed out.
- **List share links are not real yet.** "Copy share link" copies a URL that only works on the
  owner's device, because lists live in `localStorage`. Sharing needs accounts and a backend.
- **Saved-piece alerts are promised but not built.** The empty state's copy ("We'll tell you if
  the price drops…") comes from the design; nothing sends those notifications yet.
- **Sized pieces can't be added from a list in one tap.** Their card says "Choose size" and opens
  the product page, and "Add all to cart" skips them and says how many need a size.
- **Guest checkout shares `/checkout`** instead of living at `/checkout/guest`. A signed-out
  buyer gets the guest form on the delivery step; everything after is identical.
- **Payments are a stand-in.** Every valid card goes to the bank-approval screen and approves
  after four seconds (or with any 6-digit text code). Card `4000 0000 0000 0002` — Stripe's own
  decline test card — is declined. Apple Pay, PayPal, transfer and USSD succeed when confirmed.
  The design's card number (…4417) fails the Luhn check, so it shows as invalid; use
  `4921 8832 1190 4419` to try it.
- **Paying in naira from abroad converts the destination total**, so a UK order's £76.40
  becomes ₦152,800 at the mock rate, duty included. The "rate locked for 15 minutes" is copy only.
- **Totals differ from the checkout designs by the duty rule** noted above: the designs show
  £6.40 duty on the two-parcel order, the placeholder rule gives £7.00.
- **The address form has an optional "Call it" field** (Home, Work…) that the design lacks;
  without it there is no way to get the saved-address names the delivery step shows.
- **"Track this order" goes to `/orders/[id]`**, built in the purchases pass below.
- **Next-step copy names the creator** ("Yinka makes it, with progress photos") where the design
  used "She" and "He".
- **Order states come from a mock history.** Signing in as `amara.obi@gmail.com` shows eight
  demo orders covering every state, including an open case with an offer (FT-20198) (`web/src/data/orders.ts`, dated relative to today). Orders
  placed through checkout wait for the creator and, with nothing to accept them, are refunded
  automatically after 48 hours — the promise the page makes. The buyer's own actions (confirm,
  wait, cancel, report, review) are saved and change the page.
- **Rules the designs imply, now in code:** a delivered parcel confirms itself after 7 days; a
  late parcel counts as "happy to wait" after 3 days without an answer; a refund is the piece
  plus its parcel's delivery and duty.
- **Problems are cases, at `/orders/[id]/[parcel]/case`** rather than the spec's
  `/orders/[id]/dispute`, since the designs treat them per parcel. Old inline reports saved on a
  device read as "not as described" cases.
- **The other side of a case is a stand-in, timed in seconds** (`web/src/lib/cases.ts`): the
  creator replies 20s after a case opens, FITS decides 30s after it's asked or a case is reopened,
  a return takes 30s each way, and DHL's doorstep check 30s. The dates the buyer is shown use the
  real rules: 48h for the creator, 4 days to pick an offer, 5 days for FITS (7 when reopened), a
  week to post a return, a week to check a fix, 2 working days for DHL.
- **Rules picked where the designs show one example:** the creator's partial offer is 30% of the
  piece price; FITS sides with the buyer's preferred remedy; a fix that fails twice is refunded in
  full and the piece kept; DHL that can't prove delivery means a full refund.
- **Measurements in a fit case are bust, waist, hips and length** — what the product page
  collects — not the sleeve, chest and shoulder the designs show.
- **Things that need a backend are honest about it:** "Download label" prints the label and a
  separate "Dropped it at DHL?" records that it was sent; "Start a chat" and "Email" open an
  email to help@fits.ng with the order number; "Not going to be in?" links to DHL's own page;
  messages are saved on the device and creators don't reply; photos are counted, not uploaded.
- **The account pages' data lives on the device.** Signing in as `amara.obi@gmail.com` fills in
  saved pieces, three lists, four follows, three addresses, two measurement profiles, two cards and a
  £25 gift balance (`web/src/data/account.ts`), once, and only where nothing is set already.
- **Shared list links carry the list in the link**, since lists can't be read from another device
  yet. The link is a snapshot: changes after sharing need a new link. "Buy as a gift" adds the
  piece to the buyer's cart with a note; delivering to the list owner's address without showing it
  needs a backend.
- **Measurements are kept in centimetres**, shown in either unit. Saving "Me" also updates the
  four numbers the product page uses (bust, waist, hips, and the existing length). The measurement
  invite link isn't real yet; the profile waits with "Waiting for Tolu".
- **Cards are a stand-in for Stripe**: the bank approves after about four seconds, or with any
  6-digit text code; `4000 0000 0000 0002` is declined. The design's card number fails the Luhn
  check; use `4659 1052 8810 1887` to see the Monzo card. The issuer comes from a short table of
  card prefixes.
- **Gift codes**: `FITS-GIFT-2026` adds £20; a gift card bought on the device can also be redeemed
  there. Gift cards are paid with a saved card, and the balance is held in pounds and converted
  for other currencies (not naira) at checkout.
- **Making an address the default switches the ship-to country**, so the copy "used for prices and
  delivery dates" holds. Changing email sends a confirmation link (not sent anywhere yet); deleting
  the account logs out and is otherwise a stand-in.
- **Region, story and spotlight counts are real** (from the 34-piece catalogue), so Kano shows one
  creator and five pieces rather than the design's 38 and 412.
- **Copy avoids pronouns** for list owners and invited people ("Ifeoluwa's size: M", "Send Tolu a
  link to fill in their own") where the designs used "her" and "his".
- **Open cases sit under "Cancelled and refunds"**, as in the designs, since what happens to the
  money is the point of them.
- **Account sidebar links that are not built yet:** My measurements, Delivery addresses,
  Payments, Settings. "Following" goes to the feed, where follows are managed.
- **Copy names the creator** ("Yinka confirms the piece can be made to your sizes") where the
  designs used "She'll confirm she can make it".
- **Canada was added as a ship-to market** because the "can't ship" designs use it. Only a few
  shops send there, so most pieces show that state.
- **Delivery windows are shown as a span** ("Arrives in 12–14 days") against the single committed
  window the feature list describes. Confirm whether the creator commits to a range or one date.

### Creator log-in (2026-11-19)

| Route | Screen | States built |
|---|---|---|
| `/studio/login` | 20 (way in) | default, field validation, wrong password with tries left (5, then a 15-minute pause), offline, submitting; "Keep me logged in" off keeps the session for this browser session only |
| `/studio/login/verify` | — | 6-digit code to the masked phone, paste and autofill, resend countdown, wrong code with tries left, used up after 3 with "Send a new code", send by email instead, "Wrong number?" help, trust this computer for 30 days |
| `/studio` | 20 (setup) | "Welcome back" checklist: steps left, minutes left, progress, done / next / to-do steps; a buyer-only account sees "No shop on this account yet"; signed out goes to `/studio/login` |
| `/studio/dashboard` | 20 | getting ready (setup or in review: banner, "While you wait" checklist, ₦0, drafts, shop link with copy), just opened (no orders yet, live products), loading skeleton, open (needs you today, withdraw, pending, orders, views, sales chart, orders in progress, best sellers, latest reviews), urgent (red banner, auto-cancel / case / late cards, late orders), date range menu, notifications (filters, unread, mark all read), account menu, paused (still to finish, saved while paused, new followers, Reopen now), offline (banner, faded figures, withdraw off) |
| `/studio/notifications` | — | grouped Today / Yesterday / Earlier, unread tint and dot, one action per unread item (Review, Open case, View, Reply), filters with unread counts (kept in `?show=`), "N unread in Money", mark all as read, all caught up; the header bell shows the unread count and a dropdown of the latest five |
| `/studio/notifications/settings` | — | now redirects to `/studio/settings/notifications` |
| `/creator/[handle]` (own shop) | 20 | signed-in creator on their own storefront: "the way buyers see it" bar with market switch, Edit shop, Back to studio; Follow replaced by "Follow · it's your shop"; shop photo and banner |
| marketplace header | 20 | "You're shopping as Fatima — same login…" bar with orders waiting and Back to studio, on every marketplace page for a signed-in creator |
| `/studio/settings` | 16 | hub of nine cards with live status (profile 3 of 4, payouts active or changing, ships to N countries, policies set, verification, alerts, holiday, two-step, close), NIN-expiry banner; old `?tab=` links go to the section |
| `/studio/settings/profile` and `/banner`, `/photo`, `/link` | 16 | banner and photo, name, link that follows the name with taken-link suggestions, story, place, up to three crafts (changes reviewed), "How buyers see it" card, unsaved-changes bar, old link redirects for 90 days; banner editor (drag, zoom, computer and phone previews, too-small photo with Use it anyway — `?demo=small`), photo editor (circle crop, three sizes, remove), change just the link |
| `/studio/settings/payouts` and `/change`, `/started` | 16 | paid-into account with Change, timing, currency, statements, two-step rows, next payout and money held (from the live orders); change: bank or mobile money, name check, someone else's account (AISHA M. BELLO), texted code with From/To, then the 48-hour wait with "This wasn't me — cancel it" (locks payout changes) |
| `/studio/settings/shipping` and `/countries`, `/address` | 16 | pickup address, packing time, ships-to switches (Nigeria always on; turning off a country with an open order asks first, otherwise off with undo); add countries (search, couriers and buyer costs, unavailable ones, most-asked-for chips); change pickup address with the booked-pickup note |
| `/studio/settings/policies` and `/edit` | 16 | custom orders, returns and care with Not set; edit with return-day chips, wording that takes away buyer protection underlined with "Try this instead", preview on a product page, offline save waits and sends when back online |
| `/studio/settings/verification` and `/upload` | 16 | verified maker card, days left on the NIN slip, upload with the readable check, being checked (done after 45 seconds), badge renewed; `?demo=expired` (orders paused, ID types, WhatsApp help) |
| `/studio/settings/notifications` and `/quiet` | 16 | alerts by SMS, push and email (problem reports always on, tips not by SMS), warning before turning off SMS for new orders or the 12-hour reminder, sent-to card, quiet hours (times, days, still send the 12-hour reminder), `?demo=loading` |
| `/studio/settings/holiday` and `/back` | 16 | two-month calendar, pre-order, pause payouts and auto-reply switches, a line for buyers; accepted orders still being made (finish first, ask for a new date, start after shipping); scheduled (days to go, what buyers see, change, cancel); on (banner across the studio, pre-orders, messages, paid out, end, extend, edit auto-reply); welcome back with pre-orders to accept |
| `/studio/settings/security` and `/password`, `/phone`, `/two-step`, `/two-step-off`, `/devices` | 16 | phone, email, password, two-step switch, signed-in devices, sign out everywhere else; `?demo=alert` (new sign-in from Lagos: it wasn't me / that was me); change password (checks, strength, really changes the log-in password on this device and signs other devices out); change phone with a code; turn on two-step by SMS, WhatsApp or an app, then ten backup codes (download, print, copy); turn it off with a code |
| `/studio/settings/close` and `/reopen`, `/back` | 16 | can't close yet (open orders, money held, cases, holiday mode instead); Tunde or `?demo=clear`: what happens, reasons, type the shop name; closed page (sidebar says Closed); reopen with pieces and followers switches; welcome back with the shop link |
| `/studio/payouts` | — | now redirects to `/studio/settings/payouts` |
| `/studio/payouts/change` | — | now redirects to `/studio/settings/payouts/change` |
| `/studio/earnings/withdraw` | — | amount with chips and checks, account, fee, code for over ₦200,000 on an untrusted computer, sent (reference, receipt via print), bank refusing (`?demo=bank-down`: retry, another account, leave it), paused after an account change, offline |
| `/studio/help` | — | search with top answer, six topics, talk to us, open cases |
| `/studio/messages` | 24 | second pass: one conversation per buyer; All / Unread / Needs reply / Archived with counts, needs-reply banner, loading, empty state; search across names, orders and words with highlights and a no-match state; order card (job sheet or review), several orders as chips with "Replying about"; day headings, progress photos, buyer photos (full size, save to job sheet, download); saved replies above the box; photo uploads with progress; phone numbers caught before sending (send without it, or edit); not sent with retry or delete (`?demo=drop`); waiting for connection offline; request to pay outside FITS with a ready reply and Report this; reported (under review); archive with undo, move to inbox; closed after 30 days; mute, mark as unread |
| `/studio/messages/replies`, `/away`, `/report` | 24 | saved replies (edit, add, delete, reorder by drag or arrows, first four show, {name}); away reply (on/off, dates from holiday mode, message, after hours, buyer preview); report a conversation (reasons, note, mute) |
| `/studio/logged-out` | — | logged out with the shop still open, log in again, log out on all devices |
| sidebar Copy | — | copies the shop link, "✓ Copied" in the sidebar, Share your shop dialog (WhatsApp, Instagram, Facebook, QR code) |
| `/studio/orders` | 23 | To accept / Making / Ready to ship / Shipped / Done with counts, loading skeleton, first-order empty state, filters (due this week, custom size, abroad, in Nigeria, has a message; Done: paid, cancelled, refunded with the month's total), search across all tabs with no-match help, print job sheets, holiday mode |
| `/studio/orders/[id]` | 23 | new order (spec, note, dates, accept, ask a question, decline); multi-piece (accept both or only one); just accepted; being made (progress photos and the buyer's reply, change request, running late); new date asked with 24h answer clock, then happy to wait (`?demo=wait`), no answer (`?demo=noanswer`) or cancelled (`?demo=cancel`); ready; shipped with tracking; delivered with the payout clock; paid with review and public reply (edit, delete), receipt, share review; declined; cancelled by the buyer; offline with photos and messages waiting to send |
| `/studio/orders/[id]/…` | 23 | `decline` (reasons, tip), `photo` (upload progress, line for the buyer, post to feed, saved offline), `new-date` (+2/+4/+7 or a date, reason, note), `change` (same price, extra amount with the buyer's currency, keep as ordered), `ship` (parcel, pickup or drop-off, waybill, sealed-parcel photo, handed over; `?demo=courier-down`, `?demo=missed`), `pickup` (move the slot), `messages`, `question`, `receipt`, `job-sheet` |
| `/studio/orders/job-sheets` | 23 | printable sheets for every order being made |
| `/studio/products` | 21 | Live table (price and what you keep, stock or making time, views, saves, orders, live switch, row menu), sort, loading, low-stock warning, search across tabs with a no-match state (see deleted, add it as a new piece); In review (new piece, or a change while the live version stays on sale), Sent back with the review note, Drafts with progress, Paused, Sold out, Deleted (restore for 30 days, via `?tab=deleted`); select several to change making time or price by %, pause or delete (pieces with open orders are kept) with undo |
| `/studio/products/[id]` | 21 | live switch, views / saved / orders / rating, 30-day views and saves chart, latest review, edit, see as a buyer, duplicate, stock, pause, delete |
| `/studio/products/[id]/…` | 21, 22 | `edit` (Photos with cover and reorder, Details, Sizes and colours, Price with what you keep and the savers note, Making time, Shipping; unsaved-changes bar; leave warning with save and leave, keep as draft for 7 days, discard; photos, title and description go to review, the rest is instant; offline saves on the device; drafts send for review once complete), `preview` (buyer's page with prices per country), `stock`, `sold-out` (add stock, make to order, keep sold out), `pause` (reason, bring back on a date), `delete` (blocked while an order is open) |
| `/studio/posts` | 34 | Live grid (video or photos, pinned, views, likes, saves, orders), sort, loading, first-post empty state; In review, Sent back (with the review note, and posts removed by FITS), Drafts, Scheduled (change time, post now); warning and card badge when a tagged piece is paused or sold out |
| `/studio/posts/new` and `/studio/posts/[id]/…` | 34 | `new` (making-of, new piece, back in stock, your studio), `media` (video upload with progress that carries on across steps, trim to 60 seconds, cover frame, sound; photos; upload stopped with try again, Wi-Fi later, another video — `?demo=drop`), `caption` (no links, numbers or WhatsApp; tagged pieces; craft tags), `pieces` (search, up to 4, drafts can't be tagged), `preview` (feed card with prices per country), `when` (after approval or a chosen time in UK time with the Nigeria time, pin, tell followers, WhatsApp link; offline: saved and sent on reconnect), `sent`, `edit` (caption goes to review, pieces instant; resend a sent-back post), `hide` (out of the feed or everywhere), `delete` (with undo) |
| `/studio/posts/[id]` | 34 | just approved (live banner, first numbers, share link); full numbers (views, likes and saves, new followers, orders and money, views by day, pieces tapped, where viewers are; pin or unpin, share, hide or show again, delete); taken down by FITS with the rule and an appeal |
| `/studio/earnings` | 19 (part) | Overview (paid to you, paying today, held, paid by month, next payouts), a month, this year, last 30 days or chosen dates (closed month: paid, sales before fees, fees and refunds, top pieces), loading, first-payout explainer; Held (worked out from the live orders, frozen case with `?demo=case`), Payouts (`?demo=returned` with try again / another account, `?demo=holiday`), All money in and out (payouts, refunds, adjustments; CSV download; empty month), Statements; `?demo=noaccount`, `?demo=checking` (also real after a payout account change), `?demo=first`, offline |
| `/studio/earnings/[entry]`, `/statement/[month]`, `/fees` | 19 (part) | payout receipt (buyer abroad: pounds, duty, rate on the day), refund and adjustment pages, printable monthly statement, fees calculator with commission by category |
| `/studio/reviews` | 20 | rating and the three part scores, tabs (needs a reply, all, with photos, 1–3 stars), search with highlights, piece filter (with star bars and a nudge to pieces below 4.5), sort, inline reply editing for 24 hours then locked, delete with undo, quick thanks, share, feature and unfeature photos, reported reviews with their timeline, loading (`?demo=loading`), Tunde's empty shop, a new review arriving (`?demo=new`, or when Halima's order FT-20366 is paid out here) |
| `/studio/reviews/[id]` and `/reply`, `/report`, `/feature` | 20 | one review with the report outcome (kept, part hidden, removed); a buyer changing a review (`/studio/reviews/tolu?demo=updated`) with write a new reply or keep it; reply with quick-reply chips and phone-number blocking (remove the number and post, or message the buyer); report with four reasons, decided after 45 seconds; feature a photo on the piece, the shop row or posts |
| `/studio/reviews/rating`, `/studio/reviews/piece/[id]` | 20 | how the rating works, the badge and the review rules; a piece worth a look (Coral collar, short: part scores, what buyers say, things that help) |
| `/studio/register`, `/verification` | 17–23 | **holding pages** with the studio sidebar until their designs arrive |

- **Demo creators:** `fatimabello@gmail.com` / `beadskano26` is part-way through setup (profile and
  identity done, fee next). `tunde.adeyemi@gmail.com` / `adirestudio7` has a finished, open shop and
  lands on the dashboard.
- **The log-in code is always `246810`** until an SMS provider is wired up. A trusted computer skips
  it next time.
- **The code is asked of every creator on a new device.** The design's reason ("Your shop has payouts
  attached") only shows when payouts are set up; otherwise it says the shop is linked to this login.
- **Routes are `/studio/login…`, not `/login…`** as the design's address bar shows, so the buyer log-in
  stays as it is. "Back to sell.fits.ng" and "Open a shop" go to `/creators` until a sell landing exists.
- **The panel photos are cut from the design file** (`public/studio/`). Swap in the originals when
  available.
- **Which dashboard shows comes from the shop's stage.** Fatima is in setup, so "Skip to my studio"
  shows "Get your shop ready" with a finish-setup banner (the design's banner is for a shop in
  review). Tunde's shop opened today. `?demo=review|new|open|urgent|paused|loading|offline` on
  `/studio/dashboard` shows each designed state; the busy ones only for a shop with orders (Fatima).
  "Reopen now" really reopens the shop on this device; going offline really shows the offline state.
- **The date range menu lists Today, Last 7 days, Last 30 days, Last 90 days, This year.** The design
  shows only the first and last; the middle three are a guess. Figures for each are demo numbers.
- **Product photos are cut from the design file** (`public/studio/`), and the bridal set reuses the
  collar photo.
- **The top bar stays above the sidebar.** The dashboard export has no header, but its notification
  and account menus hang from one.
- **"What we check"** opens a short list (ID matches the payout name, own photos, prices and delivery
  times filled in). That list is not in the designs; confirm it.
- **Copy names people instead of "her" and "she's"** ("Send Ifeoluwa a new date", "Amara is
  refunded"). Buyer review text is kept word for word.
- **Notification filter counts are counted, not copied.** The design shows Orders 2 and Shop 1; with
  Amara's message filed under Orders the page shows Orders 3 and no count on Shop. Filters with nothing
  unread show no number, including after "Mark all as read" (the caught-up design still shows them).
- **The header dropdown keeps four filters**, so reviews show under Shop there; the full page has a
  Reviews filter.
- **Notification settings and read state are held on this device** until there is a backend.
  "Change" under Where we reach you goes to the account security settings.
- **Fatima's demo is a mix.** Her login and setup screens show a shop still being set up, while her
  notifications and the `?demo=` dashboards show a busy, open shop. The sidebar follows her real
  stage, so it says "Setting up" on the notifications pages.
- **Payout stand-ins:** account `0690112734` comes back as BELLO TEXTILES LTD (the mismatch); any other
  10 digits come back in the creator's own name. The code is `246810`. Withdrawals take ₦ off the
  dashboard on this device; `?demo=bank-down` makes the bank refuse the first try.
- **"Log out on all devices"** can only forget the trusted computers on this device until there is a
  server. "WhatsApp us", "Chat here" and "Email support" say the support lines aren't connected yet.
- **QR code** in Share your shop says a printable code is coming; there's no QR generator in the app.
  Instagram opens profile settings, since Instagram has no share link.
- **The storefront keeps the catalogue's own pieces** (colour tiles) rather than the design's five
  photographed ones; the shop photo and banner are the design's.
- **Holiday dates drive the shop's state:** a pause from a later date starts by itself on that day,
  and the shop reopens on the back-on date.
- **Earnings and Withdraw disagree.** The earnings designs pay automatically ("no need to withdraw"),
  while the account-menu designs have a Withdraw screen and the dashboard a Withdraw button. Both are
  built; one needs to go.
- **Earnings history is a fixed record** (Aug–Nov) with four paid orders added to the orders data
  (FT-20384, FT-20359, FT-20349, FT-20301) so receipts can open their order. What's held is worked out
  from the live orders, so it changes as orders move; orders paid on this device join as paying today.
- **Payout account follows Payout details** (GTBank ••21 in the demo), not the design's Moniepoint ••21.
- **The design's July statement is left out**, since the period menu says August was the first month.
- **Abroad payouts use the rate on the day the buyer paid** (₦2,400 in the design), so the earnings
  figures don't match the ₦2,049 used for price previews elsewhere. One rate source is needed.
- **Reviews figures don't add up in the designs.** The star bars (76/6/2/1/1) average 4.80, not 4.9,
  and the per-piece ratings average 4.81. The shop rating is kept as the stored 4.88 from the design
  ("went from 4.88 to 4.91") with the bars as drawn; the real figures will come from the server. A buyer
  update now shows 4.88 → 4.90.
- **"Needs a reply"** is worked out as: no reply yet, not reported by you, and either 1–3 stars or from
  the last 3 days. That matches the designs' counts (Tolu and Amara, not Ngozi or Chioma).
- **Reviews added to the data:** Yemi T. (the reported 1★ "never ordered" review; the design used Kemi's
  name twice), Funmi B. (a 3★ for the short coral collar), Aisha B. and Zainab M. (the "clasp is a bit
  stiff" review the search design gave to Amara).
- **Coral collar, short is now a product** (₦42,000, 6 reviews, 3.7★), since orders and earnings
  already sold it. Stacking cuffs are 5.0★ from 18 reviews, the brass cuff has 9, the coral earrings
  4.6★ from 5 and the brass hoops 7, to match the reviews designs. The dashboard shows 86 reviews.
- **Copy:** "Thank her with a quick reply" became "Thank Amara with a quick reply", and "Tolu A. updated
  her review" became "Tolu A. updated the review" (no pronouns). Buyer quotes stay as written.
- **Posts are kept on this device.** Counts come from Fatima's 11 demo posts (6 live) rather than the
  design's 14. Posts sent for review are approved after 45 seconds; caption changes clear after 45
  seconds. Video uploads are simulated (progress, `?demo=drop` stops at 72%); a chosen video plays in
  the previews for that visit only, and the cover is picked from stand-in frames rather than the video.
- **Post data differs from the design where it would contradict itself:** the scheduled post is set
  for 29 Nov so it's still in the future; the removed "Bridal set" is listed under Sent back with a
  "See why" link, since the design doesn't show where taken-down posts live; "Back in stock: brass
  hoops" is a live post so the hide screen has something to hide.
- **The paused-piece warning on Posts follows the real piece state:** pause the coral collar in
  Products and the warning and card badges appear.
- **Products are kept on this device.** Counts come from Fatima's 11 demo pieces (5 live) rather than
  the design's 24. Pieces sent for review are approved after 45 seconds, and changes in review clear
  after 45 seconds, standing in for the review team. Photos added are shrunk and kept on the device.
- **Product data differs from the design where it would contradict itself:** the paused piece is a
  separate "Coral layered necklace" (the design pauses the live collar), Brass hoop earrings are sold
  out only (the design lists them live as well), and the piece in review is "Brass collar, twisted"
  because "Brass collar, plain" already has an order.
- **"Pause this piece" from a declined order** now opens the pause page with "Out of materials" picked.
- **"+ Add a piece" opens a blank draft in the editor**; the add flow itself isn't in the designs.
- **Similar-price range on the Price tab is worked out from the piece's own price** until there's
  market data.
- **Messages are kept on this device.** Order pages' Messages and Question screens read and write the
  same conversations as the inbox. The sidebar count is conversations unread or waiting on a reply, so
  opening Ifeoluwa's thread takes it from 3 to 2.
- **Messages data differs from the design where it would contradict the orders data:** Zainab's order
  is still ready to ship, Kemi's is delivered (so her thread stays open) and Tolu's archived, closed
  thread shows the 30-day rule. Ngozi's second order is FT-20402 rather than an earrings order.
- **Away reply has its own page** at `/studio/messages/away`, linked from Saved replies; the design
  doesn't show how it's reached.
- **Help's open case** is a fixed demo case until cases come from a service.
- **Order clocks are shortened for the demo:** a handed-over parcel is delivered after 45 seconds and
  paid out after 90; a new date asked on the device is accepted by the buyer after 30 seconds.
- **Order figures are counted from the demo orders** (8 open, 3 to accept…) rather than the design's
  14 and 2. Commission is 8% throughout, as the designs show for jewellery.
- **The barcode on the waybill is drawn by the app**, not the courier's real label.
- **The calendar for new dates follows the designs' late-October dates**, not today's.
- **Holiday mode lists orders still being made while away** and has the pre-order switch from the
  orders designs. It now has its own Shop settings page.
- **Shop settings is one page per section** under `/studio/settings/…`; Payout details, Change account
  and Notification settings moved there and their old addresses redirect.
- **New payout accounts wait 48 hours and money keeps going to the old account meanwhile** (the
  settings designs), replacing the earlier "payouts pause for 24 hours" (account-menu designs).
  Withdraw no longer pauses. Account `0987654321` comes back as AISHA M. BELLO and `0690112734` as
  BELLO TEXTILES LTD; anything else is in the creator's own name.
- **The payout account stays GTBank ••21** (the design shows Moniepoint ••21 on one screen and
  GTBank ••789 as the new account).
- **Fatima counts as verified in settings** because her ID check is done, though her sidebar still says
  "Setting up" from her stage (the settings designs show "Verified ✓").
- **Settings figures differ between screens in the designs:** followers are 1,840 on the close screen
  and 412 on the reopen screen, and closed shops are kept 30 days on one screen and 90 on another. The
  app uses 1,840 followers, 24 pieces and 30 days throughout.
- **Order due dates are words, not dates**, so holiday mode lists every order still being made rather
  than only those due while away, and "finish first" asks for them the day before holiday starts.
- **"Most asked for" countries, devices, the strange Lagos sign-in and the ID check are stand-ins**:
  fixed lists until there's data, and the ID is approved 45 seconds after sending.
- **Passwords changed in settings are kept on this device**, and both log-in forms accept the new one.
- **Email "Change" goes to the buyer account settings**, since the login is shared and there's no
  studio design for it.
- **The design's pickup address runs "Kofar Mata" into "Kano"**; it's shown on two lines. The design's
  "ID expires 28 Nov / 30 Nov" is worked out from today (18 days on).
- **Fatima's catalogue shop is already live** in the marketplace data while her studio says it isn't
  open yet. The two demos don't share state.

### Admin (ops) — sign-in, dashboard, search, notifications (2026-12-10)

From the Figma "Webapp (ADMIN)" section, batch 1 of 5. The ops tools live under `/admin` with their own
sign-in, separate from the shopper and studio logins.

| Route | What it does |
|---|---|
| `/admin` | Goes to the dashboard (or sign-in) |
| `/admin/login` | Work email + password, then a 2-step code. Covers wrong password, non-work email, wrong code, locked, unlock requested, new password after unlock, and signed out for being idle. `?demo=wrong\|notwork\|code\|wrongcode\|locked\|requested\|expired` shows each state |
| `/admin/dashboard` | Greeting, four queue cards, today / 7 days / 30 days figures, queue time vs SLA chart, team activity. `?demo=loading\|sla\|clear` |
| `/admin/search?q=` | Every result, grouped, with "Did you mean" when nothing matches. The header search (or the `/` key) opens a quick palette with arrow keys and Enter |
| `/admin/notifications` | All / For me / Alerts / Mentions; the bell opens the same list as a dropdown |
| `/admin/*` (anything else) | A "not built yet" page inside the ops frame, so nav, search and notification links don't 404 |

Decisions:
- **Demo accounts**: chidinma.okafor@fits.ng / opsqueue26 (Verification, Moderation),
  tunde.bakare@fits.ng / opslead26 (Ops lead, Logistics), amaka.eze@fits.ng / opsadmin26 (Admin).
  2-step code 246810, backup code 7KQ2-M4XP.
- **Wrong passwords and wrong codes count together**: 5 in a row locks the account. An unlock request is
  granted automatically after 30 seconds as a stand-in for an admin, then the person sets a new password
  (kept on this device) and enters their code.
- **Idle sign-out** after 30 minutes, or 12 hours with "Trust this computer". Signing in again goes
  straight back to the page you were on and keeps your shift start time.
- **Notifications depend on who's signed in.** The design shows Tunde's; Chidinma and Amaka get their own
  "For me" items so nobody reads a message addressed to someone else.
- **The design's order FT-20402 became FT-20452** so it doesn't clash with an existing studio order number.
- Still to build:
  the account pages behind the menu (change password, 2-step).

### Admin (ops) — creator verification queue (2026-12-10)

All 20 "Verification queue" screens from the Figma QUEUES section.

| Route | What it does |
|---|---|
| `/admin/verification` | The queue, oldest first: All / Over SLA / Resubmitted / Due today / With me, sort, `N` next oldest, `J`/`K` move, Enter opens. `?demo=loading\|empty`. After a rejection it shows what the creator was sent, with 10 seconds to undo |
| `/admin/verification/waiting` | Asked for more info: what was asked, when, and when it auto-closes (14 days, fee refunded) |
| `/admin/verification/[id]` | One case: Identity, Craft, Payout and History tabs (`?tab=`), the checklist, and Approve / Ask for more info / Reject (`A` / `M` / `R`, `←`/`→` between cases). Approve unlocks once identity and craft are ticked, and can open the next oldest straight after. `?demo=flagged` on the craft tab shows the online-match state; `?view=1` looks at a case someone else has without acting |
| `/admin/verification/[id]/ask` | Pick what the creator needs to send; the message writes itself from the ticks and can be edited |
| `/admin/verification/[id]/reject` | Reason (fee refunded or kept follows it) and an optional line |

Decisions:
- **Only the 10 oldest cases are loaded**; the counts (34 waiting, 9 over SLA…) are the whole queue and go
  down as cases are decided. The sidebar count follows.
- **Decisions, ticks and the 10-minute reservation are kept on this device.** Dala Indigo is shown as
  reserved by Tunde.
- **Names changed from the design to avoid clashes with live shops**: the queue's "Kurmi Leather Co." is
  Sokoto Leather House and "Adaeze Crochet" is Udi Crochet Studio (both are already verified sellers in
  search). The appeal is Ikorodu Lace Co., since the design used Lagos Lace House for both a fresh
  rejection and an appeal; the waiting list's second Lagos Lace House is Onitsha Brass Works.
- **Ijebu Beads uses NIN**, as on its case screen (the queue design said Passport).
- **No "her/she" in the interface copy**: "Craft samples are Yinka's", "Yinka's story", "Category Yinka
  applied for". Creators' own words are quoted as written.
- **Photos are cut from the design screenshots** into `web/public/ops/`, as stand-ins until real uploads exist.
- **Dates are worked out from today** (applied, asked, auto-close), so the demo reads the same on any day.

### Admin (ops) — moderation queue (2026-12-10)

| Route | What it does |
|---|---|
| `/admin/moderation` | The queue, reports first and then oldest: All / Products / Posts / Changes to live / Buyer reports / Spot checks (`?show=`), sort, `N` start next, `J`/`K` move, Enter opens. `?demo=loading\|empty`. Under Posts, posts from trusted creators can be ticked and published together |
| `/admin/moderation/[id]` | One item. Products and changes get the standards and craft checklists; posts get caption, tagged pieces and video facts; reports show the buyer's photos next to the listing. `P` publish (unlocks once everything is ticked), `B` send back, `X` remove, `←`/`→` between items. A miscategorised listing (the tote) offers "Publish with the fix" |
| `/admin/moderation/[id]/send-back` | Tick what needs fixing; the note to the creator writes itself and can be edited. The listing stays as a draft, or the live version stays on sale for a change |
| `/admin/moderation/[id]/remove` | Warn, pause or suspend, with the orders affected. Not offered for items that only need a fix |
| `/admin/moderation/[id]/escalated` | What happens after a removal goes to an ops lead, with a link to the lead review |
| `/admin/moderation/lead/accra-weave` | The lead's decision on Accra Weave House: reinstate, keep the creator's own 3 pieces, or suspend. Only Ops lead and Admin accounts can decide; others can read it |
| `/admin/moderation/record/[creator]` | A creator's moderation history (Adaeze Crochet) |
| `/admin/moderation/spot/[id]` | Spot check on something already live from a trusted creator: looks fine, or take down |

Decisions:
- **First listings get a 5-hour SLA**, other items 6 hours. The design shows the 5h 10m first listing as
  "over by 10m" while every other row works out at 6 hours, so this makes both true.
- **The reported live post ("Packing orders for London") is only listed under Buyer reports**, not in
  the main run, since the queue design doesn't show it there. It still counts in the 2 buyer reports.
- **The pending trusted post is "Thank-you notes going out"**, so it doesn't share a title with the
  reported live post. The design's FT-20402 is FT-20419 so it doesn't clash with an existing demo order.
- **Yinka, Dala Indigo and Ijebu Beads are verified here** but still pending in the verification demo.
  The two demos don't share state.
- **`P`/`B`/`X` only work once an item is open.** The queue has no inline actions apart from bulk publish.
- **No "her/she" in the interface copy**, as with verification; creators' and buyers' words stay as written.

### Admin (ops) — disputes (2026-12-11)

| Route | What it does |
|---|---|
| `/admin/disputes` | Open cases, waiting stage first then oldest: Needs a mediator / Waiting on creator / Waiting on buyer / Fix in progress / Closed this week (`?show=`), sort, `N` takes the oldest escalated case, `J`/`K` move, Enter opens. `?demo=loading\|empty` |
| `/admin/disputes/[id]` | One case, with the six stages along the top. Waiting and fix cases are read-only (claim, offer or agreed fix, escrow, the clock). Escalated cases open the mediation view: Evidence / Messages / Order timeline / Both sides' history (`?tab=`), the people, escrow, and the four rulings. A case escalated for no reply (D-1190) shows the escalation first, behind "Open mediation". After a ruling it shows what moved where, the reason and the appeal window |
| `/admin/disputes/[id]/ask` | Ask each side for specific evidence, with a note to both. The SLA pauses; in the demo both sides reply after 3 seconds and the new evidence replaces the old (`?demo=received` shows it straight away) |
| `/admin/disputes/[id]/rule/[kind]` | `partial` (slider and 10/25/50/custom), `full` (who pays return postage, or no return), `remake` (repair or remake, due date, postage), `reject` (needs a reason), `courier` (lost by the courier, D-1190 only). Every ruling goes through a confirm step showing what each side gets |
| `/admin/disputes/d-1182/appeal` | The appeal on D-1182. Only a lead who didn't make the first ruling can decide it (Amaka if Tunde ruled); others see who has it |
| `/admin/disputes/buyers/bola-k` | A buyer with a pattern of cases: flag for trust and safety, add an ops-only note |

Decisions:
- **There's a third escalated case, D-1203** (Bola K. · Adire table runner · Dala Indigo), because the
  buyer-pattern screen goes back to it but the design's list didn't include it. To keep the design's 7
  open, Fix in progress is 2 (D-1171 and a new D-1179, Nupe Glass), and Needs a mediator is 3. The
  held total is worked out from the 7 cases: ₦358,640.
- **The sidebar count and the tab counts go down as cases are ruled** on this device. A remake ruling
  moves the case to Fix in progress rather than closing it.
- **D-1194's full refund is reached through a demo link** ("see it after the 48 hours run out"),
  since in the design it's waiting on the creator with 31 hours left.
- **The appeal works whether or not D-1182 has been ruled on this device**: if not, it uses a sample
  ruling by Tunde from two days ago.
- **Rejecting a claim always needs a reason** written by the mediator; the other rulings start with a
  suggested one.
- **Pronouns**: "What she asked for" is "What Kemi asked for", "the fault was hers" is "The creator — at
  fault", "His measurement notes" is "Measurement notes for this order", "Add a note to her account" is
  "Add a note to Bola's account", "photo of her wearing it" is "photo showed it being worn".
- **Dates are worked out from now** (opened, escalated, due), so the clocks read the same on any day.

### Admin (ops) — delivery windows (2026-12-11)

| Route | What it does |
|---|---|
| `/admin/delivery` | Late and at-risk orders: stat cards, Late / At risk / Courier stuck / Customs / Resolved this week (`?show=`), courier and route filters (route "abroad" covers UK and Canada). The GIG Lagos outage shows as a callout with tell-all and trace-all. `?demo=loading\|empty` |
| `/admin/delivery/[id]` | One order with its timeline and the creator's on-time record. Late orders: nudge the creator (they reply after 3 seconds), log a call, cancel for the creator. Courier stuck: open a trace, chase the courier, tell the buyer, mark lost. Customs: send the invoice, tell the buyer. Resolved orders show what was done. `?demo=unreachable` shows a creator who can't be reached |
| `/admin/delivery/[id]/nudge` | Nudge the creator with a preset or own message; `?to=buyer` writes to the buyer instead |
| `/admin/delivery/[id]/credit` | Give the buyer a goodwill credit (£ for buyers abroad, ₦ at home) |
| `/admin/delivery/outages/gig-lagos` | The courier outage: 38 parcels, 22 waiting for pickup, 16 in hubs, 31 creators; tell everyone at once |
| `/admin/delivery/creators` | Creator reliability: on-time rate and late orders; under 85% shows "Warning due" |
| `/admin/delivery/creators/[creator]/warn` | Send a formal warning (Benin Bronze, Aba Footwear) |
| `/admin/delivery/rules` | When an order counts as at risk or late, and when ops steps in. Only leads can save |

Decisions:
- **Order numbers changed where they clashed with other screens**: FT-20402 is FT-20452, FT-20388 is
  FT-20393, and the outage orders are FT-20444 and FT-20446.
- **FT-20410's creator is Fatima Bello Beads**, matching the studio data, not "Aisha Kurmi" as in the design.
- **Buyer "Amaka E." is Adaku E.**, so the name doesn't clash with Amaka Eze on the ops team.
- **One more late order (FT-20371, Benin Bronze) and four more at-risk orders** were added so each tab
  and the warning screen have something in them.
- **The outage callout on the list is an entry point the design doesn't show**; the design only reaches
  the outage screen from a stuck order.
- **"Asked in time" values were filled in** where the design left them blank.
- **"Tell buyer" marks the buyer as told**; credit is a separate link, not part of the same step.
- **Pronouns**: "Ops can cancel for her" is "Ops can cancel for the creator", "Ask her about waiting" is
  "Ask Halima about waiting".

### Admin (ops) — analytics (2026-12-11)

| Route | What it does |
|---|---|
| `/admin/analytics` | Overview / Sales / Buyers / Creators / Funnel / Operations (`?tab=`). Range menu (Today, Last 7 days, Last 30 days, This month, Last month, This quarter, This year, All time, or chosen dates as `?from=&to=`), Compare (`?compare=1`) adds the previous period under each figure and a dashed line. Each overview figure opens what it counts (`?metric=`). Export (`?export=open`) picks sections and PDF / CSV / both, then shows the file ready to download again or share (`?export=ready`). Funnel splits by Everyone / Nigeria / Abroad (`?segment=`). `?demo=loading\|delayed` |
| `/admin/analytics/sales/[category]` | One category (`fashion`, `jewellery`, `bags-footwear`, `home-art`, `crochet-textiles`, `beauty`): figures, chart, best-selling types and what to do about it |
| `/admin/analytics/creators/[creator]` | One of the top five creators in November: figures, chart, where the buyers are, links to the shop, verification record and cases |
| `/admin/analytics/schedule` | Schedule a PDF report: how often, who to (team names or @fits.ng addresses only), sections. `?edit=` changes or stops an existing one |
| `/admin/analytics/alerts/ng-orders-27-nov` | The Nigerian orders drop during the Paystack outage: email the 412 buyers a link back, mark as explained (which takes the alert off the overview) |

Decisions:
- **The default range is Last month (November)**, not "Last 30 days · 1–30 Nov" as in the design: today is
  11 December, so the design's figures are the last full month. Every other range is worked out from
  November with a weight per month (Aug 0.35, Sep 0.55, Oct 0.82, Nov 1, Dec 1.12), so the figures, the
  change and the chart always agree. Nothing before 4 August 2026 (launch), which gives the "Nothing to
  show for July" state.
- **Buyers, Creators and Funnel are monthly reports** and always show November; on other ranges a line
  says so.
- **The cohort table starts in August**, not June: FITS opened on 4 August.
- **"Repeat rate · 90 days" compares with October**, not Q2 (before launch).
- **The alert is Friday 27 November**: 28 November 2026 is a Saturday. The week shown is Mon 23 – Sun 29 Nov.
  The overview shows a callout for it until it's marked as explained.
- **On time for each creator comes from the delivery data** (Adaeze 95%, not 98%), so the two screens agree.
- **Operations shows live queue counts** (late orders, waiting verifications and listings, cases waiting
  for a mediator) next to the medians; each card opens its queue.
- **Exports don't make a real file** in this build; the ready card and toast stand in. "Copy link" copies
  this page's address.
- **Pronouns**: "Open her shop" is "Open shop", "Paid to her" is "Paid out", "Her GMV per day" is "GMV per
  day", "Where her buyers are" is "Where the buyers are", "of her orders" is "of orders".

### Admin (ops) — audit log (2026-12-11)

| Route | What it does |
|---|---|
| `/admin/audit` | Every action by ops, creators' payout changes and the system, newest first. Search (`?q=`; an order number such as `?order=FT-20391` shows that order's whole history), Person (`?person=` email or `me`), Type (`?type=`, Money moved adds the day's total), Dates (`?range=` presets or `?from=&to=` from the two-month calendar). Ranges older than a year go to the archive. Export requests show here while they wait for approval, then Download / Copy one-time link. `?demo=loading` |
| `/admin/audit/[entry]` | One entry: who, when, device, the rows it changed (or old → new for a setting), the note, related entries. Settings changes can be changed back, which applies the old value and logs a new entry |
| `/admin/audit/personal-data` | Who opened personal data (ID documents, phone numbers, addresses) and why; views with no open case are marked, with See the reason / Ask about it |
| `/admin/audit/flags/amaka-id-documents` | The unusual-access flag: what happened step by step, Pause access (and turn it back on), Call, or explain why it's expected, which closes the flag |
| `/admin/audit/export` | Export for an audit: dates, sections (with an entry estimate), and a reason of at least 15 characters. Goes to the other lead to approve; personal data also needs the Data Protection Officer |
| `/admin/audit/archive` | Entries older than a year: fetch takes a moment, then shows what's there |

Decisions:
- **Only ops leads (Ops lead, Admin) see the full log.** Everyone else gets a locked card with Ask a lead
  for access and See my actions (`?person=me`); they can open their own entries but no one else's.
- **Entries have fixed times that match the dashboard's team activity.** Sample entries later than the
  current time move to yesterday, and today's counts shrink in step, so early in the morning the log says
  "Nothing logged yet today" instead of showing the future.
- **The D-1182 ruling is two days ago** (the same case as the dispute appeal sample) and **the delivery rule
  change is 26 days ago** (96 h → 72 h, 7 → 5 days), matching the delivery rules page. Changing it back
  really changes the delivery rules.
- **The undo example is Ikorodu Lace Co.** (the verification appeal applicant), not Lagos Lace House.
- **Order and name changes**: FT-20402 became FT-20452 / FT-20333; Bisi Coker became Bisi K.
- **The archive is empty**: FITS launched in August 2026, so nothing is older than a year yet.
- **Export approval is a demo** that arrives after 3 seconds. The approver is whichever lead didn't ask.
- **The flag shows as a callout** on the log and the personal data page until it's handled. The flagged
  person sees "Another lead is reviewing this" and no actions.
- **Pronouns**: "Ask her" is "Ask Amaka", "His note" is "Note from Tunde", "What she did" is "What Amaka
  did", "Pause her access" is "Pause Amaka's access", "Call her" is "Call Amaka".

### Admin (ops) — promotions (2026-12-11)

| Route | What it does |
|---|---|
| `/admin/promotions` | Live / Scheduled / Drafts / Ended (`?show=`), with what each costs, who pays, dates, budget used and status. This month's discounts, orders with a promo and extra sales. `?demo=loading\|empty`; the empty state can copy Black Friday weekend into a draft |
| `/admin/promotions/new` | Five steps: type and name, discount and who pays (with a ₦40,000 order worked through), who it's for (categories, countries, buyers, with reach), dates and budget (with likely cost), then check and launch. Checks before launch: starts in the past, creators' 3 days to opt out, no budget, more than the commission, overlap with another promotion. `?draft=` continues a draft, `?edit=` changes one that's scheduled or live |
| `/admin/promotions/[promo]` | Live: figures, cumulative spend against the cap, Edit / Pause / End early (with a reason). Budget alert at 90%: add ₦400,000 (needs finance), add ₦200,000 now, let it stop, or narrow to UK and US. Scheduled: the facts, Edit, Move back to drafts. Ended: results, what we learned, Download report (CSV), Run it again next year |
| `/admin/promotions/[promo]/creators` | For split or creator-paid promotions: who's in, who opted out, who hasn't answered; Remind while opt-out is open |
| `/admin/promotions/codes` | Promo codes; make one code, or 50 one-use codes (downloadable CSV) |
| `/admin/promotions/codes/[code]` | One code. FREEFITS shows the coupon-site abuse: turn the code off, cancel the 38 same-device orders, or leave it |

Decisions:
- **Only ops leads start or change promotions.** Everyone else sees them read-only.
- **Today is day 11 of Wedding season (1–31 Dec)**, so the list, the live page and the budget alert all
  show the same state: ₦736,000 of ₦800,000 (92%), 920 orders, ₦5.8m extra. The design's 64% / day 12 live
  screen is the same promotion earlier on; the chart shows that curve. "About 2 days left" is worked out
  from the last three days, which are slower than the first week.
- **Free delivery over £60 runs 1–13 Dec** so "Ends in 2 days" is true; Christmas gifting week shows Live.
- **No "last year" or "last December"**: FITS opened in August 2026. The empty state names Black Friday
  weekend and Independence Day and copies Black Friday; likely cost is "based on November's orders, plus
  the usual December rise"; extra sales are "vs the same days in November".
- **Dates follow the 2026 calendar**: Black Friday weekend is Fri 27 – Mon 30 Nov; opt-out for Wedding season
  closed Mon 30 Nov. "Creators taking part" with "Remind the 6" is Valentine's · jewellery (opt-out closes
  Fri 5 Feb), since Wedding season's opt-out has closed.
- **Commission is 8%** (as in disputes and audit). A discount where FITS's share is more than 8% of the
  order needs the other lead to approve (a demo that arrives after 3 seconds) — that's how Christmas gifting
  week (15%, FITS pays) and Black Friday (20%) ran. The fix offers "Lower to 16%" for a 50/50 split.
- **Budget top-ups over ₦200,000 need the finance lead** (demo approval after 3 seconds).
- **FREEFITS was for an Instagram giveaway with 20 winners** and was posted on a coupon site yesterday, so the
  list says what it was for, and the abuse alert says where it went. The codes header counts what's in the
  list (4 active, 1 at its limit, 1,404 uses).
- **Every action is logged** in the audit log against the person.
- **Pages for promotions or codes made on this device** can't be checked by the server, so an unknown
  `new-…` id or code shows "No such…" instead of a 404.

### Admin (ops) — logistics (2026-12-11)

| Route | What it does |
|---|---|
| `/admin/logistics` | Seven tabs (`?tab=couriers\|routes\|rates\|pickup\|customs\|failed\|returns`, `?demo=loading`). Couriers: each courier's status, share, on-time and average cost; the GIG outage banner while it's unhandled; paused couriers with Resume. Routes and times: main and backup courier, the days buyers see, the real average, an on/off switch (turning one off asks for a reason). Rates: buyer price against what FITS pays the courier, per route. Pickup and drop-off: by state, with the creators who are far from a drop-off. Customs: duty by country and the customs code per category. Failed bookings: Retry or Fix, or "every booking went through today". Returns: who pays postage back, November's figures, and refund without a return |
| `/admin/logistics/couriers/[courier]` | Routes it carries, November's figures, warnings; Pause new bookings (DHL: hold orders or stop international checkout; others: bookings go to the backup), Resume, Edit connection. GIG: "GIG is answering again" ends the outage. Shippo shows as not live yet |
| `/admin/logistics/couriers/[courier]/connection` | New API key and secret, environment, pickup account; "Test and save" tests the new keys before switching |
| `/admin/logistics/couriers/new` | Add Kwik Delivery in four steps: courier, connect, test booking, routes. The first test fails ("pickup account not set up"); Test again passes. Kwik goes live on the routes switched on |
| `/admin/logistics/routes/[route]` | Edit a route's couriers and delivery days, with how many of the last 30 days' parcels fell inside the old and new windows. For a country not offered yet (Ireland, Cape Verde): the checklist before it can open, setting the exchange rate, and Open |
| `/admin/logistics/rates/[route]` | Edit buyer prices per parcel size, with the margin before and after and "a month like November" |
| `/admin/logistics/rate-change/dhl-2027` | DHL's 8% rise from 1 Jan 2027: pass it on, absorb it on envelopes and small boxes, or absorb all of it |
| `/admin/logistics/drop-off/new` | Add a drop-off point; shows how many far-away creators it brings closer |
| `/admin/logistics/customs/[category]` | Change a customs code, with duty before and after; warns when the code looks wrong for the material (Keep / Save anyway) |
| `/admin/logistics/failed/[order]` | Fix and rebook: shorten an address for DHL, move a Sunday pickup or drop off instead, enter a missing weight, or just rebook after a timeout |
| `/admin/logistics/returns/edit` | Who pays postage back per reason, and the refund-without-return limit |
| `/admin/logistics/invoices` | Courier invoices, checked against bookings |
| `/admin/logistics/invoices/[invoice]` | Lines that don't match; Approve the rest; Dispute |
| `/admin/logistics/invoices/[invoice]/dispute` | Send the dispute with a note; the courier's answer (a demo that arrives after 3 seconds): credited and refused lines |

Decisions:
- **Who can change things:** ops leads, admins and the Logistics role. Others see everything read-only.
  Courier keys and adding a courier need an ops lead.
- **The GIG outage is the same one the delivery queue shows** (down since yesterday, 22 pickups waiting,
  31 creators). Moving the pickups from logistics marks it handled in the delivery queue too, and the other
  way round. **The backup is now Sendbox, not DHL**, everywhere — Sendbox is GIG's backup on the Routes tab,
  so the delivery outage page and its toasts were changed to match.
- **Failed bookings are FT-20458, FT-20461, FT-20464 and FT-20467**; FT-20418 is the buyer demo order and
  isn't reused.
- **No "her" in the copy:** return reasons read "Buyer changed their mind (ready-made only)" and
  "Custom-made, buyer changed their mind"; the pickup column is "Pickup at the door"; the fix page says
  Tolu's address stays "as Tolu wrote it"; failed bookings say "the creator is told".
- **Returns:** December has none yet, so the tab opens with "No returns so far in December" and the figures
  card is labelled November (31 returns, ₦86,400 postage, ₦61,000 recovered).
- **Courier detail and invoices use November** (DHL: 812 parcels, 2 claims open, billed ₦17.94m, expected
  ₦17.71m). The invoice has 6 lines that don't match, ₦230,000 in all: 5 billed heavier and 1 billed twice.
  DHL credits ₦177,600 and refuses ₦52,400 (Kurmi Leather booked 0.5 kg for a 3.1 kg tote).
- **Rates use ₦2,043 to the pound**, so DHL's costs come to £8.50 / £13.00 / £23.00 and the rise to
  £9.20 / £14.05 / £24.85, as in the design. The monthly cost of the rise is worked out from November's UK
  parcels (about ₦1.6m), not the design's ₦1.4m.
- **Large boxes are 10% of UK orders** (79 of 812), not 6%.
- **Canada:** 82% of parcels arrived inside 8–12 days and 96% inside 9–13, so 9–13 is suggested; 64 orders
  already placed keep their dates.
- **Ireland can open once the euro rate is set**; Cape Verde can't until a courier delivers outside Praia.
- **Every change is logged** in the audit log against the person.
- `/admin/logistics/…` and other built sections now return 404 for unknown paths instead of the
  "coming soon" page.

### Admin (ops) — fees and commission (2026-12-11)

| Route | What it does |
|---|---|
| `/admin/fees` | Tabs: commission, creator rates, verification fee, exchange rates, payouts, history (`?tab=`). `?demo=loading` shows the skeleton, `?tab=exchange&demo=stale` starts the "feed down for 26 hours" state, `?tab=creators&demo=empty` shows the empty state. Banners above the tabs for waiting, sent-back, scheduled and lowered changes, and for a creator rate ending within 14 days. |
| `/admin/fees/rates/[category]` | Change one category's rate. Increases need a reason, a start at least 30 days away (default: the first Monday after that) and two approvals. Decreases start straight away, need only an ops lead, and skip the 30-day rule. Ceiling 15% ("needs the CEO"). Shows the waiting, scheduled or sent-back state instead of the form when one is open. |
| `/admin/fees/approvals/[id]` | The approver's view. The person who asked can't approve; only an ops lead or admin can. Finance signs off after. |
| `/admin/fees/notice/[id]` | What creators were sent, shown as the most affected creator sees it, with delivery counts. `lower-<category>` for decreases. |
| `/admin/fees/simulator` | Try rates on November's orders; "Turn this into a request" opens the first changed category with the rate filled in. |
| `/admin/fees/creators/new` | Give a creator a special rate. 2 points or more below the category needs finance. Must end within 12 months. |
| `/admin/fees/verification/waive` | Waive the ₦5,000 fee for a creator who hasn't paid; the reason goes in the log. |
| `/admin/fees/exchange/manual`, `/exchange/stripe` | While the CBN feed is down: enter rates by hand (within 3% of yesterday is used straight away; further off needs finance; 8× or more is flagged as an extra zero), or use Stripe's rate until CBN is back. |
| `/admin/fees/payouts/edit` | Payout timing, smallest payout, transfer rules and the exchange margin (max 3%). |
| `/admin/fees/history/[id]` | One change: what, who, why, links to the creator notice and the audit log. |

Decisions:
- **Finance is Ngozi A., who isn't an ops login.** The demo answers 3 seconds after Ngozi is asked. Ngozi sends back a jewellery rise that starts in January ("our biggest month for wedding jewellery") and approves anything else.
- **The request already waiting is Chidinma's: jewellery 8% → 9% from Mon 11 Jan 2027, asked at 10:48.** The designs' 5 Jan start would give only 25 days' notice from today, so it moved to the first Monday that gives 30. Tunde's and Amaka's notifications now open this request.
- **A lead who asks counts as the ops-lead approval**, so the request goes straight to finance. Anyone can ask for a change or waive a fee; only leads can lower a rate, cancel a scheduled change, extend or end a creator rate, or change settings.
- **Benin Bronze Studio's rate now ends Fri 25 Dec** (the design said 28 Feb), so the "ends in 14 days" reminder is true today. Extending keeps the same rate and doesn't need finance again.
- **Analytics now uses the fees numbers**: jewellery 8%, bags 10%, home and art 8%, beauty 8%; creators 96 / 61 / 24 / 52 / 11; Adaeze on the 8% deal, Kurmi 10%, Fatima and Kofi 8%. The six categories add up to the 412 active creators. At these rates the commission column comes to ₦18.6m before refunds; the ₦17.1m in the header is after refunds.
- **Neutral wording**: "the price a buyer sees is the price they pay", "Kofi moves the kente range". The last CBN close is yesterday (10 Dec), not 4–5 Dec.

### Admin (ops) — team and access (2026-12-11)

| Route | What it does |
|---|---|
| `/admin/team` | Tabs: people, roles, shifts, field agents, sign-in rules (`?tab=`). People has chips for pending invites, paused and removed (`?show=`), a card for a bounced invite, and the handover summary after a removal (`?removed=<id>`). `?demo=loading` shows the skeleton. Leads only (Ops lead or Admin); anyone else sees "You don't have access to this". |
| `/admin/team/invite` | Name, @fits.ng email, roles, and what those roles can do. Catches someone already on the team (offers "Edit X's roles"), an address already invited, and Ops lead (needs a second lead, so invite with another role first). |
| `/admin/team/[person]` | Devices, this month's numbers, roles, link to the person's audit entries. Sign out everywhere; Remove (reason required, open items handed over). `?remove=1` opens the remove dialog. |
| `/admin/team/[person]/roles` | Change roles; shows what's gained and lost, warns about personal-data access (NDPR). Making someone an Ops lead asks Ngozi A. to approve. The last active lead can't drop the lead role or be removed. Admin is locked. |
| `/admin/team/[person]/restore` | Review a paused person (Amaka, after the unusual-activity flag): what you found (required), same role or not, new 2-step setup, sign out other devices. |
| `/admin/team/agents/[agent]` | A field agent's numbers and creators; message, pause (reason required) or resend an invite. |
| `/admin/team/invites/[invite]/email` | The invite email as the new person sees it. |
| `/admin/team/invites/[invite]/setup` | The new person's setup: password (12+ characters, not their name), 2-step (any 6 digits except 000000), done. Works once. An expired link offers "Ask <inviter> for a new link". |

Decisions:
- **Role changes and removals now reach the real logins.** A role change takes effect at the person's next sign-in; "Sign out everywhere" ends their current session; a removed login and a paused Amaka see a full-screen "access removed / paused" card instead of the app.
- **Ngozi A. (finance lead) approves new Ops leads**, 3 seconds after being asked, as with fees.
- **Invites last 72 hours.** Seeded: Kelechi (sent 49 hours ago), Sola (bounced), Emeka (field agent, expired). An accepted invite becomes a team member.
- **The design's "her/his" copy is neutral** ("See Amaka's actions in the audit log", "Tunde is the only active Ops lead").
- **Saving sign-in rules signs everyone out, including you** (after a confirm that lists each change and how many people are signed out). Signing in again after being signed out by a lead starts a fresh session, so new roles and rules apply straight away; the sign-in page says a lead signed you out rather than "30 minutes with no activity".
- **Disputes fix found while testing:** D-1190's dates are now relative to now (opened 78 hours ago, escalated 30 hours ago). Before, it passed its 48-hour mediator deadline at 09:12 each day and the queue showed a negative "time left". An overdue case now reads "is 2h past it".

## 6. Build approach

Agreed: **frontend-first with typed mock data.** Screens are built in `web/src/app/` against typed
fixtures in `web/src/data/`, with component props shaped the way a real API would return them, so the
data layer can be swapped in later without touching the components. No database or auth provider is
wired up yet.
