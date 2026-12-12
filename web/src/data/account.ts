import type { AccountData, SavedList } from "@/components/marketplace/ShopperProvider";
import type { Address } from "@/lib/checkout";

// What the demo account (amara.obi@gmail.com) has behind its sidebar, so the
// account pages have something to show. Filled in once per device, and only
// where the buyer hasn't already saved or set something.

export const demoSaved = [
  "indigo-adire-kaftan",
  "raffia-clutch",
  "layered-bead-necklace",
  "adire-cushion-pair",
  "wool-throw",
  "coral-wedding-bead-set",
  "kente-trim-two-piece",
  "ankara-shirt",
  "leather-tote",
  "crochet-throw-blush",
  "brass-bead-cuff",
  "aso-oke-wrap-dress",
];

export const demoLists: SavedList[] = [
  {
    id: "list-birthday",
    name: "Birthday ideas",
    shared: true,
    giftable: true,
    showSizes: true,
    sharedWith: 2,
    bought: ["coral-wedding-bead-set"],
    note: "Made to order, so allow about 3 weeks. Birthday is 22 Nov.",
    productIds: ["aso-oke-wrap-dress", "coral-wedding-bead-set", "leather-tote", "wool-throw"],
  },
  {
    id: "list-flat",
    name: "For the flat",
    shared: false,
    productIds: ["wool-throw", "adire-cushion-pair", "crochet-throw-blush", "raffia-clutch", "layered-bead-necklace"],
  },
  {
    id: "list-wedding",
    name: "Wedding in Lagos",
    shared: false,
    productIds: ["kente-trim-two-piece", "brass-bead-cuff", "coral-wedding-bead-set"],
  },
];

export const demoFollowing = ["yinka-adeyemi", "awa-diop", "fatima-bello-beads", "kofi-ampah-studio"];

export const demoAddresses: Address[] = [
  {
    id: "addr-home",
    label: "Home",
    name: "Amara Okafor",
    phone: "+44 7700 900412",
    country: "GB",
    postcode: "SE15 5DE",
    street: "14 Elm Grove",
    flat: "",
    town: "London",
    isDefault: true,
  },
  {
    id: "addr-work",
    label: "Work",
    name: "Amara Okafor",
    phone: "+44 7700 900412",
    country: "GB",
    postcode: "E14 5AB",
    street: "1 Canada Square",
    flat: "Floor 3",
    town: "London",
    isDefault: false,
    note: "Reception closes 6pm. Ask for Amara on floor 3.",
  },
  {
    id: "addr-mum",
    label: "Mum in Lagos",
    name: "Mrs Ngozi Okafor",
    phone: "+234 806 221 4088",
    country: "NG",
    postcode: "",
    street: "14 Bourdillon Road",
    flat: "",
    town: "Ikoyi, Lagos",
    isDefault: false,
  },
];

export const demoAccount: AccountData = {
  unit: "cm",
  profiles: [
    {
      id: "me",
      name: "Me",
      values: {
        bust: "96.5",
        waist: "81",
        hips: "106.5",
        shoulder: "39",
        arm: "60",
        insideLeg: "78",
        height: "168",
        shoe: "UK 6",
      },
      fit: "relaxed",
      updatedAt: "2026-10-12T10:00:00.000Z",
    },
    {
      id: "mum",
      name: "Ngozi",
      relation: "Mum",
      values: { bust: "104", waist: "92", hips: "112", shoulder: "40", arm: "58", height: "162", shoe: "UK 5" },
      fit: "relaxed",
      updatedAt: "2026-09-03T10:00:00.000Z",
    },
  ],
  cards: [
    { id: "card-4242", brand: "visa", last4: "4242", expiry: "11/28", isDefault: true, addedAt: "2026-03-02T10:00:00.000Z" },
    { id: "card-8810", brand: "mastercard", last4: "8810", expiry: "08/26", isDefault: false, addedAt: "2025-06-14T10:00:00.000Z" },
  ],
  giftBalanceGBP: 25,
  phone: "+44 7700 900412",
  googleLinked: true,
  personalised: true,
};
